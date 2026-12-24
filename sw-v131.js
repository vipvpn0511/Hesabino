const V='hesabino-v131-network-first';
// v131: fresh network response is always preferred; old Hesabino caches are retired on activation.
const A=['./','index.html','premium-redesign.css','premium-visual-v2.css','premium-visual-v2.js','manifest.json','icon-192.png','icon-512.png','icon-512-maskable.png','icon.svg','offline-banking.js','./home-redesign.js','vpn-isolation.js','smart-center.js','finance-upgrades.js','telegram-ledger.js','finance-intelligence.js','hesabino-ai.js','premium-budget.js','premium-transactions.js','premium-livx-dashboard.js','premium-business-tools.js','finance-calendar.js','quick-actions.js','hesabino-storage.js','./bank-logos/melli.svg','./bank-logos/mellat.svg','./bank-logos/sepah.svg','./bank-logos/saderat.svg','./bank-logos/tejarat.svg','./bank-logos/refah.svg','./bank-logos/maskan.svg','./bank-logos/keshavarzi.svg','./bank-logos/pasargad.svg','./bank-logos/blu.svg','./bank-logos/parsian.svg','./bank-logos/saman.svg','./bank-logos/eghtesad-novin.svg','./bank-logos/sina.svg','./bank-logos/shahr.svg','./bank-logos/ayandeh.svg','./bank-logos/day.svg','./bank-logos/sarmayeh.svg','./bank-logos/karafarin.svg','./bank-logos/iran-zamin.svg','./bank-logos/ghavamin.svg','./bank-logos/gardeshgari.svg','./bank-logos/ansar.svg','./bank-logos/hekmat.svg','./bank-logos/mehr-iran.svg','./bank-logos/tosee-saderat.svg','./bank-logos/tosee-taavon.svg','./bank-logos/postbank.svg','./bank-logos/sanat-madan.svg','./bank-logos/resalat.svg','./bank-logos/khavarmianeh.svg','./bank-logos/melall.svg'];
self.addEventListener('install',event=>event.waitUntil((async()=>{const cache=await caches.open(V);await Promise.allSettled(A.map(async path=>{try{const request=new Request(path,{cache:'no-store'});const response=await fetch(request);if(response&&response.ok)await cache.put(path,response)}catch(_){}}));await self.skipWaiting()})()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{const keys=await caches.keys();await Promise.all(keys.filter(key=>key.startsWith('hesabino-')&&key!==V).map(key=>caches.delete(key)));await self.clients.claim()})()));
self.addEventListener('message',event=>{if(event.data==='skip')self.skipWaiting()});
self.addEventListener('fetch',event=>{
 const request=event.request;
 if(request.method!=='GET'||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(V);
  try{
   // Always bypass the browser HTTP cache for same-origin app files.
   // This makes every site/PWA opening check the deployed version first.
   const freshRequest=new Request(request,{cache:'no-store'});
   const response=await fetch(freshRequest);
   if(response&&response.ok)await cache.put(request,response.clone());
   return response;
  }catch(error){
   const cached=await cache.match(request,{ignoreSearch:true});
   if(cached)return cached;
   if(request.mode==='navigate'){
    const shell=await cache.match('index.html');
    if(shell)return shell;
   }
   return Response.error();
  }
 })());
});
