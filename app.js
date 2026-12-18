/* แผนที่จุดเสี่ยง ชม.12 · เว็บแอปบนมือถือ (เก็บข้อมูลใน Google Sheet ผ่าน Apps Script) */
{
const TYPES=[{k:'dirt',t:'บ่อดิน',c:'#8d5524'},{k:'sand',t:'บ่อทราย',c:'#d9a52f'},{k:'swid',t:'ไร่หมุนเวียน',c:'#5f9a2b'},{k:'ginger',t:'ไร่ขิง',c:'#f08c00'},{k:'clear',t:'เปิดพื้นที่ใหม่',c:'#d62828'},{k:'other',t:'อื่นๆ',c:'#6c7a89'}];
const ST=[{k:'new',t:'พบใหม่'},{k:'checked',t:'ตรวจแล้ว'},{k:'case',t:'ดำเนินคดี'},{k:'closed',t:'ยุติ'}];
const TAM=['บ้านจันทร์','แม่แดด','แจ่มหลวง','ไม่ระบุ'];
const SAT_BOUNDS=[[18.773,98.0104],[19.2541,98.5825]];
const VERIFY_M=50; /* ยืนยันผ่านเมื่อห่างจุดไม่เกิน 50 ม. บวกความคลาดเคลื่อนของ GPS */
const $=i=>document.getElementById(i);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tOf=k=>TYPES.find(x=>x.k===k)||TYPES[5];
const sOf=k=>ST.find(x=>x.k===k)||ST[0];
const ymd=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const today=()=>ymd(new Date());
const thMon=['ม.ค.','ก.พ.','มี.ค.','เม.ย.','พ.ค.','มิ.ย.','ก.ค.','ส.ค.','ก.ย.','ต.ค.','พ.ย.','ธ.ค.'];
const thDate=s=>{if(!s)return'-';const[y,m,d]=String(s).slice(0,10).split('-').map(Number);if(!y||!m)return String(s);return d+' '+thMon[m-1]+' '+String(y+543).slice(2)};
const thTime=s=>{const d=new Date(s);return isNaN(d)?'-':thDate(ymd(d))+' '+String(d.getHours()).padStart(2,'0')+':'+String(d.getMinutes()).padStart(2,'0')+' น.'};
const ls={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v)}catch(e){return d}},set(k,v){try{localStorage.setItem(k,JSON.stringify(v));return true}catch(e){return false}}};

/* UTM zone 47N, WGS84 */
const K0=0.9996,A=6378137,F=1/298.257223563,E2=F*(2-F),EP=E2/(1-E2),L0=99*Math.PI/180;
function toUTM(lat,lng){const p=lat*Math.PI/180,l=lng*Math.PI/180,s=Math.sin(p),c=Math.cos(p),t=Math.tan(p),N=A/Math.sqrt(1-E2*s*s),T=t*t,C=EP*c*c,a=c*(l-L0),e4=E2*E2,e6=e4*E2;
 const M=A*((1-E2/4-3*e4/64-5*e6/256)*p-(3*E2/8+3*e4/32+45*e6/1024)*Math.sin(2*p)+(15*e4/256+45*e6/1024)*Math.sin(4*p)-(35*e6/3072)*Math.sin(6*p));
 return[K0*N*(a+(1-T+C)*a**3/6+(5-18*T+T*T+72*C-58*EP)*a**5/120)+5e5,K0*(M+N*t*(a*a/2+(5-T+9*C+4*C*C)*a**4/24+(61-58*T+T*T+600*C-330*EP)*a**6/720))]}
function fromUTM(x,y){x-=5e5;const e4=E2*E2,e6=e4*E2,mu=y/K0/(A*(1-E2/4-3*e4/64-5*e6/256)),e1=(1-Math.sqrt(1-E2))/(1+Math.sqrt(1-E2));
 const p1=mu+(3*e1/2-27*e1**3/32)*Math.sin(2*mu)+(21*e1*e1/16-55*e1**4/32)*Math.sin(4*mu)+(151*e1**3/96)*Math.sin(6*mu)+(1097*e1**4/512)*Math.sin(8*mu);
 const s=Math.sin(p1),c=Math.cos(p1),t=Math.tan(p1),N=A/Math.sqrt(1-E2*s*s),T=t*t,C=EP*c*c,R=A*(1-E2)/(1-E2*s*s)**1.5,D=x/(N*K0);
 const lat=p1-(N*t/R)*(D*D/2-(5+3*T+10*C-4*C*C-9*EP)*D**4/24+(61+90*T+298*C+45*T*T-252*EP-3*C*C)*D**6/720);
 const lng=L0+(D-(1+2*T+C)*D**3/6+(5-2*C+28*T-3*C*C+8*EP+24*T*T)*D**5/120)/c;return[lat*180/Math.PI,lng*180/Math.PI]}
const ok=(la,lo)=>la>5&&la<21&&lo>97&&lo<106?{lat:+la.toFixed(6),lng:+lo.toFixed(6)}:null;
function parseCoord(s){const nums=(String(s).match(/-?\d+(?:\.\d+)?/g)||[]).map(Number);
 const big=nums.filter(v=>Math.abs(v)>1000);
 if(big.length>=2){const[e,nn]=big[0]>1e6?[big[1],big[0]]:[big[0],big[1]];const[la,lo]=fromUTM(e,nn);return ok(la,lo)}
 const sm=nums.filter(v=>Math.abs(v)<=180);
 if(sm.length>=2){let[a,b]=sm.slice(-2);if(Math.abs(a)>90)[a,b]=[b,a];return ok(a,b)}
 return null}
