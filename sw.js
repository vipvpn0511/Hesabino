const V='hesabino-v47-reference-design';
const A=['./','index.html','manifest.json','icon-192.png','icon-512.png','icon-512-maskable.png','mascot.svg','icon.svg','offline-banking.js','offline-banking.js?v=42'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hesabino-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 e.respondWith(caches.open(V).then(cache=>cache.match(r,{ignoreSearch:true}).then(c=>{
  const n=fetch(r).then(x=>{if(x&&x.ok)cache.put(r,x.clone());return x}).catch(()=>c||(r.mode==='navigate'?cache.match('index.html'):Response.error()));
  return c||n;
 })));
});
