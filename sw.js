// Uso sin internet de la versión web (el APK no lo usa: ya trae todo dentro).
// - La app (página y scripts): primero internet, para tener siempre lo último publicado. Si no responde en 3 s, lo guardado.
// - Imágenes y fuente: primero lo guardado, y se refrescan por detrás.
// - El detector (librería y modelo) lo guarda detector.js en su propia caché; Google Sheets nunca pasa por aquí.
// Sube el número si cambias la lista o las reglas de este archivo.
const CACHE = 'planes-amigos-1';
const BASE = ['./', 'manifest.json'];
const EXTRA = ["archivo.woff2", "icon-192.png", "icon-512.png", "calma-1.jpg", "calma-2.jpg", "calma-3.jpg", "intenso-1.jpg", "intenso-2.jpg", "intenso-3.jpg", "pierna-1.jpg", "pierna-2.jpg"].map(f=>'assets/'+f);

self.addEventListener('install', e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(BASE.concat(EXTRA).map(u=>new Request(u, {cache: 'reload'})))));
});
self.addEventListener('activate', e=>{
  e.waitUntil((async ()=>{
    for(const k of await caches.keys()) if(k.startsWith('planes-amigos-') && k!==CACHE) await caches.delete(k);
    await self.clients.claim();
  })());
});
self.addEventListener('fetch', e=>{
  const r = e.request, u = new URL(r.url);
  if(r.method!=='GET' || u.origin!==location.origin || r.headers.has('range')) return;
  e.respondWith(u.pathname.includes('/assets/') ? guardadoPrimero(e) : internetPrimero(e));
});
async function pedir(r, opciones){
  const x = await fetch(r, opciones);
  if(x.ok && x.type==='basic' && !x.redirected) await (await caches.open(CACHE)).put(clave(r), x.clone());
  return x;
}
const clave = r => r.mode==='navigate' ? new URL('./', self.registration.scope).href : r.url.split('?')[0];
async function internetPrimero(e){
  const red = pedir(e.request, {cache: 'no-cache'});
  e.waitUntil(red.catch(()=>{}));
  const copia = await caches.match(clave(e.request));
  if(!copia) return red;
  return Promise.race([red.catch(()=>copia), new Promise(ok=>setTimeout(()=>ok(copia), 3000))]);
}
async function guardadoPrimero(e){
  const copia = await caches.match(clave(e.request)), red = pedir(e.request);
  e.waitUntil(red.catch(()=>{}));
  return copia || red;
}