const utmTxt=p=>{const[e,n]=toUTM(p.lat,p.lng);return'UTM 47Q '+Math.round(e)+' '+Math.round(n)};
function dist(a,b){const r=Math.PI/180,dl=(b.lat-a.lat)*r,dn=(b.lng-a.lng)*r,x=Math.sin(dl/2)**2+Math.cos(a.lat*r)*Math.cos(b.lat*r)*Math.sin(dn/2)**2;return 2*6371008*Math.asin(Math.sqrt(x))}
function polyOf(p){try{const a=typeof p.poly==='string'?JSON.parse(p.poly||'null'):p.poly;return Array.isArray(a)&&a.length>2?a:null}catch(e){return null}}
function rai(a){const u=a.map(([la,lo])=>toUTM(la,lo));let s=0;for(let i=0;i<u.length;i++){const[x1,y1]=u[i],[x2,y2]=u[(i+1)%u.length];s+=x1*y2-x2*y1}return Math.abs(s)/2/1600}
const cen=a=>[a.reduce((s,p)=>s+p[0],0)/a.length,a.reduce((s,p)=>s+p[1],0)/a.length];
const newId=()=>'p'+Date.now().toString(36)+Math.random().toString(36).slice(2,6);

/* settings: a setup link carries #setup=<base64 json> */
let cfg=ls.get('chm12-cfg',{url:'',key:'',name:''});
(function(){const m=location.hash.match(/^#setup=(.+)$/);if(!m)return;
 try{const o=JSON.parse(decodeURIComponent(escape(atob(m[1]))));if(o.url&&o.key){cfg={...cfg,url:o.url,key:o.key,esri:o.esri||cfg.esri||''};ls.set('chm12-cfg',cfg)}}catch(e){}
 history.replaceState(null,'',location.pathname+location.search)})();

/* GPS */
function getFix(onProgress,maxMs=25000,goodAcc=10){return new Promise((res,rej)=>{
 if(!navigator.geolocation){rej(new Error('nogeo'));return}
 let best=null;const done=()=>{navigator.geolocation.clearWatch(w);clearTimeout(t);best?res(best):rej(new Error('timeout'))};
 const w=navigator.geolocation.watchPosition(p=>{const f={lat:+p.coords.latitude.toFixed(6),lng:+p.coords.longitude.toFixed(6),acc:Math.round(p.coords.accuracy),at:new Date(p.timestamp).toISOString()};
  if(!best||f.acc<=best.acc)best=f;onProgress&&onProgress(best);if(best.acc<=goodAcc)done()},
  e=>{if(e.code===1){navigator.geolocation.clearWatch(w);clearTimeout(t);rej(new Error('denied'))}},{enableHighAccuracy:true,maximumAge:0,timeout:maxMs});
 const t=setTimeout(done,maxMs)})}
const gpsErr=e=>e.message==='denied'?'เครื่องไม่อนุญาตให้ใช้ตำแหน่ง เปิดสิทธิ์ตำแหน่งให้เบราว์เซอร์ในการตั้งค่ามือถือ':e.message==='nogeo'?'เครื่องนี้ไม่รองรับ GPS':'จับสัญญาณ GPS ไม่ได้ ลองออกไปที่โล่งแล้วกดใหม่';

/* server */
const online=()=>navigator.onLine!==false;
async function api(action,body={}){if(!cfg.url||!cfg.key)throw new Error('nocfg');
 const r=await fetch(cfg.url,{method:'POST',headers:{'Content-Type':'text/plain;charset=utf-8'},body:JSON.stringify({...body,action,key:cfg.key})});
 const j=await r.json();if(!j.ok)throw new Error(j.error||'server');return j}

/* state */
let pts=ls.get('chm12-cache',[]).map(norm),queue=ls.get('chm12-queue',[]);
let sel=null,editing=null,picking=false,drawing=false,fitted=false,poly=null,dpts=[],dline=null,photos=[],fix=null,me=null,meLayer=null;
const filt={types:new Set(TYPES.map(x=>x.k)),status:'all',tambon:'all'};
function norm(v){const p={...v,lat:+v.lat,lng:+v.lng};p.type=TYPES.some(t=>t.k===p.type)?p.type:'other';p.area=p.area===''||p.area==null?null:+p.area;
 p.photoIds=Array.isArray(p.photoIds)?p.photoIds:String(p.photos||'').split(',').filter(Boolean);return p}
const banner=t=>{$('banner').textContent=t||'';$('banner').classList.toggle('on',!!t)};

/* static controls */
$('legend').innerHTML=TYPES.map(x=>`<button class="chip" type="button" aria-pressed="true" data-k="${x.k}"><i style="background:${x.c}"></i>${x.t}</button>`).join('');
$('fstatus').innerHTML+=ST.map(x=>`<option value="${x.k}">${x.t}</option>`).join('');
$('ftambon').innerHTML+=TAM.map(x=>`<option>${x}</option>`).join('');
$('f-status').innerHTML=ST.map(x=>`<option value="${x.k}">${x.t}</option>`).join('');
$('f-tambon').innerHTML=TAM.map(x=>`<option>${x}</option>`).join('');
$('ftypes').innerHTML=TYPES.map(x=>`<input type="radio" name="ftype" id="ft-${x.k}" value="${x.k}"><label for="ft-${x.k}"><i style="background:${x.c}"></i>${x.t}</label>`).join('');

/* map */
let map=null,layer=null,sat=null,osm=null,esri=null,layerCtl=null;
const ESRI_ATTR='Powered by Esri | Esri, Maxar, Earthstar Geographics, and the GIS User Community';
function setBase(){if(!map)return;
 if(layerCtl){layerCtl.remove();layerCtl=null}
 const cur=[esri,sat,osm].find(l=>l&&map.hasLayer(l));
 if(esri){if(map.hasLayer(esri))esri.remove();esri=null}
 const base={};
 if(cfg.esri){esri=L.tileLayer('https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}?token='+encodeURIComponent(cfg.esri),{maxZoom:21,maxNativeZoom:19,attribution:ESRI_ATTR});
  let warned=false;esri.on('tileerror',()=>{if(warned||!online())return;warned=true;banner('โหลดภาพ Esri ไม่ได้ ตรวจรหัส API key ในแท็บตั้งค่า หรือโควตาเดือนนี้อาจหมดแล้ว');});
  base['ภาพดาวเทียมละเอียด (Esri)']=esri;
  /* fetch the service's own credit line for the attribution */
  fetch('https://ibasemaps-api.arcgis.com/arcgis/rest/services/World_Imagery/MapServer?f=json&token='+encodeURIComponent(cfg.esri)).then(r=>r.json()).then(j=>{if(j&&j.copyrightText&&esri){const t='Powered by Esri | '+String(j.copyrightText).slice(0,200);if(map.hasLayer(esri)){map.attributionControl.removeAttribution(esri.options.attribution);map.attributionControl.addAttribution(t)}esri.options.attribution=t}}).catch(()=>{});}
 base['Sentinel-2 (ภาพใหม่กว่า ละเอียด 10 ม.)']=sat;base['แผนที่ถนน']=osm;
 const pick=cur&&cur!==esri?cur:(esri||sat);
 [sat,osm].forEach(l=>{if(l!==pick&&map.hasLayer(l))l.remove()});
 if(!map.hasLayer(pick))pick.addTo(map);
 layerCtl=L.control.layers(base,null,{position:'topright',collapsed:true}).addTo(map)}
if(window.L){
 map=L.map('map',{zoomControl:false,zoomSnap:.5,maxZoom:21,attributionControl:true}).setView([19.06,98.29],11);
 map.attributionControl.setPrefix(false);
 L.control.zoom({position:'bottomright'}).addTo(map);
 map.createPane('sat').style.zIndex=250;
 sat=L.imageOverlay('sat.jpg',SAT_BOUNDS,{pane:'sat',interactive:false,attribution:'Sentinel-2 cloudless (s2maps.eu) by EOX IT Services GmbH, Contains modified Copernicus Sentinel data, CC BY-NC-SA 4.0'});
 osm=L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:21,maxNativeZoom:19,attribution:'© OpenStreetMap contributors'});
 setBase();
 layer=L.layerGroup().addTo(map);meLayer=L.layerGroup().addTo(map);
 map.on('click',e=>{if(drawing){addV([+e.latlng.lat.toFixed(6),+e.latlng.lng.toFixed(6)]);return}if(!picking)return;
  $('f-coord').value=e.latlng.lat.toFixed(6)+', '+e.latlng.lng.toFixed(6);fix=null;endPick();showCoord()});
}else{$('mapbox').hidden=true;banner('โหลดแผนที่ไม่ได้ ต้องเปิดแอปครั้งแรกตอนมีเน็ต')}
$('mebtn').onclick=async()=>{$('mebtn').textContent='กำลังหาตำแหน่ง…';
 try{const f=await getFix(null,15000,25);me=f;drawMe();map&&map.setView([f.lat,f.lng],Math.max(map.getZoom(),14));$('mebtn').textContent='±'+f.acc+' ม.'}catch(e){banner(gpsErr(e));$('mebtn').textContent='ตำแหน่งฉัน'}};
