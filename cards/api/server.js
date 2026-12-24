// 卡牌鑑價後端：代管 Gemini API key，前端不用自己貼 key。
// 只轉發卡牌鑑價會用到的請求（白名單模型、只允許 Google 搜尋工具），並限制用量。
import http from 'node:http';

const KEY = process.env.GEMINI_API_KEY;               // 由 Secret Manager 注入，不寫進程式碼
const PORT = process.env.PORT || 8080;
const ORIGINS = (process.env.ALLOWED_ORIGINS || 'https://deyrk-0306.github.io').split(',');
const DAILY_LIMIT = +process.env.DAILY_LIMIT || 400;         // 全站每天最多幾次 Gemini 呼叫
const DAILY_SEARCH_LIMIT = +process.env.DAILY_SEARCH_LIMIT || 100; // 其中用 Google 搜尋估價的次數
const IP_HOURLY_LIMIT = +process.env.IP_HOURLY_LIMIT || 60;  // 每個 IP 每小時
const MODELS = new Set(['gemini-3.5-flash', 'gemini-3.5-flash-lite', 'gemini-flash-lite-latest']);
const MAX_BODY = 6 * 1024 * 1024;

// 計數放記憶體；部署時 --max-instances=1，所以就是全站計數。重啟會歸零，屬於保守的軟上限，
// 真正的硬上限請另外在 GCP 主控台設 Gemini API 每日配額與預算警示（deploy.sh 會設預算）。
let day = '', dayCount = 0, daySearch = 0;
const ipHits = new Map();
function today() { return new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); } // 台北日期

function cors(req, res) {
  const o = req.headers.origin;
  if (o && ORIGINS.includes(o)) { res.setHeader('Access-Control-Allow-Origin', o); res.setHeader('Vary', 'Origin'); }
  res.setHeader('Access-Control-Allow-Methods', 'POST, GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}
function send(res, code, obj) { res.writeHead(code, { 'Content-Type': 'application/json; charset=utf-8' }); res.end(JSON.stringify(obj)); }

function sanitize(body) {
  // 只留卡牌鑑價需要的欄位
  if (!body || !Array.isArray(body.contents) || body.contents.length > 4) throw new Error('bad contents');
  const out = { contents: body.contents };
  if (body.generationConfig) {
    const g = body.generationConfig, keep = {};
    for (const k of ['responseMimeType', 'responseSchema', 'temperature', 'mediaResolution']) if (k in g) keep[k] = g[k];
    keep.maxOutputTokens = Math.min(+g.maxOutputTokens || 8192, 8192);
    out.generationConfig = keep;
  }
  let search = false;
  if (body.tools) {
    if (!(Array.isArray(body.tools) && body.tools.length === 1 && body.tools[0].google_search)) throw new Error('tool not allowed');
    out.tools = [{ google_search: {} }]; search = true;
  }
  return { out, search };
}

const server = http.createServer(async (req, res) => {
  cors(req, res);
  if (req.method === 'OPTIONS') return res.end();
  const url = new URL(req.url, 'http://x');
  if (req.method === 'GET' && (url.pathname === '/health' || url.pathname === '/healthz')) {
    if (day !== today()) { day = today(); dayCount = daySearch = 0; }
    return send(res, 200, { ok: true, day, used: dayCount, limit: DAILY_LIMIT, search_used: daySearch, search_limit: DAILY_SEARCH_LIMIT });
  }
  const m = url.pathname.match(/^\/api\/gemini\/([\w.-]+)$/);
  if (req.method !== 'POST' || !m) return send(res, 404, { error: { message: 'not found' } });
  if (!KEY) return send(res, 500, { error: { message: '伺服器沒有設定 GEMINI_API_KEY' } });
  if (!req.headers.origin || !ORIGINS.includes(req.headers.origin)) return send(res, 403, { error: { message: 'origin not allowed' } });
  const model = m[1];
  if (!MODELS.has(model)) return send(res, 400, { error: { message: 'model not allowed' } });

  // 限流
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();
  const hr = Math.floor(Date.now() / 3600e3);
  const h = ipHits.get(ip);
  const n = h && h.hr === hr ? h.n + 1 : 1;
  ipHits.set(ip, { hr, n });
  if (ipHits.size > 5000) for (const [k, v] of ipHits) if (v.hr !== hr) ipHits.delete(k);
  if (n > IP_HOURLY_LIMIT) return send(res, 429, { error: { message: '這小時用太多次了，請稍後再試' } });
  if (day !== today()) { day = today(); dayCount = daySearch = 0; }
  if (dayCount >= DAILY_LIMIT) return send(res, 429, { error: { message: '今天的免費額度用完了，明天再來，或在設定填自己的 Gemini key' } });

  // 讀 body
  let size = 0; const chunks = [];
  for await (const c of req) { size += c.length; if (size > MAX_BODY) return send(res, 413, { error: { message: '照片太大' } }); chunks.push(c); }
  let clean;
  try { clean = sanitize(JSON.parse(Buffer.concat(chunks).toString('utf8'))); }
  catch (e) { return send(res, 400, { error: { message: 'bad request: ' + e.message } }); }
  if (clean.search && daySearch >= DAILY_SEARCH_LIMIT) return send(res, 429, { error: { message: '今天的網路估價額度用完了，明天再來' } });

  dayCount++; if (clean.search) daySearch++;
  try {
    const r = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', 'x-goog-api-key': KEY }, body: JSON.stringify(clean.out),
      signal: AbortSignal.timeout(120e3),
    });
    const text = await r.text();
    console.log(JSON.stringify({ model, search: clean.search, status: r.status, dayCount, daySearch }));
    res.writeHead(r.status, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(text);
  } catch (e) {
    send(res, 502, { error: { message: 'Gemini 連線失敗：' + e.message } });
  }
});
server.listen(PORT, () => console.log('listening on', PORT));
