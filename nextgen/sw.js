const CACHE='hesabino-nextgen-shell-v2';
const FILES=['./','./index.html','./styles.css','./app.js','./brand.svg','./manifest.webmanifest'];
self.addEventListener('install',event=>{event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',event=>{event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key.startsWith('hesabino-nextgen-')&&key!==CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',event=>{
 const request=event.request;if(request.method!=='GET')return;
 const url=new URL(request.url);if(url.origin!==self.location.origin)return;
 event.respondWith(fetch(request).then(response=>{
  if(response&&response.ok)return caches.open(CACHE).then(cache=>cache.put(request,response.clone()).then(()=>response));
  return response;
 }).catch(()=>caches.match(request).then(cached=>{
  if(cached)return cached;
  if(request.mode==='navigate')return caches.match('./index.html');
  return new Response('Offline resource unavailable',{status:503,statusText:'Offline'});
 })));
});
