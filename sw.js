const V='hesabino-v126-auto-update';
const A=['./','index.html','premium-redesign.css','manifest.json','icon-192.png','icon-512.png','icon-512-maskable.png','icon.svg','offline-banking.js','./home-redesign.js','vpn-isolation.js','smart-center.js','finance-upgrades.js','telegram-ledger.js','finance-intelligence.js','hesabino-ai.js','premium-budget.js','premium-transactions.js','premium-livx-dashboard.js','premium-business-tools.js','finance-calendar.js','quick-actions.js','hesabino-storage.js','./bank-logos/melli.svg','./bank-logos/mellat.svg','./bank-logos/sepah.svg','./bank-logos/saderat.svg','./bank-logos/tejarat.svg','./bank-logos/refah.svg','./bank-logos/maskan.svg','./bank-logos/keshavarzi.svg','./bank-logos/pasargad.svg','./bank-logos/blu.svg','./bank-logos/parsian.svg','./bank-logos/saman.svg','./bank-logos/eghtesad-novin.svg','./bank-logos/sina.svg','./bank-logos/shahr.svg','./bank-logos/ayandeh.svg','./bank-logos/day.svg','./bank-logos/sarmayeh.svg','./bank-logos/karafarin.svg','./bank-logos/iran-zamin.svg','./bank-logos/ghavamin.svg','./bank-logos/gardeshgari.svg','./bank-logos/ansar.svg','./bank-logos/hekmat.svg','./bank-logos/mehr-iran.svg','./bank-logos/tosee-saderat.svg','./bank-logos/tosee-taavon.svg','./bank-logos/postbank.svg','./bank-logos/sanat-madan.svg','./bank-logos/resalat.svg','./bank-logos/khavarmianeh.svg','./bank-logos/melall.svg'];
self.addEventListener('install',e=>e.waitUntil(caches.open(V).then(c=>c.addAll(A))));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('hesabino-')&&x!==V).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
self.addEventListener('message',e=>{if(e.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',e=>{
 const r=e.request;
 if(r.method!=='GET'||new URL(r.url).origin!==location.origin)return;
 const critical=r.mode==='navigate'||['script','style','worker'].includes(r.destination);
 e.respondWith(caches.open(V).then(async cache=>{
  const cached=await cache.match(r,{ignoreSearch:true});
  if(critical){
   try{
    const fresh=await fetch(r);
    if(fresh&&fresh.ok)await cache.put(r,fresh.clone());
    return fresh;
   }catch(_){
    return cached||(r.mode==='navigate'?cache.match('index.html'):Response.error());
   }
  }
  if(cached){
   fetch(r).then(x=>{if(x&&x.ok)cache.put(r,x.clone())}).catch(()=>{});
   return cached;
  }
  try{
   const fresh=await fetch(r);
   if(fresh&&fresh.ok)await cache.put(r,fresh.clone());
   return fresh;
  }catch(_){return r.mode==='navigate'?cache.match('index.html'):Response.error()}
 }));
});