function drawMe(){if(!map||!me)return;meLayer.clearLayers();L.circle([me.lat,me.lng],{radius:me.acc,color:'#1c7ed6',weight:1,fillOpacity:.12,interactive:false}).addTo(meLayer);L.circleMarker([me.lat,me.lng],{radius:7,color:'#fff',weight:3,fillColor:'#1c7ed6',fillOpacity:1,interactive:false}).addTo(meLayer)}

const vis=()=>pts.filter(p=>filt.types.has(p.type)&&(filt.status==='all'||p.status===filt.status)&&(filt.tambon==='all'||(p.tambon||'ไม่ระบุ')===filt.tambon));
const vTag=p=>p.verified_ok==='yes'?'<span class="tag ok">ยืนยันในพื้นที่</span>':p.verified_ok==='no'?'<span class="tag no">ยืนยันไม่ผ่าน</span>':'';
const qTag=p=>p._pending?'<span class="tag q">รอส่ง</span>':'';

function drawMap(){if(!map)return;layer.clearLayers();const v=vis();
 v.forEach(p=>{const g=polyOf(p);if(g){const c=tOf(p.type).c;L.polygon(g,{color:c,weight:2,fillColor:c,fillOpacity:.25}).on('click',()=>{if(!drawing&&!picking)openDetail(p.id)}).addTo(layer)}});
 v.forEach(p=>{const t=tOf(p.type),s=p.status;
  L.circleMarker([p.lat,p.lng],{radius:s==='new'?11:9,color:s==='case'?'#111':'#fff',weight:s==='new'?3:2,dashArray:s==='case'?'3 3':null,fillColor:t.c,fillOpacity:s==='closed'?.35:.95}).on('click',()=>{if(!drawing&&!picking)openDetail(p.id)}).addTo(layer)});
 if(!fitted&&pts.length){fitted=true;map.fitBounds(L.latLngBounds(pts.map(p=>[p.lat,p.lng])).pad(.3),{maxZoom:13})}}

