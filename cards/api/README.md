# 卡牌鑑價後端（cardprice-api）

代管 Gemini API key，網頁使用者不用自己貼 key。Node 22，無外部套件。

- `POST /api/gemini/{model}`：轉發到 Gemini。只允許 gemini-3.5-flash / -lite、只允許 Google 搜尋工具、只接受 deyrk-0306.github.io 來源。
- `GET /health`（Cloud Run 會擋結尾是 z 的路徑，所以不用 /healthz）：今天的用量。
- 限制（環境變數可調）：全站每天 `DAILY_LIMIT`=400 次、其中網路估價 `DAILY_SEARCH_LIMIT`=100 次、每 IP 每小時 60 次。計數在記憶體（max-instances=1），重啟會歸零，所以另外有每月預算警示。

部署（Google Cloud Shell）：
```
git clone -b gh-pages --depth 1 https://github.com/Deyrk-0306/archery-pose
cd archery-pose/cards/api && bash deploy.sh
```
