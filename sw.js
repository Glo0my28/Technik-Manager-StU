// Technik-Kalender Service Worker: Offline-Start + Benachrichtigungen
const CACHE='tk-shell-v1';
const SHELL=['./','index.html','manifest.webmanifest','icons/apple-touch-icon.png','icons/favicon-32.png'];

self.addEventListener('install',e=>{
  e.waitUntil(caches.open(CACHE).then(c=>Promise.allSettled(SHELL.map(u=>c.add(u)))).then(()=>self.skipWaiting()));
});
self.addEventListener('activate',e=>{
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!=CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});

// Netz zuerst (immer aktuelle Version), bei Offline aus dem Cache
self.addEventListener('fetch',e=>{
  const r=e.request,u=new URL(r.url);
  if(r.method!=='GET'||r.headers.has('range'))return;
  const ok=u.origin===location.origin||u.hostname==='www.gstatic.com'||u.hostname==='fonts.gstatic.com'||u.hostname==='fonts.googleapis.com'||u.hostname==='cdnjs.cloudflare.com';
  if(!ok)return;
  e.respondWith(fetch(r).then(res=>{
    if(res&&(res.ok||res.type==='opaque')){const cp=res.clone();caches.open(CACHE).then(c=>c.put(r,cp)).catch(()=>{})}
    return res;
  }).catch(()=>caches.match(r).then(m=>m||(r.mode==='navigate'?caches.match('index.html').then(x=>x||caches.match('./')):Response.error()))));
});

// Web-Push (optional): zeigt die Nachricht auch bei geschlossener App
self.addEventListener('push',e=>{
  let d={};try{d=e.data?e.data.json():{}}catch(_){try{d={body:e.data.text()}}catch(__){}}
  const n=d.notification||{},x=d.data||{};
  const t=n.title||x.title||'Technik-Kalender';
  e.waitUntil(self.registration.showNotification(t,{body:n.body||x.body||'',icon:'icons/apple-touch-icon.png',tag:x.tag||undefined,data:{url:x.url||'./'}}));
});

self.addEventListener('notificationclick',e=>{
  e.notification.close();
  const url=(e.notification.data&&e.notification.data.url)||'./';
  e.waitUntil(self.clients.matchAll({type:'window',includeUncontrolled:true}).then(cs=>{
    for(const c of cs){if('focus' in c)return c.focus()}
    return self.clients.openWindow(url);
  }));
});