function render(){
 const d30=new Date();d30.setDate(d30.getDate()-30);const c30=ymd(d30);
 $('k-all').textContent=pts.length;$('k-new').textContent=pts.filter(p=>p.status==='new').length;$('k-ver').textContent=pts.filter(p=>p.verified_ok==='yes').length;$('k-30').textContent=pts.filter(p=>String(p.date||'')>=c30).length;
 const v=vis().sort((a,b)=>String(b.date||'').localeCompare(String(a.date||'')));
 $('list').innerHTML=v.length?v.map(p=>{const t=tOf(p.type),s=sOf(p.status);return`<button class="item" type="button" data-id="${esc(p.id)}"><i style="background:${t.c}"></i><span><b>${t.t}</b>${vTag(p)}${qTag(p)}<br><span class="meta">${esc(thDate(p.date))} · ต.${esc(p.tambon||'ไม่ระบุ')}${p.place?' · '+esc(p.place):''}${p.photoIds.length?' · รูป '+p.photoIds.length:''}</span></span><span class="pill s-${s.k}">${s.t}</span></button>`}).join(''):`<p class="empty">${pts.length?'ไม่มีจุดตามตัวกรองนี้':'ยังไม่มีจุด กด "+ แจ้งจุดใหม่" เพื่อเริ่ม'}</p>`;
 const max=Math.max(1,...TYPES.map(x=>pts.filter(p=>p.type===x.k).length));
 $('bytype').innerHTML=TYPES.map(x=>{const n=pts.filter(p=>p.type===x.k).length;return`<div class="brow"><span>${x.t}</span><div class="tr"><div style="width:${n/max*100}%;background:${x.c}"></div></div><b>${n}</b></div>`}).join('');
 $('bytam').innerHTML=`<thead><tr><th>ตำบล</th>${ST.map(s=>`<th>${s.t}</th>`).join('')}<th>รวม</th></tr></thead><tbody>`+TAM.map(t=>{const r=pts.filter(p=>(p.tambon||'ไม่ระบุ')===t);return`<tr><td>${t}</td>${ST.map(s=>`<td>${r.filter(p=>p.status===s.k).length}</td>`).join('')}<td><b>${r.length}</b></td></tr>`}).join('')+'</tbody>';
 $('q-msg').textContent=queue.length?'ค้างส่ง '+queue.length+' รายการ จะส่งให้เองเมื่อมีเน็ต':'ไม่มีรายการค้างส่ง';
 drawMap();netState();
 if(sel&&!$('detail').hidden&&document.body.classList.contains('open'))openDetail(sel,true);
}

/* load, queue */
function applyQueue(list){const m=new Map(list.map(p=>[p.id,p]));
 queue.forEach(q=>{if(q.action==='save'){const o=norm({...q.point,photos:''});o.photoIds=(q.point.photos||[]).filter(x=>x.id).map(x=>x.id);o._pending=true;m.set(o.id,{...(m.get(o.id)||{}),...o})}
  else if(q.action==='delete')m.delete(q.id);
  else if(q.action==='status'&&m.has(q.id))m.set(q.id,{...m.get(q.id),status:q.status,_pending:true});
  else if(q.action==='verify'&&m.has(q.id))m.set(q.id,{...m.get(q.id),verified_ok:q.ok?'yes':'no',verified_dist:Math.round(q.dist),verified_acc:q.acc,verified_by:q.by,verified_at:q.at,_pending:true})});
 return[...m.values()]}
let base=pts.filter(p=>!p._pending);
async function load(){if(!cfg.url||!cfg.key){banner('ยังไม่ได้ตั้งค่า เปิดแท็บ "ตั้งค่า" หรือเปิดลิงก์ตั้งค่าที่หัวหน้าส่งให้');tab('set');return}
 if(!online()){banner('ไม่มีเน็ต แสดงข้อมูลล่าสุดที่เก็บไว้ในเครื่อง');return}
 try{const j=await api('list');base=j.points.map(norm);ls.set('chm12-cache',base);pts=applyQueue(base);banner('');render()}
 catch(e){banner(e.message==='key'?'รหัสหน่วยไม่ถูกต้อง ตรวจในแท็บตั้งค่า':'โหลดข้อมูลไม่ได้ แสดงข้อมูลล่าสุดที่เก็บไว้ในเครื่อง')}}
function enqueue(op){queue.push(op);if(!ls.set('chm12-queue',queue)){queue.pop();throw new Error('full')}pts=applyQueue(base);render()}
let flushing=null;
function upsertBase(pt){const n=norm(pt),i=base.findIndex(p=>p.id===n.id);i<0?base.push(n):base[i]=n}
async function flush(){if(flushing){await flushing;if(!queue.length)return}
 if(!queue.length||!online()||!cfg.url)return;
 flushing=(async()=>{let dropped=0;
  while(queue.length){const op=queue[0];let j;
   try{j=await api(op.action,op)}
   catch(e){if(e instanceof TypeError||e instanceof SyntaxError||e.message==='nocfg')break; /* no signal, try later */
    if(e.message==='key'){banner('รหัสหน่วยไม่ถูกต้อง รายการยังค้างส่งอยู่');break}
    j=null;dropped++} /* the server refused this item, drop it so the rest can go */
   queue.shift();ls.set('chm12-queue',queue);
   if(j&&j.point)upsertBase(j.point);else if(j&&op.action==='delete')base=base.filter(p=>p.id!==op.id)}
  ls.set('chm12-cache',base);pts=applyQueue(base);render();netState();
  if(dropped)banner('มี '+dropped+' รายการที่ระบบไม่รับ (เช่น จุดถูกลบไปแล้ว) จึงไม่ได้ส่ง')})();
 await flushing;flushing=null}
async function send(op){/* try now, keep in queue if offline */
 enqueue(op);await flush();return!queue.includes(op)}
function netState(){const on=online();$('net').textContent=on?(queue.length?'รอส่ง '+queue.length:'ออนไลน์'):'ออฟไลน์';$('net').classList.toggle('off',!on)}
addEventListener('online',()=>{netState();flush().then(load)});addEventListener('offline',netState);
setInterval(()=>{netState();flush()},30000);

