{
const $=i=>document.getElementById(i),byCode=new Map(V.map(v=>[v[2],v])),B=new URL('.',document.baseURI).href,O=[121.5536,25.1706];
const esc=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const VENT=[{n:'七星山',p:[121.5536,25.1706],z:1100},{n:'小油坑',p:[121.5476,25.1754],z:800},{n:'大油坑',p:[121.5816,25.1754],z:500},{n:'大屯山',p:[121.5225,25.1767],z:1050}];
const WHEN=[['now','現在'],['spring','春'],['summer','夏'],['autumn','秋'],['winter','冬']],SN={spring:'春天',summer:'夏天',autumn:'秋天',winter:'冬天'};
const LAY=[['evac','撤離範圍'],['wind','風'],['ash','火山灰'],['wx','溫度和雨'],['pick','集結點']];
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches,small=()=>innerWidth<=820;
let s={code:'',town:'',lv:'r',old:false,car:false,when:'now',vent:0,size:1,hi:false,on:{evac:true,wind:true,ash:true,wx:true,pick:false},sat:true};
try{const k=JSON.parse(localStorage.getItem('tatun')||'{}');for(const i of['vent','size'])if(Number.isInteger(k[i]))s[i]=k[i]}catch{}
const h=()=>{const m=location.hash.match(/^#v(\d{6})$/);if(m&&byCode.has(m[1])){s.code=m[1];s.town=String(byCode.get(m[1])[0]);return 1}};h();
if(!byCode.has(s.code))s.code='';if(!L.some(l=>l[0]==s.lv))s.lv='r';if(!VENT[s.vent])s.vent=0;if(!SIM.SIZE[s.size])s.size=1;
let live=null,liveErr='',custom=null,P,G,A,T=0,playing=false,map=null,ready=false,mat=null,oft={};

/* ---------- 表單與答案 ---------- */
$('town').innerHTML='<option value="">選行政區</option>'+D.map((d,i)=>`<option value="${i}">${d}</option>`).join('')+'<option value="ntpc">新北市</option>';
$('lv').innerHTML=L.map(l=>`<label><input type="radio" name="lv" id="lv-${l[0]}" value="${l[0]}"><span><i style="background:${l[2]}"></i>${l[1]}燈</span></label>`).join('');
$('opt').innerHTML=[['old','有長輩或行動不便的人'],['car','沒有車']].map(o=>`<label><input type="checkbox" id="${o[0]}">${o[1]}</label>`).join('');
$('vent').innerHTML=VENT.map((v,i)=>`<option value="${i}">${v.n}</option>`).join('');
$('size').innerHTML=['小','中','大'].map((n,i)=>`<label><input type="radio" name="size" id="size-${i}" value="${i}"><span>${n}</span></label>`).join('');
$('when').innerHTML=WHEN.map(w=>`<button type="button" data-w="${w[0]}">${w[1]}</button>`).join('');
$('layers').innerHTML=LAY.map(l=>`<label><input type="checkbox" id="l-${l[0]}">${l[1]}</label>`).join('')+'<label><input type="checkbox" id="l-hi">看 5,800 公尺高空的風</label>';
function draw(){
 $('town').value=s.town;const tv=V.filter(v=>String(v[0])===s.town);
 $('vill').disabled=!tv.length;$('vill').innerHTML=`<option value="">${tv.length?'選里':'先選行政區'}</option>`+tv.slice().sort((a,b)=>a[1].localeCompare(b[1],'zh-Hant-u-co-stroke')).map(v=>`<option value="${v[2]}">${v[1]}</option>`).join('');
 $('vill').value=s.code;$('lv-'+s.lv).checked=true;$('old').checked=s.old;$('car').checked=s.car;$('vent').value=s.vent;$('size-'+s.size).checked=true;
 const v=byCode.get(s.code);
 if(s.town=='ntpc')$('out').innerHTML='<div class="v"><small>新北市</small><b>要另外查</b><p>這頁只整理臺北市的計畫。</p></div><div class="in"><h3>靠近火山的四個區</h3><p>金山、萬里、三芝、淡水有些里可能受熔岩流、碎屑流或泥流影響，要看<a href="https://www.fire.ntpc.gov.tw/upload/1/doc/49/%E7%AC%AC3%E7%B7%A8%E7%AC%AC4%E7%AB%A0%20%E7%81%AB%E5%B1%B1%E7%81%BD%E5%AE%B3%E9%98%B2%E6%95%91%E5%B0%8D%E7%AD%96.pdf">新北市的火山災害防救對策</a>，或問里長、區公所。</p></div>';
 else if(!v)$('out').innerHTML='<div class="rows">'+R.slice(1).map((r,i)=>`<div><b>${r.km} 公里內</b><span><strong>${r.n.toLocaleString()} 人</strong><br>${Object.keys(Z).filter(k=>Z[k]==i+1).join('、')}</span></div>`).join('')+'<p style="margin:0">最多 37,117 人要撤離，分布在北投、士林的 10 個里。臺北市其他的里，原則上先待在家。</p></div>';
 else{const a=answer(v,s);$('out').innerHTML=`<div class="v${a.go?' go':''}"><small>${a.name}，${L.find(l=>l[0]==s.lv)[1]}燈時</small><b>${a.big}</b><p>${a.say}</p></div><div class="in">${a.b}<button type="button" id="copy">複製給家人</button></div>`;
  $('copy').onclick=async e=>{const r=ring(v),x=`【大屯火山】${a.name}，${L.find(l=>l[0]==s.lv)[1]}燈時：${a.big}。${a.say}${r?'\n疏散去向：'+R[r].to:''}\n（民間整理，以市府通知為準）${window.top===window&&location.protocol=='https:'?'\n'+location.href.split('#')[0]+'#v'+v[2]:''}`;
   try{await navigator.clipboard.writeText(x);e.target.textContent='已複製，貼到 LINE 就好'}catch{e.target.textContent='這個瀏覽器不能複製，請截圖'}}}
 if(ready){map.setFilter('sel',['==',['get','c'],s.code||'-']);map.setFilter('sel2',['==',['get','c'],s.code||'-'])}
 document.querySelectorAll('#flat path').forEach(p=>p.classList.toggle('on',p.dataset.c==s.code));
 simText();freq();save()}
const save=()=>{try{localStorage.setItem('tatun',JSON.stringify({vent:s.vent,size:s.size}))/* 不存里和家裡狀況 */}catch{}};

/* ---------- 天氣情境 ---------- */
const CARD=['北','東北','東','東南','南','西南','西','西北'],card=d=>CARD[Math.round(d/45)%8];
function scene(){
 if(custom)P=SIM.uniform(custom.d,custom.s);else if(s.when=='now')P=live?live.P:SIM.prof(SNAP.w);else P=SIM.prof(SIM.mean(SEASONS[s.when]));
 G=SIM.ground(P,DEM);A=SIM.ash(P,VENT[s.vent],s.size);
 document.querySelectorAll('#when button').forEach(b=>b.setAttribute('aria-pressed',!custom&&b.dataset.w==s.when));
 const g=P.wind(10),hi=P.wind(5800),gd=SIM.dirFrom(...g),gs=Math.hypot(...g),hd=SIM.dirFrom(...hi),hs=Math.hypot(...hi);let t;
 if(custom)t=`<b>自己調的風</b>：各高度都吹${card(custom.d)}風`;
 else{const wd=`地面${card(gd)}風 ${gs.toFixed(0)} m/s，高空 5,800 公尺${card(hd)}風 ${hs.toFixed(0)} m/s`;
  if(s.when=='now')t=live?`<b>即時</b> ${esc(live.time)}：${live.t}°C，${live.r>0?'每小時雨量 '+live.r+' 毫米':'沒下雨'}。${wd}`:`<b>${liveErr?'連不到即時天氣':'正在抓即時天氣'}</b>，先用 ${SNAP.time.slice(5).replace('-','/')} 的預報：${Math.round(SNAP.t)}°C，雨量每小時 ${SNAP.r} 毫米。${wd}`;
  else t=`<b>${SN[s.when]}常見的風</b>（2021 到 2026 年平均）：${wd}`}
 $('stat').innerHTML=t;
 const d=custom?custom.d:gd,v=custom?custom.s:gs;$('ar').setAttribute('transform',`rotate(${d+180})`);$('rose').setAttribute('aria-valuenow',Math.round(d)%360);$('rose').setAttribute('aria-valuetext',card(d)+'風');
 $('wt').textContent=`${card(d)}風 ${v.toFixed(0)} m/s`;if(document.activeElement!=$('spd'))$('spd').value=v;
 weather();paint();simText()}
$('wtxt').innerHTML='<b id="wt"></b><input id="spd" type="range" min="0" max="40" step="1" aria-label="風速，每秒公尺"><span class="note">轉箭頭改風向</span>';
document.querySelector('#rose .tk').innerHTML=[['北',0,-40],['東',42,4],['南',0,49],['西',-42,4]].map(t=>`<text x="${t[1]}" y="${t[2]}">${t[0]}</text>`).join('');
let sceneQ=0;const later=()=>{if(!sceneQ)sceneQ=requestAnimationFrame(()=>{sceneQ=0;scene()})};
const curr=()=>{if(custom)return;const g=P.wind(10);custom={d:SIM.dirFrom(...g),s:Math.max(3,Math.round(Math.hypot(...g)))}};
const turn=e=>{const r=$('rose').getBoundingClientRect();curr();custom.d=(Math.atan2(e.clientX-r.x-r.width/2,-(e.clientY-r.y-r.height/2))*180/Math.PI+540)%360;later()};
$('rose').onpointerdown=e=>{$('rose').setPointerCapture(e.pointerId);turn(e);$('rose').onpointermove=turn};$('rose').onpointerup=$('rose').onpointercancel=()=>{$('rose').onpointermove=null};
$('rose').onkeydown=e=>{const k={ArrowLeft:-15,ArrowRight:15,ArrowUp:15,ArrowDown:-15}[e.key];if(k){e.preventDefault();curr();custom.d=(custom.d+k+360)%360;later()}};
$('spd').oninput=e=>{curr();custom.s=+e.target.value;later()};
$('when').onclick=e=>{const w=e.target.dataset.w;if(w){s.when=w;custom=null;scene();if(w=='now')getLive()}};
const PT=[['七星山',121.5536,25.1706],['天母',121.5310,25.1130],['北投',121.4985,25.1320],['臺北車站',121.5170,25.0478],['淡水',121.4450,25.1690],['金山',121.6360,25.2220]],HP=[925,850,700,500,300,200,100];
async function getLive(){
 if(live&&Date.now()-live.at<6e5)return;
 try{const u='https://api.open-meteo.com/v1/forecast?wind_speed_unit=ms&timezone=Asia%2FTaipei',get=async q=>{const r=await fetch(u+q,{credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(9000)});if(!r.ok)throw Error(r.status);return r.json()};
  const [c,p]=await Promise.all([get(`&latitude=${PT.map(x=>x[2])}&longitude=${PT.map(x=>x[1])}&current=temperature_2m,precipitation,wind_speed_10m,wind_direction_10m`),
   get(`&latitude=25.1706&longitude=121.5536&forecast_hours=1&hourly=${HP.flatMap(l=>[`wind_speed_${l}hPa`,`wind_direction_${l}hPa`,`geopotential_height_${l}hPa`])}`)]);
  live=parseLive(c,p);liveErr=''}
 catch(e){liveErr=String(e)}
 if(s.when=='now'&&!custom)scene()}
function parseLive(c,p){const num=x=>{if(typeof x!='number'||!Number.isFinite(x))throw Error('bad number');return x};if(!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(c[0].current.time))throw Error('bad time');const uv=(sp,d)=>{num(sp);num(d);const r=d*Math.PI/180;return[-Math.sin(r)*sp,-Math.cos(r)*sp]},H=p.hourly,k=c[0].current,a=uv(k.wind_speed_10m,k.wind_direction_10m),z=[0];
 for(const l of HP){a.push(...uv(H[`wind_speed_${l}hPa`][0],H[`wind_direction_${l}hPa`][0]));z.push(H[`geopotential_height_${l}hPa`][0])}
 for(let i=1;i<8;i++)if(!(z[i]>z[i-1]))throw Error('height');
 return{P:SIM.prof(a,z),at:Date.now(),time:k.time.slice(5).replace('-','/').replace('T',' '),t:Math.round(num(k.temperature_2m)),r:num(k.precipitation),pts:c.map((x,i)=>[PT[i][0],PT[i][1],PT[i][2],num(x.current.temperature_2m),num(x.current.precipitation)])}}
let wxm=[];
function weather(){wxm.forEach(m=>m.remove());wxm=[];if(!ready||!s.on.wx)return;let q=[];
 if(s.when=='now'&&live)q=live.pts.map(x=>[x[0],x[1],x[2],Math.round(x[3])+'°',x[4]>0?x[4]+' 毫米':'']);
 else if(s.when!='now')q=STATIONS.map(x=>[x.n,...x.p,Math.round(x[s.when][0])+'°','月雨 '+x[s.when][1]+' 毫米']);
 if(small())q=q.filter(x=>/七星山|臺北|淡水|竹子湖/.test(x[0]));wxm=q.map(x=>{const e=document.createElement('div');e.className='wx';e.innerHTML=`${esc(x[0])} <b>${esc(x[3])}</b>${x[4]?'<br>'+esc(x[4]):''}`;return new maplibregl.Marker({element:e,anchor:x[0]=='鞍部'?'bottom-right':x[0]=='竹子湖'?'top-left':'bottom',offset:[0,x[0]=='竹子湖'?8:-10]}).setLngLat([x[1],x[2]]).addTo(map)})}
const rain=()=>!s.on.wx||custom?0:s.when=='now'?(live?live.r:SNAP.r):0;

/* ---------- 火山灰 ---------- */
const AB=[121.2,24.75,122,25.5],AW=128,AH=132,ac=document.createElement('canvas');ac.width=AW;ac.height=AH;const ax=ac.getContext('2d');
// 0.1 公分以下不畫；3、30 公分是計畫的分級
const ramp=c=>c<.1?[0,0,0,0]:c<3?[240,232,220,110+60*Math.min(1,Math.log10(c*10)/1.5)]:c<30?[190,120,232,185]:[92,30,150,215];
let paintQ=0;
function paint(){if(!A)return;const im=ax.createImageData(AW,AH);if(T>0)for(let j=0;j<AH;j++){const la=AB[3]-(j+.5)/AH*(AB[3]-AB[1]);for(let i=0;i<AW;i++){const r=ramp(A.at(AB[0]+(i+.5)/AW*(AB[2]-AB[0]),la,T));im.data.set(r,(j*AW+i)*4)}}
 ax.putImageData(im,0,0);if(ready)map.getSource('ash').updateImage({url:'own://ash'+(++paintQ)})}
const thick=c=>c<.1?'幾乎沒有':c<1?'不到 1 公分':c<3?'約 1 到 3 公分':c<30?'3 到 30 公分':'超過 30 公分';
const cen=v=>[O[0]+v[4]/100/100.75,O[1]-v[5]/100/110.8];
function simText(){if(!A)return;const v=byCode.get(s.code),n3=V.filter(v=>A.at(...cen(v))>=3).length,w=custom?'這個風':s.when=='now'?'現在的風':SN[s.when]+'常見的風';let t='';
 if(v){const c=A.at(...cen(v));t=`<b class="big">${v[1]}：${thick(c)}</b><p>${w}下，${VENT[s.vent].n}${['小型','中型','大型'][s.size]}噴發的模擬積灰。${c>=30?'到這個厚度，計畫的做法是離開到別區避難。':c>=3?'到這個厚度，計畫的做法是居家就地避難。':''}</p>`}
 else t=`<b class="big">${n3?`臺北市 ${n3} 個里積灰超過 3 公分`:'臺北市沒有里積灰超過 3 公分'}</b><p>${w}下，${VENT[s.vent].n}${['小型','中型','大型'][s.size]}噴發的模擬結果。選了里就會顯示你家的。</p>`;
 $('simout').innerHTML=t+'<button type="button" id="play2">在地圖上看噴發</button>';$('play2').onclick=()=>erupt()}
function freq(){const v=byCode.get(s.code);if(!v){$('freq').innerHTML='';return}
 const k=[s.code,s.vent,s.size].join();if(!oft[k]){const c=cen(v);oft[k]=WHEN.slice(1).map(w=>SIM.often(SEASONS[w[0]],VENT[s.vent],s.size,...c,.1))}
 $('freq').innerHTML=`<h3>哪一季噴發，${v[1]}較常落灰</h3><div class="bars">`+oft[k].map((f,i)=>`<div>${WHEN[i+1][1]}<u><i style="width:${f*100}%"></i></u><span>${Math.round(f*100)}% 的日子</span></div>`).join('')+'</div><p class="note" style="margin-top:8px">每季抽 51 到 60 天的真實風況各模擬一次，積灰達 0.1 公分就算。</p>'}
const setT=t=>{T=t;$('time').value=t;$('tt').textContent=t<=0?'噴發前':`${Math.floor(t)} 小時 ${String(Math.round(t%1*60/6)*6%60).padStart(2,'0')} 分`;paint()};
function erupt(){if(playing){playing=false;$('play').textContent='繼續';return}
 if(!s.on.ash){s.on.ash=true;layers()}if(T>=12||T<=0){setT(0);if(small()&&!document.body.classList.contains('low'))sheet('low');if(ready)map.flyTo({center:[VENT[s.vent].p[0]+.01,VENT[s.vent].p[1]-.02],zoom:small()?10.1:10.8,pitch:62,bearing:-12,duration:calm?0:2200,padding:pad()})}
 playing=true;$('play').textContent='暫停'}
$('play').onclick=erupt;$('time').oninput=e=>{playing=false;$('play').textContent=+e.target.value>0?'繼續':'噴發';setT(+e.target.value)};

/* ---------- 地圖 ---------- */
const pad=()=>small()?{left:0,top:130,right:0,bottom:(document.body.classList.contains('low')?96:innerHeight*.44)+50}:{left:410,top:0,right:0,bottom:60};
function sheet(m){document.body.classList.remove('low','high');if(m)document.body.classList.add(m);if(ready&&small())map.easeTo({padding:pad(),duration:300})}
{let y0=null,was='';const st=()=>document.body.classList.contains('low')?0:document.body.classList.contains('high')?2:1,to=i=>sheet(['low','','high'][Math.max(0,Math.min(2,i))]);let moved=false;
 $('grab').onpointerdown=e=>{y0=e.clientY;moved=false;$('grab').setPointerCapture(e.pointerId)};$('grab').onpointerup=e=>{const d=e.clientY-y0;if(Math.abs(d)>25){moved=true;to(st()+(d<0?1:-1))}};$('grab').onclick=()=>{if(moved){moved=false;return}to(st()==1?2:1)};$('grab').style.touchAction='none'}
const path2=d=>{const o=[];for(const r of d.split('z')){if(!r)continue;const n=r.match(/-?\d+/g).map(Number),q=[];let x=n[0],y=n[1];q.push([x,y]);for(let i=2;i<n.length;i+=2){x+=n[i];y+=n[i+1];q.push([x,y])}q.push(q[0]);o.push(q.map(p=>[O[0]+p[0]/100/100.75,O[1]-p[1]/100/110.8]))}return o};
const FC=f=>({type:'FeatureCollection',features:f}),F=(type,coordinates,properties={})=>({type:'Feature',geometry:{type,coordinates},properties});
const packs={};
// 圖磚打包成 d/*.json：{"z/x/y": base64}。s 衛星、d 地形、v 向量
const packOf=(k,z,x,y)=>k=='v'?(z<12?'v-low':`v-${x>>(z-12)}-${y>>(z-12)}`):k=='s'?(z<12?'s-low':`s-${x>>(z-11)}-${y>>(z-11)}`):z<12?'d-low':'d-12';
async function tile(k,z,x,y){const n=packOf(k,z,x,y);packs[n]??=fetch(B+`d/${n}.json`).then(r=>{if(!r.ok)throw Error('no tile');return r.json()}).catch(()=>{setTimeout(()=>delete packs[n],5000);return{}});const b=(await packs[n])[`${z}/${x}/${y}`];if(!b){if(k=='v')return new ArrayBuffer(0);throw Error('no tile')}return Uint8Array.from(atob(b),c=>c.charCodeAt(0)).buffer}
function look(id){if(!byCode.has(id))return;s.code=id;s.town=String(byCode.get(id)[0]);draw();fly()}
function fly(){const v=byCode.get(s.code);if(v&&ready){stop();map.flyTo({center:cen(v),zoom:Math.min(14.2,ring(v)||v[3]<5?13:14.2),pitch:58,bearing:map.getBearing(),padding:pad(),duration:calm?0:2600})}}
let orbit=false;const stop=()=>{orbit=false;$('spin').setAttribute('aria-pressed',false)};
function init(){
 const m=maplibregl;m.addProtocol('own',async r=>{const u=r.url.slice(6);if(u.startsWith('ash'))return{data:await(await new Promise(k=>ac.toBlob(k))).arrayBuffer()};const[k,z,x,y]=u.split('/');return{data:await tile(k,+z,+x,+y)}});
 const b=[121.2,24.6,122,25.6],em=['interpolate',['linear'],['zoom']];
 map=new m.Map({container:'map',center:[121.56,25.1],zoom:8.6,pitch:0,maxPitch:78,minZoom:8.4,maxZoom:16.5,maxBounds:[[120.7,24.3],[122.5,25.9]],attributionControl:false,localIdeographFontFamily:'"Noto Sans TC","PingFang TC","Microsoft JhengHei",sans-serif',canvasContextAttributes:{antialias:!small()},padding:pad(),
  style:{version:8,sky:{'sky-color':'#4f86b8','horizon-color':'#d8e4ea','fog-color':'#c9d8df','fog-ground-blend':.75,'horizon-fog-blend':.6,'sky-horizon-blend':.7},light:{anchor:'map',position:[1.3,210,45],intensity:.35},
   sources:{dem:{type:'raster-dem',tiles:['own://d/{z}/{x}/{y}'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:12,bounds:b},dem2:{type:'raster-dem',tiles:['own://d/{z}/{x}/{y}'],encoding:'terrarium',tileSize:256,minzoom:8,maxzoom:12,bounds:b},
    sat:{type:'raster',tiles:['own://s/{z}/{x}/{y}'],tileSize:512,minzoom:8,maxzoom:13,bounds:b},vt:{type:'vector',tiles:['own://v/{z}/{x}/{y}'],minzoom:9,maxzoom:13,bounds:[121.38,24.95,121.7,25.31]},
    vil:{type:'geojson',data:FC(V.map(v=>F('MultiPolygon',path2(v[6]).map(r=>[r]),{c:v[2],n:v[1],r:ring(v)}))),tolerance:.2},lab:{type:'geojson',data:FC(V.map(v=>F('Point',cen(v),{n:v[1],r:ring(v)})))},
    dis:{type:'geojson',data:FC(D.map((d,i)=>{const a=V.filter(v=>v[0]==i).map(cen);return F('Point',[0,1].map(k=>a.reduce((n,c)=>n+c[k],0)/a.length),{n:d})}))},
    ring:{type:'geojson',data:FC([2,4,6].map(k=>F('LineString',Array.from({length:97},(_,i)=>{const t=i/96*2*Math.PI;return[O[0]+Math.sin(t)*k/100.75,O[1]+Math.cos(t)*k/110.8]}),{n:k+' 公里'})).concat([2,4,6].map(k=>F('Point',[O[0]+Math.sin(2.2)*k/100.75,O[1]+Math.cos(2.2)*k/110.8],{n:k+' 公里'}))))},
    peak:{type:'geojson',data:FC([['七星山 1,120 公尺',121.5536,25.1706],['大屯山',121.5225,25.1767],['小觀音山',121.533,25.189],['竹子山',121.5634,25.2141],['磺嘴山',121.6063,25.1767],['紗帽山',121.5433,25.1484],['面天山',121.5051,25.1743],['觀音山',121.4267,25.1359]].map(p=>F('Point',[p[1],p[2]],{n:p[0]})))},
    pick:{type:'geojson',data:FC(PICK.flat().map(p=>F('Point',[p[1],p[2]],{n:p[0]})))},
    ash:{type:'image',url:'own://ash0',coordinates:[[AB[0],AB[3]],[AB[2],AB[3]],[AB[2],AB[1]],[AB[0],AB[1]]]}},
   layers:[{id:'bg',type:'background',paint:{'background-color':'#18424c'}},{id:'sat',type:'raster',source:'sat',paint:{'raster-fade-duration':200}},
    {id:'m-bg',type:'background',layout:{visibility:'none'},paint:{'background-color':'#eef0e6'}},{id:'m-green',type:'fill',source:'vt','source-layer':'green',paint:{'fill-color':'#c4dfb4'}},{id:'m-hill',type:'hillshade',source:'dem2',paint:{'hillshade-exaggeration':.45,'hillshade-shadow-color':'#5b6b55'}},
    {id:'m-water',type:'fill',source:'vt','source-layer':'water',paint:{'fill-color':'#9ccbe8'}},{id:'m-stream',type:'line',source:'vt','source-layer':'stream',paint:{'line-color':'#9ccbe8','line-width':[...em,10,.5,15,3]}},
    {id:'evac',type:'fill',source:'vil',filter:['>',['get','r'],0],paint:{'fill-color':['match',['get','r'],1,'#d01f0c',2,'#f0562b','#ff9a6b'],'fill-opacity':.42}},
    {id:'ash',type:'raster',source:'ash',paint:{'raster-fade-duration':0,'raster-opacity':.85}},
    {id:'m-case',type:'line',source:'vt','source-layer':'road',filter:['<',['get','k'],8],layout:{'line-cap':'round'},paint:{'line-color':'#b9b7a8','line-width':['interpolate',['exponential',1.5],['zoom'],10,['match',['get','k'],0,2.4,1,1.6,0],16,['match',['get','k'],0,17,1,15,2,12,3,10,8]]}},
    {id:'road',type:'line',source:'vt','source-layer':'road',filter:['<',['get','k'],8],layout:{'line-cap':'round'},paint:{'line-color':['match',['get','k'],0,'#ffc94d',1,'#ffe08a','#ffffff'],'line-width':['interpolate',['exponential',1.5],['zoom'],10,['match',['get','k'],0,1.5,1,1,.4],16,['match',['get','k'],0,14,1,12,2,9,3,7,5]]}},
    {id:'rail',type:'line',source:'vt','source-layer':'road',filter:['==',['get','k'],8],paint:{'line-color':'#6b5fa8','line-width':1.6,'line-dasharray':[3,2]}},
    {id:'vl',type:'line',source:'vil',minzoom:10.5,paint:{'line-color':'#fff','line-opacity':.45,'line-width':.8}},{id:'evl',type:'line',source:'vil',filter:['>',['get','r'],0],paint:{'line-color':'#fff','line-width':1.4,'line-opacity':.85}},
    {id:'ring',type:'line',source:'ring',paint:{'line-color':'#fff','line-width':1.6,'line-dasharray':[4,3]}},{id:'sel',type:'line',source:'vil',filter:['==',['get','c'],'-'],paint:{'line-color':'#1b1d19','line-width':8}},{id:'sel2',type:'line',source:'vil',filter:['==',['get','c'],'-'],paint:{'line-color':'#f4e04d','line-width':4.5}},
    {id:'hit',type:'fill',source:'vil',paint:{'fill-opacity':0}},
    {id:'bld',type:'fill-extrusion',source:'vt','source-layer':'bld',minzoom:13,paint:{'fill-extrusion-color':['interpolate',['linear'],['get','h'],0,'#e3ddcf',40,'#cfc8bb',120,'#aebcc6'],'fill-extrusion-height':['get','h'],'fill-extrusion-opacity':.92}},
    ...[['t-road','vt',{'symbol-placement':'line','text-size':13},13,['all',['has','n'],['<',['get','k'],4]]],['t-ring','ring',{'text-size':15},0,['==',['geometry-type'],'Point']],['t-vil','lab',{'text-size':13,'symbol-sort-key':['-',0,['get','r']]},12.6,['==',['get','r'],0]],['t-ev','lab',{'text-size':[...em,10,12,13,17]},10.3,['>',['get','r'],0]],['t-dis','dis',{'text-size':17,'text-letter-spacing':.1},0],['t-pick','pick',{'text-size':14,'text-offset':[0,1],'text-anchor':'top'},0],['t-peak','peak',{'text-size':14,'text-anchor':'top','text-offset':[0,.4]},10]]
     .map(([id,source,layout,minzoom,filter])=>({id,type:'symbol',source,minzoom,...(source=='vt'?{'source-layer':'road'}:{}),...(filter?{filter}:{}),...(id=='t-dis'?{maxzoom:12.8}:{}),layout:{'text-field':['get','n'],'text-font':['Noto Sans TC Bold'],...layout},paint:{'text-color':id=='t-pick'?'#f4e04d':'#fff','text-halo-color':'#14180f','text-halo-width':1.6}})),
    {id:'pick',type:'circle',source:'pick',paint:{'circle-radius':7,'circle-color':'#f4e04d','circle-stroke-color':'#14180f','circle-stroke-width':2.5}}]}});
 map.touchZoomRotate.enable();
 map.on('error',e=>{if(!/no tile/.test(e.error?.message))console.warn(e.error?.message)});
 map.on('load',()=>{map.setTerrain({source:'dem',exaggeration:EX});
  map.addLayer({id:'grab-matrix',type:'custom',renderingMode:'3d',onAdd(){},render(gl,a){mat=a.defaultProjectionData.mainMatrix}});
  ready=true;VENT.forEach((v,i)=>{const e=document.createElement('button');e.type='button';e.className='vt';e.setAttribute('aria-label','從'+v.n+'噴發');e.innerHTML='<i></i>';e.onclick=q=>{q.stopPropagation();s.vent=i;vents();scene();draw()};v.el=e;new m.Marker({element:e,anchor:'bottom'}).setLngLat(v.p).addTo(map)});
  vents();layers();draw();scene();
  $('load').classList.add('off');setTimeout(()=>$('load').hidden=true,600);
  const v=byCode.get(s.code);if(v)fly();else map.flyTo({center:[121.546,25.135],zoom:small()?10.9:12,pitch:64,bearing:-14,padding:pad(),duration:calm?0:5200,curve:1.3})});
 map.on('click','hit',e=>{const id=e.features[0].properties.c;if(small()&&document.body.classList.contains('low'))sheet('');look(id)});
 map.on('mouseenter','hit',()=>map.getCanvas().style.cursor='pointer');map.on('mouseleave','hit',()=>map.getCanvas().style.cursor='');
 for(const n of['dragstart','zoomstart','rotatestart','pitchstart'])map.on(n,e=>{if(e.originalEvent)stop()})}
const EX=1.8,vents=()=>VENT.forEach((v,i)=>v.el?.classList.toggle('on',i==s.vent));
function layers(){for(const l of LAY)$('l-'+l[0]).checked=s.on[l[0]];$('l-hi').checked=s.hi;$('base').textContent=s.sat?'地圖':'衛星';if(!ready)return;const vis=(i,o)=>map.setLayoutProperty(i,'visibility',o?'visible':'none');
 ['evac','evl','ring','t-ring'].forEach(i=>vis(i,s.on.evac));vis('ash',s.on.ash);['pick','t-pick'].forEach(i=>vis(i,s.on.pick));vis('sat',s.sat);['m-bg','m-green','m-hill','m-water','m-stream','m-case'].forEach(i=>vis(i,!s.sat));map.setPaintProperty('road','line-opacity',s.sat?.38:1);weather();save()}
$('layers').onchange=e=>{const k=e.target.id.slice(2);if(k=='hi')s.hi=e.target.checked;else s.on[k]=e.target.checked;layers()};
$('lay').onclick=()=>{const o=$('layers').hidden;$('layers').hidden=!o;$('lay').setAttribute('aria-expanded',o)};
$('base').onclick=()=>{s.sat=!s.sat;layers()};$('tilt').onclick=()=>{if(!ready)return;stop();const f=map.getPitch()>20;map.easeTo({pitch:f?0:62,bearing:f?0:-14,duration:calm?0:900});$('tilt').textContent=f?'3D':'2D'};
$('spin').onclick=()=>{orbit=!orbit;$('spin').setAttribute('aria-pressed',orbit);if(orbit&&ready&&map.getPitch()<40)map.easeTo({pitch:62,duration:800})};
$('home').onclick=()=>{if(ready){stop();map.flyTo({center:VENT[s.vent].p,zoom:13,pitch:70,bearing:-30,padding:pad(),duration:calm?0:2600})}};

/* ---------- 風、灰、雨的動畫 ---------- */
const cv=$('fx'),cx=cv.getContext('2d'),NW=innerWidth<=820?420:900,NA=innerWidth<=820?500:1000;let W0,H0,dp;
const fit=()=>{dp=Math.min(devicePixelRatio||1,1.5);W0=innerWidth;H0=innerHeight;cv.width=W0*dp;cv.height=H0*dp;if(ready&&small()!==wide){wide=small();map.setPadding(pad())}};let wide=small();fit();addEventListener('resize',fit);
const elev=(lo,la)=>{const[W,S,E,N]=DEM.b,x=(lo-W)/(E-W)*DEM.w-.5,y=(N-la)/(N-S)*DEM.h-.5;if(x<0||y<0||x>DEM.w-2||y>DEM.h-2)return 0;const i=x|0,j=y|0,a=x-i,c=y-j,k=j*DEM.w+i,z=DEM.z;return(z[k]*(1-a)+z[k+1]*a)*(1-c)+(z[k+DEM.w]*(1-a)+z[k+DEM.w+1]*a)*c};
const proj=(lo,la,z)=>{const x=(lo+180)/360,q=la*Math.PI/180,y=(1-Math.log(Math.tan(q)+1/Math.cos(q))/Math.PI)/2,h=z/(40075016.686*Math.cos(q)),m=mat,w=m[3]*x+m[7]*y+m[11]*h+m[15];if(w<=0)return null;return[((m[0]*x+m[4]*y+m[8]*h+m[12])/w+1)/2*W0,(1-(m[1]*x+m[5]*y+m[9]*h+m[13])/w)/2*H0,w]};
const wp=Array.from({length:NW},()=>({a:0,t:[]})),rn=Math.random,gauss=()=>Math.sqrt(-2*Math.log(1-rn()))*Math.cos(6.283*rn());
const ap=Array.from({length:NA},()=>{let r=rn()*SIM.MS,g=0;while(g<7&&(r-=SIM.MF[g])>0)g++;return{q:Math.cbrt(rn()),g,r:rn(),jx:gauss(),jy:gauss()}});
const puff=[['86,76,70',.75],['150,142,136',.42]].map(([c,a])=>{const k=document.createElement('canvas');k.width=k.height=64;const g=k.getContext('2d'),q=g.createRadialGradient(32,32,0,32,32,32);q.addColorStop(0,`rgba(${c},${a})`);q.addColorStop(.5,`rgba(${c},${a*.45})`);q.addColorStop(1,`rgba(${c},0)`);g.fillStyle=q;g.fillRect(0,0,64,64);return k});
let last=0;
function frame(n){requestAnimationFrame(frame);const dt=Math.min(.05,(n-last)/1000);last=n;if(document.hidden)return;
 if(playing){let t=T+dt*.75;if(t>=12){t=12;playing=false;$('play').textContent='重播'}T=t;frame.k=(frame.k||0)+1;if(frame.k%(small()?8:4)==0||!playing)setT(t)}
 if(orbit&&ready&&!map.isEasing())map.setBearing(map.getBearing()+dt*7);
 cx.setTransform(dp,0,0,dp,0,0);cx.clearRect(0,0,W0,H0);if(!mat||!P)return;
 if(s.on.wind){const b=map.getBounds(),lo0=Math.max(b.getWest(),120.9),lo1=Math.min(b.getEast(),122.3),la0=Math.max(b.getSouth(),24.6),la1=Math.min(b.getNorth(),25.34),sc=2**(12.2-map.getZoom())*(s.hi?14:46),hw=P.wind(5800),pal=s.sat?['rgba(255,255,255,.75)','rgba(244,224,77,.9)']:['rgba(20,60,110,.7)','rgba(150,50,10,.85)'],bk=[new Path2D,new Path2D];
  for(const p of wp){if(p.a<=0||p.x<lo0||p.x>lo1||p.y<la0||p.y>la1){p.x=lo0+rn()*(lo1-lo0);p.y=la0+rn()*(la1-la0);p.a=calm?1e9:1+rn()*2.6;p.t=[];if(calm)for(let i=0;i<9;i++){const w=s.hi?hw:G(p.x,p.y);p.t.push([p.x,p.y]);p.x+=w[0]*.05*sc/SIM.KX;p.y+=w[1]*.05*sc/SIM.KY}}
   const w=s.hi?hw:G(p.x,p.y),sp=Math.hypot(...w);if(!calm){p.a-=dt;p.x+=w[0]*dt*sc/SIM.KX;p.y+=w[1]*dt*sc/SIM.KY;p.t.push([p.x,p.y]);if(p.t.length>14)p.t.shift()}
   const B2=bk[sp>(s.hi?25:9)?1:0];let f=0;for(const q of p.t){const c=proj(q[0],q[1],s.hi?3200:elev(q[0],q[1])*EX+70);if(c){f?B2.lineTo(c[0],c[1]):B2.moveTo(c[0],c[1]);f=1}else f=0}}
  cx.lineWidth=1.5;cx.lineCap='round';bk.forEach((p,i)=>{cx.strokeStyle=pal[i];cx.stroke(p)})}
 if(s.on.ash&&T>0){const v=VENT[s.vent],top=A.h,ref=proj(v.p[0],v.p[1],v.z*EX);
  if(ref){const u=proj(v.p[0]+500/SIM.KX,v.p[1],v.z*EX),px=u?Math.hypot(u[0]-ref[0],u[1]-ref[1])/500*ref[2]:0,o=[];
   for(const a of ap){const rel=a.r*A.d,age=(T-rel)*3600;if(age<0)continue;const z0=a.q*top,rise=Math.min(1,age/420),z=rise<1?z0*rise:z0-SIM.VT[a.g]*(age-420);if(z<=0)continue;let x,y;const sg=(200+.12*z0)*Math.max(.25,rise)+(rise<1?0:Math.sqrt(3000*(age-420)));
    if(rise<1){const w=P.wind(v.z+z);x=w[0]*age*.3;y=w[1]*age*.3}else{const c0=P.cum(v.z+z0),c1=P.cum(v.z+z);x=(c0[0]-c1[0])/SIM.VT[a.g];y=(c0[1]-c1[1])/SIM.VT[a.g]}
    const c=proj(v.p[0]+(x+a.jx*sg)/SIM.KX,v.p[1]+(y+a.jy*sg)/SIM.KY,(v.z+z)*EX*.8);if(c&&c[0]>-80&&c[0]<W0+80)o.push([c[2],c[0],c[1],Math.min(46,Math.max(1.5,(rise<1?420:330)*px/c[2])),rise<1])}
   o.sort((a,b)=>b[0]-a[0]);for(const q of o){const z=q[3]*2.6;cx.drawImage(q[4]?puff[0]:puff[1],q[1]-z,q[2]-z,2*z,2*z)}
   if(T<A.d){const g=cx.createRadialGradient(ref[0],ref[1],0,ref[0],ref[1],34);g.addColorStop(0,'rgba(255,190,60,.95)');g.addColorStop(.4,'rgba(255,80,20,.6)');g.addColorStop(1,'rgba(255,60,0,0)');cx.fillStyle=g;cx.beginPath();cx.arc(ref[0],ref[1],34,0,6.283);cx.fill()}}}
 const mm=rain();if(mm>0&&!calm){const k=Math.min(260,60+mm*40);cx.strokeStyle='rgba(210,228,245,.42)';cx.lineWidth=1;cx.beginPath();for(let i=0;i<k;i++){const x=(i*137.5+n*.05)%W0,y=(i*89.3+n*(.7+i%5*.06))%H0;cx.moveTo(x,y);cx.lineTo(x-3,y+15)}cx.stroke()}}

/* ---------- 問一句話 ---------- */
let sample=null,busy=false,past='';
const strip=t=>t.replace(/<[^>]+>/g,m=>/^<\/(li|p|h3|ul)/.test(m)?'\n':'').replace(/\n{2,}/g,'\n').trim();
(async()=>{try{sample=await(window.claude?.use?.('sample')??null)}catch{}})();
function apply(o){if(o.lv)s.lv=o.lv;if(o.old!=null)s.old=o.old;if(o.car!=null)s.car=o.car;if(o.when){s.when=o.when;custom=null}if(o.v){s.code=o.v[2];s.town=String(o.v[0])}scene();draw();if(o.v)fly()}
$('ask').onsubmit=async e=>{e.preventDefault();const q=$('q').value.trim();if(!q||busy)return;busy=true;$('go').disabled=true;const st=t=>$('aist').textContent=t;let o=parse(q);if(o.area&&o.area.some(v=>v[2]==s.code))delete o.area;
 try{
  if(sample){st('AI 正在讀你說的狀況');
   try{const r=await sample.json(`你負責把一句話轉成查詢條件，只輸出 JSON。\n現在的條件：${JSON.stringify({里:s.code?D[byCode.get(s.code)[0]]+byCode.get(s.code)[1]:null,季節:s.when,燈號:s.lv,長輩或行動不便:s.old,沒有車:s.car})}\n使用者說：${JSON.stringify(q)}\n格式：{"district":"行政區或null","village":"里名或null","when":"now|spring|summer|autumn|winter|null","light":"g|y|o|r|null","frail":true|false|null,"nocar":true|false|null}\n沒提到的填 null。使用者只講地標或地名時，只有你確定屬於哪個里才填 village，不確定就填 null。臺北市的里：${D.map((d,i)=>d+'：'+V.filter(v=>v[0]==i).map(v=>v[1]).join('')).join('；')}`,{modelTier:'default'});
    const v=r&&V.find(v=>v[1]==r.village&&(!r.district||D[v[0]]==r.district));
    if(!o.v&&!o.area&&v&&v[2]!=s.code){o.v=v;if(!q.includes(v[1]))o.guess=1}
    if(['now','spring','summer','autumn','winter'].includes(r?.when))o.when=r.when;if('gyor'.includes(r?.light||'x'))o.lv=r.light;if(typeof r?.frail=='boolean')o.old=r.frail;if(typeof r?.nocar=='boolean')o.car=r.nocar}
   catch(x){if(x?.code=='not_granted')sample=null}}
  const opts=o.area||(o.guess&&o.v?[o.v]:null);if(opts){o.v=null;s.code='';apply(o);st('');$('ai').hidden=false;$('ai').innerHTML=`<p>${o.area?esc(o.guess)+'一帶有好幾個里，有的要撤、有的不用。你家是哪一個？':'你家是這個里嗎？不是的話，請在下面選里或點地圖。'}</p><div class="opt">${opts.map(v=>`<button type="button" data-c="${v[2]}">${v[1]}</button>`).join('')}</div>`;
   $('ai').onclick=e=>{const c=e.target.dataset.c;if(c){$('ai').onclick=null;s.code=c;s.town=String(byCode.get(c)[0]);$('ask').requestSubmit()}};return}
  apply(o);const v=byCode.get(s.code);
  if(!v){st('');$('ai').hidden=false;$('ai').textContent='我還不知道你家在哪個里。請加上里名，例如「住北投區林泉里」，或直接在地圖上點你家。';return}
  const a=answer(v,s),lt=L.find(l=>l[0]==s.lv)[1],c=A.at(...cen(v));
  const short=`${a.name}，${lt}燈時：${a.big}。${a.say}`;$('ai').hidden=false;$('ai').textContent=short;
  if(!sample){st(window.claude?'已照你說的調好地圖和條件。這次沒有用到 AI。':'已照你說的調好地圖和條件。這個網址沒有接 AI，答案來自撤離名單。');return}
  st('AI 正在寫這家人的計畫');
  const facts=`判斷結果（不可更改）：${short}\n${strip(a.b)}\n模擬（只供參考，不可用來改變判斷）：${custom?'自訂風向':s.when=='now'?'現在的風':SN[s.when]+'常見的風'}下，${VENT[s.vent].n}${['小','中','大'][s.size]}型噴發，${v[1]}積灰${thick(c)}。`;
  const r=await sample(`你幫臺北市民把火山撤離資訊整理成這一家人的計畫。用繁體中文，口氣平實，長輩也看得懂。\n規則：第一行原樣寫出判斷結果的「撤或留」，不可改變或弱化。只能用下面的事實，不可自己編地址、電話、收容所、時間或官方規定；事實沒有的就請他問里長或打 1999。用 3 到 5 個短步驟，每步一行，照先後順序，扣緊他家的狀況。不用標題、表格、粗體或星號，全文 200 字內。\n${past?'上一輪：'+past+'\n':''}他說：${JSON.stringify(q)}\n事實：\n${facts}`,{modelTier:'default',onText:({text})=>{$('ai').textContent=text}});
  $('ai').textContent=r.text;past=(q+' → '+r.text).slice(0,600);st('AI 寫的步驟可能有錯，撤或留以下面的答案和市府通知為準。')}
 catch(x){st(x?.code=='rate_limited'?'AI 用量暫時滿了，先看下面的答案。':'AI 這次沒有回應，先看下面的答案。')}
 finally{busy=false;$('go').disabled=false}};

/* ---------- 事件與啟動 ---------- */
$('town').onchange=e=>{s.town=e.target.value;s.code='';draw()};$('vill').onchange=e=>{s.code=e.target.value;draw();fly()};
$('lv').onchange=e=>{s.lv=e.target.value;draw()};$('opt').onchange=e=>{s[e.target.id]=e.target.checked;draw()};$('f').onsubmit=e=>e.preventDefault();
$('vent').onchange=e=>{s.vent=+e.target.value;vents();scene();draw()};$('size').onchange=e=>{s.size=+e.target.value;scene();draw()};
addEventListener('hashchange',()=>{if(h()){draw();fly()}});
P=SIM.prof(SNAP.w);scene();draw();getLive();setInterval(()=>{if(!document.hidden&&s.when=='now')getLive()},9e5);
function flat(){$('load').hidden=true;map=null;ready=false;for(const i of['tools','dial','erupt','fx','layers'])$(i).hidden=true;$('map').innerHTML='<svg id="flat" viewBox="-1010 -480 1850 2920">'+V.map(v=>`<path class="z${ring(v)}" data-c="${v[2]}" d="${v[6]}"><title>${v[1]}</title></path>`).join('')+'</svg>';$('flat').onclick=e=>{const c=e.target.dataset.c;if(c)look(c)};$('stat').innerHTML='這台裝置開不了 3D，改用平面地圖，查詢結果一樣。'+$('stat').innerHTML;draw()}
try{if(!window.maplibregl)throw Error('lib');init();requestAnimationFrame(frame);setTimeout(()=>{if(!ready){$('loadt').textContent='地形比較大，還在載入。';$('load').onclick=()=>$('load').hidden=true}},8000);setTimeout(()=>{if(!ready){$('load').hidden=true}},20000)}catch(e){console.warn(String(e));flat()}
if(location.hostname=='localhost')window.__t={get map(){return map},parseLive,get s(){return s},setT,get ready(){return ready}};
}
