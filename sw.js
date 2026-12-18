const C='chm12-v3';
const SHELL=['./','index.html','app.js?v=3','manifest.json','icon-192.png'];
const STATIC=['sat.jpg','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css','https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll([...SHELL,...STATIC].map(u=>new Request(u,{cache:'reload'})))).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==C).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
/* app files: always try the network first so everyone gets the newest version; fall back to the saved copy when there is no signal.
   satellite picture and map library: use the saved copy first. Map tiles and Google requests are not touched. */
self.addEventListener('fetch',e=>{
 const r=e.request;if(r.method!=='GET')return;
 const u=new URL(r.url),mine=u.origin===self.location.origin;
 const cdn=u.hostname==='cdnjs.cloudflare.com';
 if(!mine&&!cdn)return;
 const big=cdn||u.pathname.endsWith('sat.jpg')||u.pathname.endsWith('.png');
 e.respondWith(caches.open(C).then(async c=>{
  if(big){const hit=await c.match(r);if(hit)return hit;const res=await fetch(r);if(res.ok)c.put(r,res.clone());return res}
  try{const res=await fetch(r,{cache:'no-cache'});if(res.ok)c.put(r,res.clone());return res}
  catch(err){const hit=await c.match(r)||await c.match(r,{ignoreSearch:true});if(hit)return hit;throw err}
 }));
});