/* sheet */
const openSheet=()=>document.body.classList.add('open');
function closeSheet(){document.body.classList.remove('open');sel=null;editing=null}
$('veil').onclick=closeSheet;$('cancel').onclick=closeSheet;
addEventListener('keydown',e=>{if(e.key==='Escape'&&document.body.classList.contains('open'))closeSheet()});

const photoCache=new Map();
async function loadPhoto(id,img){if(photoCache.has(id)){img.src=photoCache.get(id);return}
 if(!online())return;try{const j=await api('photo',{id});const u='data:image/jpeg;base64,'+j.data;photoCache.set(id,u);img.src=u}catch(e){img.alt='โหลดรูปไม่ได้'}}

function openDetail(id,keep){const p=pts.find(x=>x.id===id);if(!p){closeSheet();return}sel=id;const t=tOf(p.type),g=polyOf(p);
 const gm=`https://www.google.com/maps/@${p.lat},${p.lng},600m/data=!3m1!1e3`;
 $('form').hidden=true;$('detail').hidden=false;
 const vtxt=p.verified_at?`${p.verified_ok==='yes'?'ผ่าน':'ไม่ผ่าน'} · ห่างจุด ${esc(p.verified_dist)} ม. (GPS ±${esc(p.verified_acc)} ม.)<br>${esc(thTime(p.verified_at))} โดย ${esc(p.verified_by||'-')}`:'ยังไม่มีการยืนยันในพื้นที่';
 $('detail').innerHTML=`<h3><span style="color:${t.c}">●</span> ${t.t}${vTag(p)}${qTag(p)}</h3>
 <div class="stbtn" role="group" aria-label="เปลี่ยนสถานะ">${ST.map(x=>`<button type="button" data-st="${x.k}" aria-pressed="${x.k===p.status}">${x.t}</button>`).join('')}</div>
 <div class="vbox"><b>ยืนยันพิกัดในพื้นที่</b><br><span class="note" id="v-txt">${vtxt}</span>
 <div class="tools" style="margin:8px 0 0"><button class="btn go" type="button" id="d-verify">ยืนยันพิกัด ณ จุดนี้</button></div></div>
 <dl><dt>วันที่พบ</dt><dd>${esc(thDate(p.date))}</dd><dt>ตำบล</dt><dd>${esc(p.tambon||'ไม่ระบุ')}</dd>${p.place?`<dt>สถานที่</dt><dd>${esc(p.place)}</dd>`:''}
 <dt>พิกัด</dt><dd>${p.lat}, ${p.lng}<br>${utmTxt(p)} (WGS 84)${p.src==='gps'?`<br><span class="note">จาก GPS ±${esc(p.gps_acc)} ม.</span>`:''}</dd>
 ${g?`<dt>ขอบเขต</dt><dd>${g.length} มุม · ประมาณ ${rai(g).toFixed(2)} ไร่</dd>`:''}${p.area!=null?`<dt>พื้นที่</dt><dd>${esc(p.area)} ไร่</dd>`:''}
 ${p.reporter?`<dt>ผู้รายงาน</dt><dd>${esc(p.reporter)}</dd>`:''}${p.note?`<dt>รายละเอียด</dt><dd>${esc(p.note)}</dd>`:''}<dt>แก้ไขล่าสุด</dt><dd>${esc(p.updated?thTime(p.updated):'-')}</dd></dl>
 ${p.photoIds.length?`<div class="gal">${p.photoIds.map((x,i)=>`<img data-pid="${esc(x)}" alt="รูปที่ ${i+1}">`).join('')}</div>`:''}
 <div class="tools"><a class="btn" href="${gm}" target="_blank" rel="noopener">ดูใน Google Maps</a><button class="btn" type="button" id="d-edit">แก้ไข</button><button class="btn dan" type="button" id="d-del">ลบ</button><button class="btn" type="button" id="d-close">ปิด</button></div><p class="note" id="d-msg"></p>`;
 $('detail').querySelectorAll('.gal img').forEach(im=>{loadPhoto(im.dataset.pid,im);im.onclick=()=>im.classList.toggle('big')});
 $('d-close').onclick=closeSheet;$('d-edit').onclick=()=>openForm(p);
 $('d-verify').onclick=()=>verify(p);
 let armed=false;$('d-del').onclick=async()=>{if(!armed){armed=true;$('d-del').textContent='กดอีกครั้งเพื่อยืนยันลบ';return}
  try{await send({action:'delete',id:p.id});closeSheet()}catch(e){$('d-msg').textContent='ลบไม่ได้ พื้นที่ในเครื่องเต็ม'}};
 $('detail').querySelectorAll('[data-st]').forEach(b=>b.onclick=async()=>{if(b.dataset.st===p.status)return;try{await send({action:'status',id:p.id,status:b.dataset.st})}catch(e){$('d-msg').textContent='บันทึกไม่ได้'}});
 if(map&&!keep)map.panTo([p.lat,p.lng]);
 openSheet()}

async function verify(p){const b=$('d-verify'),msg=$('v-txt');b.disabled=true;
 msg.textContent='กำลังจับสัญญาณ GPS… ยืนนิ่งๆ ที่จุดนั้น';
 try{const f=await getFix(x=>{msg.textContent='กำลังจับสัญญาณ GPS ±'+x.acc+' ม.'},25000,10);
  me=f;drawMe();
  const d=Math.round(dist(f,p)),okv=d<=VERIFY_M+f.acc;
  const op={action:'verify',id:p.id,lat:f.lat,lng:f.lng,acc:f.acc,dist:d,ok:okv,by:cfg.name||'',at:f.at};
  await send(op);
  const m=(okv?'ยืนยันผ่าน':'ยืนยันไม่ผ่าน')+' ห่างจุด '+d+' ม. (GPS ±'+f.acc+' ม.)'+(okv?'':' ถ้าจุดเดิมผิด ให้กดแก้ไข แล้วใช้ตำแหน่งที่ยืนอยู่');
  if(sel===p.id&&$('v-txt'))$('v-txt').textContent=m}
 catch(e){if($('v-txt'))$('v-txt').textContent=e.message==='full'?'บันทึกไม่ได้ พื้นที่ในเครื่องเต็ม':gpsErr(e)}
 if($('d-verify'))$('d-verify').disabled=false}

