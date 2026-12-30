const CACHE='pharma-lead-v3';
const FILES=['./','index.html','style.css','app.js','data.js','manifest.webmanifest','icons/logo.png','icons/icon-192.png','icons/icon-512.png','icons/favicon-32x32.png'];
self.addEventListener('install',e=>e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener('activate',e=>e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x.startsWith('pharma-lead-')&&x!==CACHE).map(x=>caches.delete(x)))).then(()=>self.clients.claim())));
// network first, cache as offline fallback
self.addEventListener('fetch',e=>{
  if(e.request.method!=='GET'||new URL(e.request.url).origin!==location.origin)return;
  e.respondWith(fetch(e.request).then(r=>{if(r.ok){const c=r.clone();caches.open(CACHE).then(x=>x.put(e.request,c));}return r;})
    .catch(()=>caches.match(e.request,{ignoreSearch:true}).then(r=>r||caches.match('index.html'))));
});
