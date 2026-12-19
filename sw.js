const C='lancamento-2.7';
const F=['./','./index.html','./manifest.webmanifest','./icon-eh2-192.png','./icon-eh2-512.png','./icon-eh2-maskable.png','./jspdf.umd.min.js'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(C).then(c=>c.addAll(F.map(u=>new Request(u,{cache:'reload'})))));self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(k=>Promise.all(k.filter(x=>x!==C).map(x=>caches.delete(x)))).then(()=>self.clients.claim()));});
// Página: tenta a internet primeiro (pega a versão nova); sem internet usa a cópia salva.
// Demais arquivos: cópia salva primeiro.
self.addEventListener('fetch',e=>{
  const r=e.request;
  if(r.method!=='GET')return;
  if(r.mode==='navigate'){
    e.respondWith(fetch(r,{cache:'no-store'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put('./index.html',cp));return res;})
      .catch(()=>caches.match('./index.html').then(x=>x||caches.match('./'))));
    return;
  }
  // Manifesto e ícones: internet primeiro (para a reinstalação pegar o ícone novo); sem internet usa a cópia salva.
  if(/manifest\.webmanifest|icon-[^/]*\.png/.test(new URL(r.url).pathname)){
    e.respondWith(fetch(r,{cache:'no-store'}).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res;}).catch(()=>caches.match(r)));
    return;
  }
  e.respondWith(caches.match(r).then(x=>x||fetch(r).then(res=>{const cp=res.clone();caches.open(C).then(c=>c.put(r,cp));return res;})));
});