/* form */
function openForm(p){editing=p?p.id:null;$('detail').hidden=true;$('form').hidden=false;$('err').textContent='';
 $('sh-title').textContent=p?'แก้ไขจุด':'แจ้งจุดเสี่ยง';
 const r=$('ft-'+(p?p.type:'clear'));if(r)r.checked=true;
 $('f-coord').value=p?p.lat+', '+p.lng:'';$('f-date').value=p?String(p.date||'').slice(0,10):today();$('f-status').value=p?p.status:'new';$('f-tambon').value=p?(p.tambon||'ไม่ระบุ'):'บ้านจันทร์';
 $('f-area').value=p?.area??'';$('f-place').value=p?.place??'';$('f-note').value=p?.note??'';$('f-reporter').value=p?(p.reporter||''):(cfg.name||'');
 fix=p&&p.src==='gps'?{lat:p.lat,lng:p.lng,acc:+p.gps_acc,at:p.gps_at}:null;$('gpsout').textContent=fix?'ใช้พิกัดจาก GPS ±'+fix.acc+' ม.':'';
 photos=p?p.photoIds.map(id=>({id})):[];poly=p?polyOf(p):null;drawPhotos();showPoly();showCoord();openSheet()}
$('fab').onclick=()=>openForm(null);

function showCoord(){const v=$('f-coord').value.trim();if(!v){$('coordout').textContent='ใส่ละติจูด, ลองจิจูด หรือ UTM (E N) โซน 47 datum WGS 84';return}
 const c=parseCoord(v);$('coordout').textContent=c?'อ่านได้: '+c.lat+', '+c.lng+' · '+utmTxt(c):'อ่านพิกัดไม่ได้ ลองรูปแบบ 19.0612, 98.2954'}
$('f-coord').addEventListener('input',()=>{fix=null;$('gpsout').textContent='';showCoord()});
$('gps').onclick=async()=>{const b=$('gps');b.disabled=true;$('gpsout').textContent='กำลังจับสัญญาณ GPS… ยืนนิ่งๆ';
 try{const f=await getFix(x=>{$('gpsout').textContent='กำลังจับสัญญาณ ±'+x.acc+' ม.'},25000,10);fix=f;me=f;drawMe();
  $('f-coord').value=f.lat+', '+f.lng;showCoord();$('gpsout').textContent='ใช้พิกัดจาก GPS ±'+f.acc+' ม.'+(f.acc>30?' (ค่อนข้างคลาดเคลื่อน ลองกดใหม่ในที่โล่ง)':'')}
 catch(e){$('gpsout').textContent=gpsErr(e)}b.disabled=false};

function startPick(){if(!map)return;picking=true;document.body.classList.remove('open');$('pickbar').classList.add('on');$('mapbox').scrollIntoView({behavior:'smooth'})}
function endPick(){picking=false;$('pickbar').classList.remove('on');openSheet()}
$('pick').onclick=startPick;$('pickcancel').onclick=endPick;

/* polygon */
function showPoly(){$('polyout').textContent=poly?'มีขอบเขต '+poly.length+' มุม · ประมาณ '+rai(poly).toFixed(2)+' ไร่':'ไม่บังคับ วาดแล้วระบบคำนวณพื้นที่เป็นไร่ให้';$('clearpoly').hidden=!poly;$('draw').textContent=poly?'แก้ขอบเขต':'วาดขอบเขตบนแผนที่'}
function drawD(){if(dline)dline.remove();dline=L.layerGroup().addTo(map);
 if(dpts.length>1)L.polygon(dpts,{color:'#ffd400',weight:3,fillOpacity:.15,dashArray:'6 4',interactive:false}).addTo(dline);
 dpts.forEach(p=>L.circleMarker(p,{radius:5,color:'#000',weight:1,fillColor:'#ffd400',fillOpacity:1,interactive:false}).addTo(dline));
 $('drawtxt').textContent=dpts.length<3?'แตะแผนที่ หรือเดินไปที่มุมแล้วกด "มุมจาก GPS" ('+dpts.length+' มุม)':dpts.length+' มุม · ประมาณ '+rai(dpts).toFixed(2)+' ไร่'}
function addV(v){dpts.push(v);drawD()}
function startDraw(){if(!map)return;drawing=true;dpts=poly?poly.slice():[];document.body.classList.remove('open');$('drawbar').classList.add('on');$('mapbox').scrollIntoView({behavior:'smooth'});drawD()}
function endDraw(save){drawing=false;$('drawbar').classList.remove('on');if(dline){dline.remove();dline=null}
 if(save){poly=dpts.slice();$('f-area').value=rai(poly).toFixed(2);if(!parseCoord($('f-coord').value)){const c=cen(poly);$('f-coord').value=c[0].toFixed(6)+', '+c[1].toFixed(6);fix=null;showCoord()}}
 showPoly();openSheet()}
$('draw').onclick=startDraw;$('drawundo').onclick=()=>{dpts.pop();drawD()};$('drawcancel').onclick=()=>endDraw(false);
$('drawdone').onclick=()=>{if(dpts.length<3){$('drawtxt').textContent='ต้องมีอย่างน้อย 3 มุม';return}endDraw(true)};
$('drawgps').onclick=async()=>{const b=$('drawgps');b.disabled=true;$('drawtxt').textContent='กำลังจับสัญญาณ GPS…';
 try{const f=await getFix(x=>{$('drawtxt').textContent='GPS ±'+x.acc+' ม.'},20000,8);me=f;drawMe();addV([f.lat,f.lng])}catch(e){$('drawtxt').textContent=gpsErr(e)}b.disabled=false};
