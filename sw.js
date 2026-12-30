/* Service Worker: hält die App auf dem Gerät, damit sie auch ohne Netz startet.
   Seite: erst Netz (für Updates), bei fehlendem Netz aus dem Speicher.
   Bibliotheken, Schriften, Symbole: aus dem Speicher, im Hintergrund aktualisiert.
   Kartenkacheln werden nicht gespeichert (Karte braucht Internet). */
const VERSION = 'gm-wartung-91';
const GRUNDDATEIEN = ['./', './index.html', './stil.css', './logo.js', './grundlagen.js', './daten-checklisten.js', './grundlagen-2.js', './daten-speicher.js', './oberflaeche.js', './buero-start-planung.js', './buero-kunden-auftraege.js', './administration.js', './it-einrichtung.js', './wartungsbericht.js', './techniker-app.js', './dialoge.js', './import-foxtag.js', './daten-demo.js', './import-foxtag-2.js', './ereignisse-start.js', './manifest.webmanifest', './apple-touch-icon.png', './icon-192.png', './icon-512.png', './favicon-32.png', './briefbogen.jpg'];
const FREMDE_QUELLEN = ['https://cdnjs.cloudflare.com/', 'https://fonts.googleapis.com/', 'https://fonts.gstatic.com/'];

self.addEventListener('install', e => {
  e.waitUntil(caches.open(VERSION).then(c => c.addAll(GRUNDDATEIEN.map(u => new Request(u, {cache: 'reload'}))) /* am Browser-Zwischenspeicher vorbei, sonst landet eine alte Seite in der neuen Version */).then(() => self.skipWaiting()));
});

self.addEventListener('activate', e => {
  e.waitUntil(caches.keys()
    .then(keys => Promise.all(keys.filter(k => k.startsWith('gm-wartung-') && k !== VERSION).map(k => caches.delete(k))))
    .then(() => self.clients.claim()));
});

async function erstNetz(req){
  const cache = await caches.open(VERSION);
  try{
    const antwort = await Promise.race([fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}) /* immer beim Server nachfragen, GitHub erlaubt sonst 10 Minuten alte Seiten */, new Promise((_, rej) => setTimeout(() => rej(new Error('zu langsam')), 4000))]);
    if(antwort.ok) cache.put('./index.html', antwort.clone());
    return antwort;
  }catch(err){
    return (await cache.match('./index.html')) || (await cache.match('./')) || Response.error();
  }
}

/* Eigene Programmteile: wie die Seite zuerst aus dem Netz, damit Seite und Teile zusammenpassen */
async function netzZuerstDatei(req){
  const cache = await caches.open(VERSION);
  try{
    const antwort = await Promise.race([fetch(req.url, {cache: 'no-cache', credentials: 'same-origin'}), new Promise((_, rej) => setTimeout(() => rej(new Error('zu langsam')), 4000))]);
    if(antwort.ok) cache.put(req, antwort.clone());
    return antwort;
  }catch(err){
    return (await cache.match(req)) || Response.error();
  }
}

async function erstSpeicher(req){
  const cache = await caches.open(VERSION);
  const gespeichert = await cache.match(req);
  const neu = fetch(req).then(antwort => { if(antwort.ok || antwort.type === 'opaque') cache.put(req, antwort.clone()); return antwort; }).catch(() => null);
  return gespeichert || (await neu) || Response.error();
}

self.addEventListener('fetch', e => {
  const req = e.request;
  if(req.method !== 'GET') return;
  const url = new URL(req.url);
  if(req.mode === 'navigate' && url.origin === location.origin) { e.respondWith(erstNetz(req)); return; }
  if(url.origin === location.origin && /\.(js|css)$/.test(url.pathname)) { e.respondWith(netzZuerstDatei(req)); return; }
  if(url.origin === location.origin && !url.pathname.endsWith('daten.bin')) { e.respondWith(erstSpeicher(req)); return; }
  if(FREMDE_QUELLEN.some(q => req.url.startsWith(q))) { e.respondWith(erstSpeicher(req)); return; }
});