$('clearpoly').onclick=()=>{poly=null;showPoly()};

/* photos */
async function shrink(f){let src=null;try{src=await createImageBitmap(f,{imageOrientation:'from-image'})}catch(e){}
 if(!src)src=await new Promise((res,rej)=>{const i=new Image();i.onload=()=>res(i);i.onerror=rej;i.src=URL.createObjectURL(f)});
 const w=src.width,h=src.height,s=Math.min(1,1280/Math.max(w,h)),c=document.createElement('canvas');c.width=Math.round(w*s);c.height=Math.round(h*s);
 c.getContext('2d').drawImage(src,0,0,c.width,c.height);return c.toDataURL('image/jpeg',.72)}
function drawPhotos(){$('photos').innerHTML=photos.map((x,i)=>`<figure><img ${x.url?`src="${esc(x.url)}"`:`data-pid="${esc(x.id)}"`} alt="รูปที่ ${i+1}"><button type="button" data-rm="${i}" aria-label="เอารูปที่ ${i+1} ออก">×</button></figure>`).join('');
 $('photos').querySelectorAll('img[data-pid]').forEach(im=>loadPhoto(im.dataset.pid,im));$('addphoto').hidden=photos.length>=4}
$('photos').onclick=e=>{const b=e.target.closest('[data-rm]');if(!b)return;photos.splice(+b.dataset.rm,1);drawPhotos()};
$('f-photo').onchange=async e=>{const fs=[...e.target.files];e.target.value='';
 for(const f of fs){if(photos.length>=4)break;try{photos.push({url:await shrink(f)})}catch(err){$('err').textContent='เปิดรูปนี้ไม่ได้ ลองรูป JPG หรือ PNG'}}drawPhotos()};

$('form').addEventListener('submit',async e=>{e.preventDefault();$('err').textContent='';
 const type=document.querySelector('input[name=ftype]:checked')?.value;const c=parseCoord($('f-coord').value);
 if(!type){$('err').textContent='เลือกประเภทจุดก่อน';return}if(!c){$('err').textContent='พิกัดไม่ถูกต้อง หรืออยู่นอกประเทศไทย';return}
 const old=editing?pts.find(p=>p.id===editing):null,area=parseFloat($('f-area').value);
 const useGps=fix&&Math.abs(fix.lat-c.lat)<1e-6&&Math.abs(fix.lng-c.lng)<1e-6;
 const point={id:editing||newId(),type,lat:c.lat,lng:c.lng,date:$('f-date').value||today(),status:$('f-status').value,tambon:$('f-tambon').value,
  place:$('f-place').value.trim().slice(0,120),area:isFinite(area)&&area>0?+area.toFixed(2):null,reporter:$('f-reporter').value.trim().slice(0,60),note:$('f-note').value.trim().slice(0,1000),
  poly:poly?JSON.stringify(poly):'',src:useGps?'gps':(old&&old.lat===c.lat&&old.lng===c.lng?old.src||'manual':'manual'),gps_acc:useGps?fix.acc:(old&&old.lat===c.lat&&old.lng===c.lng?old.gps_acc:''),gps_at:useGps?fix.at:(old&&old.lat===c.lat&&old.lng===c.lng?old.gps_at:''),
  created:old?.created||new Date().toISOString(),
  photos:photos.map(x=>x.id?{id:x.id}:{data:x.url.split(',')[1]})};
 if(point.reporter&&!cfg.name){cfg.name=point.reporter;ls.set('chm12-cfg',cfg)}
 $('save').disabled=true;$('err').textContent=online()?'กำลังส่ง…':'';
 try{const sent=await send({action:'save',point});fitted=true;photos=[];poly=null;fix=null;$('form').reset();
  if(map)map.panTo([point.lat,point.lng]);openDetail(point.id);$('d-msg').textContent=sent?'บันทึกแล้ว':'ยังไม่มีเน็ต เก็บไว้ในเครื่องแล้ว จะส่งให้เองเมื่อมีสัญญาณ'}
 catch(err){$('err').textContent=err.message==='full'?'พื้นที่ในเครื่องเต็ม ลองลดจำนวนรูปหรือส่งรายการค้างก่อน':'บันทึกไม่ได้ ลองอีกครั้ง'}
 $('save').disabled=false});

/* filters, tabs */
$('legend').onclick=e=>{const b=e.target.closest('.chip');if(!b)return;const k=b.dataset.k;filt.types.has(k)?filt.types.delete(k):filt.types.add(k);b.setAttribute('aria-pressed',filt.types.has(k));render()};
$('fstatus').onchange=e=>{filt.status=e.target.value;render()};$('ftambon').onchange=e=>{filt.tambon=e.target.value;render()};
$('list').onclick=e=>{const b=e.target.closest('.item');if(b)openDetail(b.dataset.id)};
function tab(n){['list','sum','set'].forEach(x=>{$('t-'+x).setAttribute('aria-selected',x===n);$('v-'+x).hidden=x!==n})}
$('t-list').onclick=()=>tab('list');$('t-sum').onclick=()=>tab('sum');$('t-set').onclick=()=>tab('set');

/* settings */
$('s-url').value=cfg.url;$('s-key').value=cfg.key;$('s-name').value=cfg.name;$('s-esri').value=cfg.esri||'';
$('s-save').onclick=async()=>{const url=$('s-url').value.trim();
 if(!/^https:\/\/script\.google\.com\/(a\/[^/]+\/)?macros\/s\/[\w-]+\/exec$/.test(url)){$('s-msg').textContent='ลิงก์ต้องขึ้นต้นด้วย https://script.google.com/macros/s/ และลงท้ายด้วย /exec';return}
 cfg={url,key:$('s-key').value.trim(),name:$('s-name').value.trim(),esri:$('s-esri').value.trim()};ls.set('chm12-cfg',cfg);setBase();$('s-msg').textContent='กำลังทดสอบ…';
 try{await api('ping');$('s-msg').textContent='เชื่อมต่อได้แล้ว';load();flush()}catch(e){$('s-msg').textContent=e.message==='key'?'รหัสหน่วยไม่ถูกต้อง':'เชื่อมต่อไม่ได้ ตรวจลิงก์และเน็ต'}};
$('s-link').onclick=async()=>{if(!cfg.url||!cfg.key){$('s-msg').textContent='บันทึกการตั้งค่าก่อน';return}
 const link=location.origin+location.pathname+'#setup='+btoa(unescape(encodeURIComponent(JSON.stringify({url:cfg.url,key:cfg.key,esri:cfg.esri||''}))));
 try{await navigator.clipboard.writeText(link);$('s-msg').textContent='คัดลอกลิงก์แล้ว ส่งให้ลูกน้องทาง LINE ได้'}catch(e){$('s-msg').textContent=link}};
$('q-send').onclick=()=>flush().then(load);$('reload').onclick=()=>load();

/* export */
function dl(name,data,type){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type}));a.download=name;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},1000)}
function csv(){const h=['รหัส','ประเภท','สถานะ','วันที่พบ','ตำบล','สถานที่','ละติจูด_WGS84','ลองจิจูด_WGS84','UTM47N_E','UTM47N_N','ที่มาพิกัด','GPS_ม','พื้นที่_ไร่','ขอบเขต_ไร่','ยืนยันในพื้นที่','ห่างจุด_ม','ยืนยันเมื่อ','ยืนยันโดย','ผู้รายงาน','รายละเอียด','จำนวนรูป'];
 const q=v=>{const s=String(v??'');return/[",\n]/.test(s)?'"'+s.replace(/"/g,'""')+'"':s};
 return'\ufeff'+[h,...vis().map(p=>{const[e,n]=toUTM(p.lat,p.lng),g=polyOf(p);return[p.id,tOf(p.type).t,sOf(p.status).t,p.date,p.tambon,p.place,p.lat,p.lng,Math.round(e),Math.round(n),p.src==='gps'?'GPS':'กรอกเอง',p.gps_acc,p.area,g?rai(g).toFixed(2):'',p.verified_ok==='yes'?'ผ่าน':p.verified_ok==='no'?'ไม่ผ่าน':'',p.verified_dist,p.verified_at,p.verified_by,p.reporter,p.note,p.photoIds.length]})].map(r=>r.map(q).join(',')).join('\n')}
function props(p){return{id:p.id,type:tOf(p.type).t,status:sOf(p.status).t,date:String(p.date||''),tambon:p.tambon||'',place:p.place||'',area_rai:p.area,src:p.src||'',gps_acc:p.gps_acc===''?null:p.gps_acc??null,verified:p.verified_ok||'',verified_dist:p.verified_dist===''?null:p.verified_dist??null,verified_at:p.verified_at||'',reporter:p.reporter||'',note:p.note||'',photos:p.photoIds.length}}
function geojson(list){const f=[];list.forEach(p=>{f.push({type:'Feature',properties:{...props(p),geom:'point'},geometry:{type:'Point',coordinates:[p.lng,p.lat]}});const g=polyOf(p);if(g)f.push({type:'Feature',properties:{...props(p),geom:'polygon',area_rai_calc:+rai(g).toFixed(2)},geometry:{type:'Polygon',coordinates:[[...g,g[0]].map(([a,b])=>[b,a])]}})});return JSON.stringify({type:'FeatureCollection',features:f})}
function kml(list){const x=s=>String(s??'').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]));
 const pm=list.map(p=>{const t=tOf(p.type),g=polyOf(p),col='ff'+t.c.slice(5,7)+t.c.slice(3,5)+t.c.slice(1,3),d=sOf(p.status).t+' · '+(p.date||'')+' · ต.'+(p.tambon||'')+(p.place?' · '+p.place:'')+(p.note?' · '+p.note:'');
  return`<Placemark><name>${x(t.t)}</name><description>${x(d)}</description><Style><IconStyle><color>${col}</color></IconStyle><LineStyle><color>${col}</color><width>2</width></LineStyle><PolyStyle><color>66${col.slice(2)}</color></PolyStyle></Style><MultiGeometry><Point><coordinates>${p.lng},${p.lat},0</coordinates></Point>${g?`<Polygon><outerBoundaryIs><LinearRing><coordinates>${[...g,g[0]].map(([a,b])=>b+','+a+',0').join(' ')}</coordinates></LinearRing></outerBoundaryIs></Polygon>`:''}</MultiGeometry></Placemark>`}).join('');
 return'<?xml version="1.0" encoding="UTF-8"?><kml xmlns="http://www.opengis.net/kml/2.2"><Document><name>จุดเสี่ยง ชม.12</name>'+pm+'</Document></kml>'}
$('dlcsv').onclick=()=>dl('จุดเสี่ยง-ชม12-'+today()+'.csv',csv(),'text/csv');
$('dlgj').onclick=()=>dl('จุดเสี่ยง-ชม12-'+today()+'.geojson',geojson(vis()),'application/geo+json');
$('dlkml').onclick=()=>dl('จุดเสี่ยง-ชม12-'+today()+'.kml',kml(vis()),'application/vnd.google-earth.kml+xml');

/* start */
pts=applyQueue(base);render();netState();load().then(flush);
if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(()=>{});
}
