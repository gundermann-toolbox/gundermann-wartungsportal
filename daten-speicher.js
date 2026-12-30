/* ---------- Beispieldaten ---------- */
function seed(){
  const F = (typ, label, einheit, max) => ({id:uid(), typ, label, einheit:einheit||'', max:max ?? null});
  const checklisten = JSON.parse(JSON.stringify(FOXTAG_CL));
  const T = (gruppe, code, cl, extra) => ({id:'t'+gruppe+code, gruppe, code, intervall:CODES[code][1], checklisteId:cl, ...extra});
  const typen = [
    T(1,'H','cl-zla'), T(1,'J','cl-zla'), T(1,'Z','cl-zla'),
    T(2,'V','cl-dla'), T(2,'H','cl-dla'), T(2,'J','cl-dla'),
    T(3,'H','cl-klima'), T(3,'J','cl-klima'),
    T(4,'J','cl-bsk'),
    T(5,'J','cl-rm', {ersatzJahre:8}),
    T(7,'H','cl-sonst'), T(7,'J','cl-sonst')
  ];
  typen.push({id:'t-ss', gruppe:6, name:'Schaltschrank', code:'', intervall:12, checklisteId:'cl-ss'},
    {id:'t-msr', gruppe:1, name:'MSR', code:'', intervall:12, checklisteId:'cl-msr'},
    {id:'t-lmm', gruppe:1, name:'Luftmengenmessung', code:'', intervall:12, checklisteId:'cl-lmm'});
  const users = TEAM.map(u => ({...u}));
  const kunden = [
    {id:'k1', nr:'MUSTER1', name:'Musterschuh GmbH', adresse:'Beispielstraße 5', ort:'76846 Hauenstein'},
    {id:'k2', nr:'SONNEN1', name:'Seniorenhaus Sonnenhang', adresse:'Am Hang 12', ort:'76855 Annweiler'},
    {id:'k3', nr:'AUTOBSP1', name:'Autohaus Beispiel KG', adresse:'Gewerbering 3', ort:'66953 Pirmasens'},
    {id:'k4', nr:'WEINGUT1', name:'Weingut Rebenhang (Beispiel)', adresse:'Weinstraße 20', ort:'76829 Landau'},
    {id:'k5', nr:'SCHULE1', name:'Grundschule Am Park (Beispiel)', adresse:'Parkstraße 1', ort:'67655 Kaiserslautern'},
    {id:'k6', nr:'WEG1', name:'WEG Musterweg 4 (Beispiel)', adresse:'Musterweg 4', ort:'76887 Bad Bergzabern'}
  ];
  const objekte = [
    {id:'o1', kundeId:'k1', nr:'W26-0501', name:'Musterschuh, Produktionshalle', adresse:'Beispielstraße 5', ort:'76846 Hauenstein'},
    {id:'o2', kundeId:'k1', nr:'W26-0502', name:'Musterschuh, Verwaltung', adresse:'Beispielstraße 7', ort:'76846 Hauenstein'},
    {id:'o3', kundeId:'k2', nr:'W26-0503', name:'Sonnenhang, Küche', adresse:'Am Hang 12', ort:'76855 Annweiler'},
    {id:'o4', kundeId:'k2', nr:'W26-0504', name:'Sonnenhang, Wohnbereiche', adresse:'Am Hang 12', ort:'76855 Annweiler'},
    {id:'o5', kundeId:'k3', nr:'W26-0505', name:'Autohaus Beispiel, Werkstatt', adresse:'Gewerbering 3', ort:'66953 Pirmasens'},
    {id:'o6', kundeId:'k4', nr:'W26-0506', name:'Weingut Rebenhang, Kelterhaus', adresse:'Weinstraße 20', ort:'76829 Landau'},
    {id:'o7', kundeId:'k5', nr:'W26-0507', name:'Grundschule Am Park', adresse:'Parkstraße 1', ort:'67655 Kaiserslautern'},
    {id:'o8', kundeId:'k6', nr:'W26-0508', name:'WEG Musterweg 4, Tiefgarage', adresse:'Musterweg 4', ort:'76887 Bad Bergzabern'}
  ];
  const anlagen = objekte.map((o,i) => ({id:'a'+(i+1), objektId:o.id, name:'Wartung', hinweis: i===0 ? 'Schlüssel beim Pförtner, Anlage auf dem Dach' : ''}));
  let kn = 1;
  const K = (anlageId, gruppe, nr, code, standort, ago, extra) => ({id:'c'+(kn++), anlageId, gruppe, nr, typId:'t'+gruppe+code, standort, sn:'', baujahr:'', letzte: ago==null ? null : daysAgo(ago), ...extra});
  const komponenten = [
    K('a1',1,1,'H','Wolf | KG 63 | ZU/AB | 12.000 m³/h | Dach',200),
    K('a1',4,1,'J','Schako | BKA-EN | Heizraum',380,{sn:'BSK-1'}), K('a1',4,2,'J','Schako | BKA-EN | Heizraum',380,{sn:'BSK-2'}), K('a1',4,3,'J','Schako | BKA-EN | Halle Nord',380,{sn:'BSK-3'}),
    K('a1',5,1,'J','Zuluft RLT Dach',380,{baujahr:'2016'}),
    K('a2',1,1,'J','Helios | KWL EC 1400 | ZU/AB | 1.400 m³/h | Keller',120),
    K('a2',2,1,'H','Helios | KWL 360 | Büro OG',100), K('a2',2,2,'H','Helios | KWL 360 | Besprechung',100),
    K('a2',3,1,'J','Split-Gerät | Serverraum',150),
    K('a3',1,1,'H','Wolf | KG 40 | ZU/AB | 6.000 m³/h | Technikraum',170),
    K('a3',4,1,'J','Trox | FKA-EU | Küche',330,{sn:'BSK-1'}), K('a3',4,2,'J','Trox | FKA-EU | Spülküche',330,{sn:'BSK-2'}),
    K('a3',5,1,'J','Zuluftrauchmelder',null),
    K('a4',1,1,'H','Wolf | KG 63 | ZU/AB | 8.000 m³/h | Dach',50),
    K('a4',2,1,'H','Helios | DV | Dach',50),
    K('a4',4,1,'J','Schako | BKA-EN | Flur EG',50,{sn:'BSK-1'}),
    K('a4',5,1,'J','Oppermann KRM 2 | Zuluft RLT Dach',50,{baujahr:'2017'}),
    K('a5',1,1,'J','GEA | Campos | ZA | 5.000 m³/h | Werkstatt',355),
    K('a5',3,1,'J','Split-Gerät | Ausstellung',355),
    K('a5',6,1,'J','Abgasabsaugung Werkstatt',355),
    K('a6',3,1,'J','Kaltwassersatz | Kelterhaus',372),
    K('a6',2,1,'H','Helios | KWL 500 | Probierstube',178),
    K('a7',2,1,'H','Lunos | e² | Klassenzimmer 1-4',90),
    K('a7',4,1,'J','Schako | BKA-EN | Treppenhaus',90,{sn:'BSK-1'}),
    K('a8',1,1,'J','Systemair | Tiefgaragenlüftung',345),
    K('a8',4,1,'J','Trox | FKA-EU | Garage Zufahrt',345,{sn:'BSK-1'})
  ];
  return {v:3, checklisten, typen, users, currentUser:'u-ms', mode:'web', kunden, objekte, anlagen, komponenten, auftraege:[], stoerungen:[], berichte:[], mails:[],
    settings:{bueroMail:'buero@firma.de'}, nextAuftrag:2601, nextStoerung:1701};
}

let S;
const UI = {view:'start', anlage:null, auftrag:null, af:'offen', sf:'offen', at:'ideen', cl:'cl-zla', q:'', addK:false, err:'', mapF:'alle', mapSel:null,
  app:{screen:'liste', tab:'heute', komp:null}};
/* Speicher: IndexedDB (fasst auch alle Foxtag-Daten), localStorage nur als Rückfall */
const IDB = {
  db: null,
  open(){ return this.db || (this.db = new Promise((res, rej) => {
    const r = indexedDB.open('gm-wartung', 2);
    r.onupgradeneeded = () => { ['kv','files'].forEach(n => { if(!r.result.objectStoreNames.contains(n)) r.result.createObjectStore(n); }); };
    r.onsuccess = () => { const db = r.result; db.onversionchange = () => { db.close(); IDB.db = null; }; res(db); };
    r.onerror = () => rej(r.error);
  })); },
  async get(k, store='kv'){ const db = await this.open(); return new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).get(k); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  async set(k, v, store='kv'){ const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction(store,'readwrite'); t.objectStore(store).put(v, k); t.oncomplete = () => res(true); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }); },
  async keys(store='files'){ const db = await this.open(); return new Promise((res, rej) => { const q = db.transaction(store).objectStore(store).getAllKeys(); q.onsuccess = () => res(q.result); q.onerror = () => rej(q.error); }); },
  async del(k, store='kv'){ const db = await this.open(); return new Promise((res, rej) => { const t = db.transaction(store,'readwrite'); t.objectStore(store).delete(k); t.oncomplete = () => res(true); t.onerror = () => rej(t.error); }); }
};
async function load(){
  // Hängt der Speicher (z. B. weil eine ältere Version in einem anderen Tab offen ist), Hinweis zeigen und weiter warten
  const p = IDB.get(KEY).then(v => ({v}), e => ({e}));
  let res = await Promise.race([p, new Promise(r => setTimeout(() => r(null), 3000))]);
  if(!res){
    app.innerHTML = `<section class="panel" style="max-width:640px"><h2>Das Wartungsportal ist noch in einem anderen Tab geöffnet</h2>
      <p style="margin:0">Eine ältere Version der Seite blockiert gerade den Speicher in diesem Browser. Bitte alle anderen Tabs oder Fenster mit dem Wartungsportal schließen. Danach geht es hier automatisch weiter.</p>
      <div><button class="btn pri" onclick="location.reload()">Seite neu laden</button></div></section>`;
    res = await p;
  }
  try{ if(res.v){ const r = JSON.parse(res.v); if(r && r.kunden) S = r; } }catch(e){}
  if(!S){ try{ const r = JSON.parse(localStorage.getItem(KEY)); if(r && r.kunden) S = r; }catch(e){} }
  if(!S) S = seed();
  const v = S.v;
  migrate();
  if(v !== S.v) save();
}
function migrate(){
  if(!S.users){
    S.users = [{id:'u0', name:'Service-Leitung', email:'service@firma.de', rolle:'admin', web:true, app:true}, {id:'u8', name:'Büro', email:'buero@firma.de', rolle:'buero', web:true, app:false}]
      .concat((S.techniker||[]).map(t => ({id:t.id, name:t.name, email:'', rolle:'techniker', web:false, app:true})));
    S.currentUser = 'u0'; delete S.techniker; delete S.currentTech;
  }
  S.mode = S.mode || 'web';
  S.berichte = S.berichte || []; S.mails = S.mails || []; S.settings = S.settings || {bueroMail:'buero@firma.de'};
  if(!S.v || S.v < 3){
    // Beispielaufträge, Beispielstörungen und Beispieltechniker aus älteren Versionen entfernen
    const demoNames = ['Service-Leitung','M. Becker','J. Wagner','T. Schmitt','S. Keller','D. Hoffmann','L. Braun','A. Zimmer'];
    const demoIds = S.users.filter(u => demoNames.includes(u.name)).map(u => u.id);
    const demoNr = ['A-2590','A-2595','A-2597','A-2598','A-2599','A-2600'];
    const weg = S.auftraege.filter(a => demoNr.includes(a.nr)).map(a => a.id);
    S.auftraege = S.auftraege.filter(a => !weg.includes(a.id));
    S.auftraege.forEach(a => a.techIds = a.techIds.filter(id => !demoIds.includes(id)));
    S.stoerungen = S.stoerungen.filter(x => !demoNr.concat(['A-2541','A-2502']).includes(x.auftragNr));
    const bWeg = S.berichte.filter(b => weg.includes(b.auftragId)).map(b => b.id);
    S.berichte = S.berichte.filter(b => !bWeg.includes(b.id));
    S.mails = S.mails.filter(m => !bWeg.includes(m.berichtId));
    S.users = S.users.filter(u => !demoIds.includes(u.id));
    TEAM.forEach(t => { if(!S.users.some(u => u.id===t.id || u.name===t.name)) S.users.push({...t}); });
    S.currentUser = 'u-ms';
    S.v = 3;
  }
  // Die alten erfundenen Beispielkunden durch die Vorführdaten ersetzen (eigene Importe bleiben unberührt)
  if((S.v||0) < 4){
    if(!S.objekte.length || S.objekte.every(o => /^o\d$/.test(o.id))) importBundle(DEMO, true);
    S.v = 4;
  }
  // Wer die Foxtag-Daten schon von Hand importiert hat, muss sich nicht noch einmal anmelden
  if(!S.daten && S.objekte.length > 20) S.daten = 'import';
  if((S.v||0) < 5){
    S.auftraege.forEach(A => { if(Object.keys(A.pr||{}).length || !isOpen(A) || A.status==='laeuft'){ A.felder = A.felder || {}; Object.keys(A.pr||{}).forEach(id => { const c = by(S.komponenten, id); if(c && !A.felder[id]) A.felder[id] = JSON.parse(JSON.stringify(clOf(c).felder)); }); } });
    FOXTAG_CL.forEach(n => { const neu = JSON.parse(JSON.stringify(n)); const i = S.checklisten.findIndex(c => c.id===n.id); if(i >= 0) S.checklisten[i] = neu; else S.checklisten.push(neu); });
    S.typen.forEach(t => { const passend = FOXTAG_CL.find(c => !c.auftrag && c.name.toLowerCase()===tname(t).toLowerCase()); if(passend && (t.checklisteId==='cl-sonst' || !by(S.checklisten, t.checklisteId))) t.checklisteId = passend.id; });
    S.v = 5;
  }
  if((S.v||0) < 6){
    const rmCl = by(S.checklisten, 'cl-rm');
    if(rmCl && !rmCl.felder.some(f => f.id==='cl-rm-vg')) rmCl.felder.splice(1, 0, {id:'cl-rm-vg', typ:'wert', label:'Verschmutzungsgrad', einheit:'%', max:70, ab:true});
    S.v = 6;
  }
  if((S.v||0) < 7){ // Gruppe 7 Sonstige: die allgemeinen Sonstiges-Typen gehören jetzt dorthin
    S.typen.filter(t => t.gruppe===6 && t.checklisteId==='cl-sonst').forEach(t => { t.gruppe = 7; t.name = t.name || 'Sonstiges'; });
    S.v = 7;
  }
  if((S.v||0) < 8){ if(S.gruppen) delete S.gruppen[6]; S.v = 8; } // Gruppe 6 heißt fest Schaltschrank
  if((S.v||0) < 9){ spAlleEinordnen(); S.v = 9; } // Standort-Texte vorhandener Daten aufteilen
  if((S.v||0) < 10){ // Alte Foxtag-Namen haben die festen Gruppennamen überschrieben, z. B. Gruppe 5 „Sonstige“ statt Rauchmelder
    const alt = {1:'Zentrale Lüftunngsanlage', 4:'Brandschutzklappe', 5:'Sonstige'};
    if(S.gruppen) Object.entries(alt).forEach(([g,n]) => { if(S.gruppen[g]===n) delete S.gruppen[g]; });
    S.v = 10;
  }
  if((S.v||0) < 11){ S.auftraege.forEach(A => { if(A.status==='abgerechnet') A.status = 'erledigt'; }); S.v = 11; } // Den Status „abgerechnet“ gibt es nicht mehr
  if((S.v||0) < 12){ // Doppelte Nummern: die spätere bekommt die nächste freie Nummer (Regel aus der Datenbereinigung)
    const um = [];
    const proAnl = {}; S.komponenten.filter(c => !c.entfernt).forEach(c => (proAnl[c.anlageId] = proAnl[c.anlageId] || []).push(c));
    Object.values(proAnl).forEach(l => { const gesehen = new Set(), doppelt = [];
      l.forEach(c => { const key = `${c.gruppe}.${c.nr}.${c.sub||0}`; if(gesehen.has(key)) doppelt.push(c); else gesehen.add(key); });
      // Nur die späteren Doppelten wandern ans Ende der Gruppe; alle anderen Nummern bleiben, wie sie sind
      doppelt.forEach(c => { const alt = `${c.gruppe}.${c.nr}${c.sub ? '.'+c.sub : ''}`;
        if(c.sub) c.sub = Math.max(0, ...l.filter(x => x!==c && x.gruppe===c.gruppe && x.nr===c.nr).map(x => x.sub||0)) + 1;
        else c.nr = Math.max(0, ...l.filter(x => x!==c && x.gruppe===c.gruppe).map(x => x.nr)) + 1;
        um.push(alt + ' → ' + kNr(c)); }); });
    if(um.length) S.umnummeriert = (S.umnummeriert||[]).concat(um);
    S.v = 12;
  }
  if((S.v||0) < 13){ // Komponenten ohne gültige Gruppe: der Typ gibt die Gruppe vor, Nummer = nächste freie in dieser Gruppe
    const um = [];
    S.komponenten.filter(c => !c.entfernt && !(c.gruppe >= 1)).forEach(c => {
      const t = by(S.typen, c.typId) || {}, n = String(t.name||'').toLowerCase();
      const g = t.gruppe >= 1 ? t.gruppe : /dezentral/.test(n) ? 2 : /zentral/.test(n) ? 1 : /brandschutz/.test(n) ? 4 : /rauchmelder/.test(n) ? 5 : 0;
      if(!g) return;
      const alt = `${c.gruppe}.${c.nr}${c.sub ? '.'+c.sub : ''}`;
      c.gruppe = g; c.sub = 0;
      c.nr = Math.max(0, ...S.komponenten.filter(x => x!==c && !x.entfernt && x.anlageId===c.anlageId && x.gruppe===g).map(x => x.nr)) + 1;
      um.push(alt + ' → ' + `${c.gruppe}.${c.nr}`);
    });
    if(um.length) S.umnummeriert = (S.umnummeriert||[]).concat(um);
    S.v = 13;
  }
  // Recht „Aufträge vor Ort anlegen“: standardmäßig für alle mit App-Zugang
  S.users.forEach(u => { if(u.eigen===undefined) u.eigen = !!u.app; });
  S.auftraege.filter(A => A.status==='erledigt' && !S.berichte.some(b => b.auftragId===A.id)).forEach(A => berichtAblegen(A, false));
}
let saveT;
function save(){ clearTimeout(saveT); saveT = setTimeout(async () => { const ok = await saveNow(); UI.spZ = ok ? 'ok' : 'fehler'; UI.spZeit = Date.now(); speicherZeigen(); if(!ok && !UI.speicherWarnung){ UI.speicherWarnung = true; toast('Achtung: Speichern im Browser ist fehlgeschlagen. Bitte unter „Standort prüfen“ den Stand als Datei sichern.'); } }, 300); return true; }
async function saveNow(){
  clearTimeout(saveT);
  const data = JSON.stringify(S);
  try{ await IDB.set(KEY, data); try{ localStorage.removeItem(KEY); }catch(e){} return true; }
  catch(e){ try{ localStorage.setItem(KEY, data); return true; }catch(x){ return false; } }
}
addEventListener('pagehide', () => { if(S) saveNow(); });

/* Hochgeladene Dokumente, die zu keiner Anlage mehr gehören, aus dem Browserspeicher löschen */
async function dateienAufraeumen(){ try{ const da = new Set(S.anlagen.flatMap(a => (a.dateien||[]).map(d => d.id))); for(const k of await IDB.keys('files')) if(!da.has(k)) await IDB.del(k, 'files'); }catch(e){} }
/* ---------- Abfragen ---------- */
function by(arr,id){ return arr.find(x => x.id===id); }
const ctx = aid => { const a = by(S.anlagen,aid); const o = a && by(S.objekte,a.objektId); const k = o && by(S.kunden,o.kundeId); return {a,o,k}; };
let kIdx = null, stillSet = null;
const istStill = aid => { if(!stillSet) stillSet = new Set(S.anlagen.filter(a => a.stillgelegt).map(a => a.id)); return stillSet.has(aid); };
const objAktiv = o => { const l = S.anlagen.filter(a => a.objektId===o.id); return !l.length || l.some(a => !a.stillgelegt); };
const kompsOf = aid => {
  if(!kIdx){ kIdx = {}; S.komponenten.forEach(c => !c.entfernt && (kIdx[c.anlageId] = kIdx[c.anlageId] || []).push(c)); Object.values(kIdx).forEach(l => l.sort((x,y) => x.gruppe-y.gruppe || x.nr-y.nr || (x.sub||0)-(y.sub||0))); }
  return kIdx[aid] || [];
};
const typOf = c => by(S.typen, c.typId);
const tname = t => t.name || (S.gruppen && S.gruppen[t.gruppe]) || GRUPPEN[t.gruppe] || 'Komponente';
const typLabel = t => tname(t) + (t.code ? ` [${t.code}]` : '');
const tcode = t => t.code ? ` <span class="code">[${t.code}]</span>` : '';
const gnameRoh = n => (S.gruppen && S.gruppen[n]) || GRUPPEN[n] || 'Gruppe '+n;
const gname = n => h(gnameRoh(n));
/* Alle Gruppen: Standard, eigene und benutzte; gelöschte nur, solange nichts daran hängt */
function alleGruppen(){
  const weg = S.gruppenWeg || [], nummern = new Set([...Object.keys(GRUPPEN), ...Object.keys(S.gruppen||{})].map(Number).filter(n => !weg.includes(n)));
  S.komponenten.forEach(c => { if(!c.entfernt) nummern.add(c.gruppe); });
  S.typen.forEach(t => nummern.add(t.gruppe));
  return [...nummern].filter(Boolean).sort((x,y) => x-y);
}
const gruppenOptionen = wert => alleGruppen().map(g => `<option value="${g}" ${g===wert ? 'selected' : ''}>${g} ${gname(g)}</option>`).join('');
/* Eigene Angaben je Komponente statt allem im Standort-Text (aus Foxtag). Ohne Angaben wird der alte Standort-Text gezeigt. */
const KFELDER = [['hersteller','Hersteller'],['modell','Typ / Modell'],['bauart','Bauart'],['luftart','Zu- / Abluft'],['luftmenge','Luftmenge'],['leistung','Leistung'],['einbauort','Einbauort / Anlagenstandort'],['bezeichnung','Bezeichnung / zuständig für'],['bskNr','Bezeichnungsnummer (z. B. BSK)'],['zulassung','Zulassungsnummer'],['hinweis','Hinweis für den Techniker'],['steuerung','Steuerung'],['gehoertZu','Gehört zu welcher Anlage']];
const kText = c => { const t = [c.hersteller, c.modell, c.bauart, c.luftart, c.luftmenge, c.leistung, c.einbauort, c.bezeichnung, c.bskNr && (/^bsk/i.test(c.bskNr) ? c.bskNr : (+c.gruppe===4 ? 'BSK ' : 'Nr. ')+c.bskNr), c.zulassung && 'Zul. '+c.zulassung, c.steuerung && 'Steuerung '+c.steuerung, c.gehoertZu && 'für '+c.gehoertZu, ...kfEigene().map(f => c[f.k])].filter(Boolean); return t.length ? t.join(' · ') : (c.standort || ''); };
/* Welche Felder je Gruppe abgefragt werden. Gruppen ohne Eintrag, zum Beispiel Sonstige oder eigene, zeigen alles. Bereits ausgefüllte Felder bleiben beim Bearbeiten immer sichtbar. */
const K_STANDARD = [...KFELDER.map(([k]) => k), 'sn', 'baujahr', 'letzte'];
/* Einstellungen aus Administration → Felder (S.feldCfg): eigene Felder, Namen, Auswahllisten und Felder je Gruppe. Ohne Eintrag gelten die Vorgaben hier im Code. */
const kfCfg = () => S.feldCfg || {};
const kfEigene = () => kfCfg().eigene || [];
const kAlle = () => [...K_STANDARD.slice(0,-3), ...kfEigene().map(f => f.k), ...K_STANDARD.slice(-3)];
const KF_OPT = {bauart:['Einzelraumlüfter','Rohrventilator','Dachventilator'], luftart:['Zuluft','Abluft','Zu- und Abluft','Außenluft','Fortluft']};
const kOptionen = k => { if(k==='gehoertZu' || k==='letzte') return []; const o = (kfCfg().optionen||{})[k]; return o !== undefined ? o : (KF_OPT[k]||[]); };
const K_LUEFTUNG = ['hersteller','modell','luftart','luftmenge','einbauort','bezeichnung'];
const K_GRUPPE = {1:K_LUEFTUNG, 2:['hersteller','modell','bauart','luftart','luftmenge','einbauort','bezeichnung'], 3:['hersteller','modell','leistung','einbauort','bezeichnung'], 4:['hersteller','modell','einbauort','bskNr'], 5:['hersteller','modell','baujahr','einbauort','gehoertZu'], 6:['hersteller','steuerung','baujahr','einbauort','bezeichnung']};
const kfListe = g => (kfCfg().gruppen||{})[g] || K_GRUPPE[g] || K_STANDARD;
const kLabel = (k, g) => (kfCfg().namen||{})[k] || (kfEigene().find(f => f.k===k)||{}).label || kLabelStandard(k, g);
const kLabelStandard = (k, g) => k==='baujahr' ? (g===5 ? 'Einbaujahr' : 'Baujahr') : k==='sn' ? 'Seriennummer' : k==='letzte' ? 'Letzte Prüfung' : (KFELDER.find(f => f[0]===k)||[])[1];
function kFormFelder(c, g, aid, pre){
  const basis = kfListe(g), liste = [...basis, ...kAlle().filter(k => !basis.includes(k) && k!=='letzte' && c && String(c[k]||'').trim())].filter(k => S.mode!=='app' || k!=='letzte'); // Prüfdatum setzt der Techniker nur über die Prüfung
  const anlagen = g===5 ? kompsOf(aid).filter(x => !x.sub && (x.gruppe===1 || x.gruppe===2)).map(x => `${kNr(x)} ${x.bezeichnung || [x.hersteller, x.modell].filter(Boolean).join(' ') || tname(typOf(x))}`) : [];
  return `<div class="fgrid">${liste.map(k => { const id = pre+k, roh = String((c||{})[k]||''), w = h(roh), opt = kOptionen(k);
    const feld = k==='letzte' ? `<input id="${id}" name="${k}" type="date" value="${w}">` : opt.length ? `<select id="${id}" name="${k}"><option value=""></option>${[...opt, ...(roh && !opt.includes(roh) ? [roh] : [])].map(o => `<option value="${h(o)}" ${o===roh ? 'selected' : ''}>${h(o)}</option>`).join('')}</select>` : `<input id="${id}" name="${k}" value="${w}" ${k==='gehoertZu' ? `list="kanlagen" placeholder="z. B. 1.1 Küche"` : ''} ${k==='baujahr' ? 'inputmode="numeric"' : ''} autocomplete="off">`;
    return `<label class="f" for="${id}">${kLabel(k, g)}${feld}</label>`; }).join('')}</div>
    <datalist id="kanlagen">${anlagen.map(t => `<option value="${h(t)}">`).join('')}</datalist>`;
}
const kFelderLesen = f => Object.fromEntries(kAlle().filter(k => f.has(k)).map(k => [k, k==='letzte' ? (f.get(k)||null) : String(f.get(k)||'').trim()]));
const kNr = c => `${c.gruppe}.${c.nr}${c.sub ? '.'+c.sub : ''}`;
/* Unterkomponenten (in Foxtag: Subkomponenten) hängen über Gruppe und Nummer an ihrer Hauptanlage, z. B. 1.1.1 an 1.1 */
const kSub = c => c.sub ? 'ksub' : '';
const kSubsVon = c => c.sub ? [] : S.komponenten.filter(x => !x.entfernt && x.sub && x.anlageId===c.anlageId && x.gruppe===c.gruppe && x.nr===c.nr);
const kMsrTyp = g => { let t = S.typen.find(x => x.checklisteId==='cl-msr'); if(!t){ t = {id:'t'+uid(), gruppe:g, name:'MSR', code:'', intervall:12, checklisteId:by(S.checklisten,'cl-msr') ? 'cl-msr' : 'cl-sonst'}; S.typen.push(t); } return t; };
const nextDue = c => c.letzte ? addMonths(c.letzte, typOf(c).intervall) : null;
function st(c){
  if(istStill(c.anlageId)) return {cls:'', label:'Stillgelegt', d:null};
  if(!c.letzte) return {cls:'', label:'Fälligkeit unbekannt', d:null};
  const d = diffDays(nextDue(c));
  if(d < 0) return {cls:'bad', label:'Überfällig', d};
  if(d <= 30) return {cls:'warn', label:'Fällig', d};
  return {cls:'ok', label:'Aktuell', d};
}
function ersatz(c){
  const t = typOf(c); if(!t.ersatzJahre || !c.baujahr) return null;
  return +c.baujahr + t.ersatzJahre <= TODAY.getFullYear() ? `Austausch fällig (${t.ersatzJahre} Jahre ab Bj. ${c.baujahr})` : null;
}
/* Rauchmeldertausch: Austausch nach x Jahren ab Baujahr (Typ „ersatzJahre“), damit das Büro rechtzeitig ein Angebot schicken kann */
function rmTausch(aid){
  if(istStill(aid)) return null;
  const rm = kompsOf(aid).filter(c => typOf(c).ersatzJahre);
  if(!rm.length) return null;
  const mit = rm.filter(c => /^\d{4}$/.test(String(c.baujahr||'').trim())).map(c => ({c, jahr: +String(c.baujahr).trim() + typOf(c).ersatzJahre}));
  const jahr = mit.length ? Math.min(...mit.map(x => x.jahr)) : null;
  return {anzahl:rm.length, ohne:rm.length - mit.length, jahr, imJahr:mit.filter(x => x.jahr===jahr).length,
    faellig:mit.filter(x => x.jahr <= TODAY.getFullYear()).length};
}
function rmPill(jahr){
  const y = TODAY.getFullYear();
  if(jahr==null) return '';
  return jahr < y ? pill('bad','überfällig') : jahr===y ? pill('bad','dieses Jahr') : jahr===y+1 ? pill('warn','nächstes Jahr') : pill('ok','in '+(jahr-y)+' Jahren');
}
function rmFakt(aid){
  const r = rmTausch(aid); if(!r) return '';
  return `<div><span>Nächster Rauchmeldertausch</span>${r.jahr!=null
    ? `<b style="font-size:17px">${r.jahr}</b> ${rmPill(r.jahr)}<br><span class="small muted">${r.imJahr} von ${r.anzahl} Rauchmeldern${r.faellig && r.jahr < TODAY.getFullYear() ? ' · bereits überfällig' : ''}${r.ohne ? ` · bei ${r.ohne} fehlt das Baujahr` : ''}</span>`
    : `<span class="muted">Baujahr bei ${r.anzahl} Rauchmeldern nicht erfasst</span>`}</div>`;
}
function anlSt(aid){
  if(istStill(aid)) return {cls:'', label:'Stillgelegt'};
  const s = kompsOf(aid).map(st);
  if(!s.length) return {cls:'', label:'Keine Komponenten'};
  if(s.some(x => x.cls==='bad')) return {cls:'bad', label:'Überfällig'};
  if(s.some(x => x.cls==='warn')) return {cls:'warn', label:'Fällig'};
  if(s.some(x => !x.cls)) return {cls:'', label:'Teils unbekannt'};
  return {cls:'ok', label:'Aktuell'};
}
function objSt(oid){
  const rank = {bad:0, warn:1, '':2, ok:3};
  const alle = S.anlagen.filter(a => a.objektId===oid), akt = alle.filter(a => !a.stillgelegt);
  return (akt.length ? akt : alle).map(a => anlSt(a.id)).sort((x,y) => rank[x.cls]-rank[y.cls])[0] || {cls:'', label:'–'};
}
const pill = (cls,label) => `<span class="pill ${cls||''}">${h(label)}</span>`;
const dueText = s => s.d==null ? '' : s.d < 0 ? `seit ${-s.d} Tagen` : s.d===0 ? 'heute' : `in ${s.d} Tagen`;
const me = () => by(S.users, S.currentUser) || S.users[0];
const userName = id => (by(S.users,id)||{}).name || '–';
const techNames = ids => ids && ids.length ? ids.map(userName).join(', ') : 'Nicht zugeteilt';
const appUsers = () => S.users.filter(u => u.app && !u.entfernt);
const aktiveUser = () => S.users.filter(u => !u.entfernt);
const offeneSt = () => S.stoerungen.filter(x => x.status==='offen');
const clOf = c => by(S.checklisten, typOf(c).checklisteId) || by(S.checklisten, 'cl-sonst') || S.checklisten[0];
const clFor = (A, c) => (A && A.felder && A.felder[c.id]) || clOf(c).felder;
function clFesthalten(A){ A.felder = A.felder || {}; auftragKomps(A).forEach(c => { if(!A.felder[c.id]) A.felder[c.id] = JSON.parse(JSON.stringify(clOf(c).felder)); });
  ['cl-vor','cl-nach'].forEach(id => { const cl = by(S.checklisten, id); if(cl && !A.felder['_'+id]) A.felder['_'+id] = JSON.parse(JSON.stringify(cl.felder)); }); }
const zusatzFelder = (A, id) => (A.felder && A.felder['_'+id]) || (by(S.checklisten, id) || {felder:[]}).felder;
const schwerePill = s => pill(s==='Schwerwiegend'?'bad':s==='Mangel'?'warn':'acc', s);
// Komponente steckt in einem offenen Auftrag
const imOffenenAuftrag = c => S.auftraege.some(A => isOpen(A) && A.anlageId===c.anlageId && A.kompIds.includes(c.id));
const offenerAuftrag = aid => S.auftraege.find(a => a.anlageId===aid && ['planung','geplant','laeuft'].includes(a.status));
const aDatum = a => fmt(a.datum) + (a.zeit ? ' · '+a.zeit+' Uhr' : '');
const curA = () => by(S.auftraege, UI.auftrag);
const isOpen = a => ['planung','geplant','laeuft'].includes(a.status);
/* Korrektur: Techniker darf 7 Tage nach dem ersten Abschicken korrigieren, danach nur nach Freigabe durchs Büro.
   In der App bleiben erledigte Aufträge 30 Tage unter „Erledigt“. */
const KORREKTUR_TAGE = 7, ERLEDIGT_TAGE = 30;
const tageSeit = isoS => isoS ? Math.round((TODAY - new Date(isoS+'T00:00:00')) / 864e5) : 0;
const korrekturBis = A => plusTage(A.erstGesendet || A.abgeschlossen || A.datum, KORREKTUR_TAGE);
const korrekturMoeglich = A => A.status==='erledigt' && (A.korrekturFrei || iso(TODAY) <= korrekturBis(A));
const aktBericht = A => S.berichte.filter(b => b.auftragId===A.id && !b.ersetzt).sort((x,y) => (x.fassung||0) - (y.fassung||0)).pop() || S.berichte.find(b => b.auftragId===A.id);

/* ---------- Geo ---------- */
function hashJ(s){ let x = 7; for(const ch of s) x = (x*31 + ch.charCodeAt(0)) % 100003; return (x % 1000)/1000; }
function geo(o){
  if(o.lat!=null) return [o.lat, o.lng];
  const m = String(o.ort||'').match(/^\s*(\d{5})?\s*(.*)$/) || [];
  const plz = m[1] || '', town = (m[2]||'').toLowerCase().trim();
  let c = TOWNS[town];
  if(!c && town.length > 3){ const hit = Object.keys(TOWNS).find(k => town.startsWith(k+' ') || town.startsWith(k+'-') || k.startsWith(town)); if(hit) c = TOWNS[hit]; }
  if(!c && plz) c = PLZ3[plz.slice(0,3)];
  if(!c) return null;
  return [c[0] + (hashJ(o.id)-.5)*0.014, c[1] + (hashJ(o.id+'x')-.5)*0.02];
}
function km(a,b){
  const R = 6371, r = x => x*Math.PI/180, dLa = r(b[0]-a[0]), dLo = r(b[1]-a[1]);
  const q = Math.sin(dLa/2)**2 + Math.cos(r(a[0]))*Math.cos(r(b[0]))*Math.sin(dLo/2)**2;
  return 2*R*Math.asin(Math.sqrt(q));
}
function mapPoints(filter){
  return S.objekte.filter(objAktiv).map(o => {
    const g = geo(o); if(!g) return null;
    const s = objSt(o.id), auftrag = S.auftraege.some(a => isOpen(a) && by(S.anlagen,a.anlageId)?.objektId===o.id);
    return {o, lat:g[0], lng:g[1], cls:s.cls || 'none', label:s.label, auftrag};
  }).filter(Boolean).filter(p => !filter || filter==='alle' || (filter==='auftrag' ? p.auftrag : filter==='faellig' ? ['bad','warn'].includes(p.cls) : p.cls===filter));
}
function mapSvg(pts, sel, small){
  const HQ = TOWNS['hauenstein'];
  const all = pts.map(p => [p.lat,p.lng]).concat([HQ]);
  let la0 = Math.min(...all.map(x => x[0])), la1 = Math.max(...all.map(x => x[0])), lo0 = Math.min(...all.map(x => x[1])), lo1 = Math.max(...all.map(x => x[1]));
  const padLa = Math.max(.06, (.35-(la1-la0))/2), padLo = Math.max(.08, (.5-(lo1-lo0))/2);
  la0 -= padLa; la1 += padLa; lo0 -= padLo; lo1 += padLo;
  const k = Math.cos(49.2*Math.PI/180), W = 1000, s = W/((lo1-lo0)*k), H = Math.round((la1-la0)*s);
  const X = lng => ((lng-lo0)*k*s).toFixed(1), Y = lat => ((la1-lat)*s).toFixed(1);
  let grid = '';
  for(let la = Math.ceil(la0*10)/10; la < la1; la += .1) grid += `<line class="grid" x1="0" x2="${W}" y1="${Y(la)}" y2="${Y(la)}"/>`;
  for(let lo = Math.ceil(lo0*10)/10; lo < lo1; lo += .1) grid += `<line class="grid" y1="0" y2="${H}" x1="${X(lo)}" x2="${X(lo)}"/>`;
  const towns = MAP_REF.filter(t => t!=='hauenstein').map(t => TOWNS[t] && [t, TOWNS[t]]).filter(x => x && x[1][0]>la0 && x[1][0]<la1 && x[1][1]>lo0 && x[1][1]<lo1)
    .map(([n,c]) => `<g class="town"><circle cx="${X(c[1])}" cy="${Y(c[0])}" r="4"/><text x="${+X(c[1])+8}" y="${+Y(c[0])-6}">${n.replace(/(^|[ -])\S/g, x => x.toUpperCase())}</text></g>`).join('');
  const selP = sel && pts.find(p => p.o.id===sel);
  const ring = selP && !small ? (() => { const r20 = 20/((la1-la0)*111)*H; return `<circle class="ring" cx="${X(selP.lng)}" cy="${Y(selP.lat)}" r="${r20.toFixed(1)}"/>`; })() : '';
  const order = {none:0, ok:1, warn:2, bad:3};
  const dots = pts.slice().sort((a,b) => order[a.cls]-order[b.cls]).map(p => `<circle class="dot ${p.cls} ${p.o.id===sel?'sel':''}" cx="${X(p.lng)}" cy="${Y(p.lat)}" r="${small?9:10}" data-act="mapsel" data-id="${p.o.id}"><title>${h(p.o.nr+' '+p.o.name)} · ${h(p.label)}</title></circle>`).join('');
  const hq = `<rect class="hq" x="${+X(HQ[1])-9}" y="${+Y(HQ[0])-9}" width="18" height="18" rx="3"/><text class="hqt" x="${+X(HQ[1])+14}" y="${+Y(HQ[0])+6}">Gundermann</text>`;
  return `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="Karte der Objekte">${grid}${towns}${ring}${dots}${hq}</svg>`;
}
/* Straßenkarte (OpenStreetMap über Leaflet). Wo Kartenkacheln nicht laden dürfen, bleibt die einfache Rasterkarte. */
let LMAPS = [];
function initMaps(){
  LMAPS.forEach(m => { try{ m.remove(); }catch(e){} }); LMAPS = [];
  document.querySelectorAll('[data-lmap]').forEach(el => {
    const kind = el.dataset.lmap, mini = kind==='mini', pts = mapPoints(mini ? (UI.miniF || 'alle') : UI.mapF), sel = mini ? null : UI.mapSel;
    const fallback = () => { el.classList.remove('lmap','mini'); el.innerHTML = mapSvg(pts, sel, mini); };
    if(!window.L){ fallback(); return; }
    const map = L.map(el, {scrollWheelZoom:!mini, zoomControl:true, attributionControl:false});
    L.control.attribution({prefix:false}).addTo(map);
    let ok = false;
    L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {maxZoom:18, attribution:'© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a>-Mitwirkende'})
      .on('tileload', () => ok = true).addTo(map);
    setTimeout(() => { if(!ok && LMAPS.includes(map)){ map.remove(); LMAPS = LMAPS.filter(x => x!==map); fallback(); } }, 4000);
    const farbe = {bad:'#b4332a', warn:'#c98a00', ok:'#23784a', none:'#7f8ea0'}, order = {none:0, ok:1, warn:2, bad:3};
    pts.slice().sort((a,b) => order[a.cls]-order[b.cls]).forEach(p => {
      const isSel = p.o.id===sel;
      L.circleMarker([p.lat, p.lng], {radius:isSel ? 11 : 7, color:isSel ? '#0f2a47' : '#ffffff', weight:isSel ? 3 : 2, fillColor:farbe[p.cls], fillOpacity:1})
        .addTo(map).bindTooltip(`${h(p.o.nr)} ${h(p.o.name)}<br>${h(p.o.ort)} · ${h(p.label)}`)
        .on('click', () => { UI.mapSel = p.o.id; UI.mapFocus = false; if(UI.view!=='karte'){ UI.view = 'karte'; UI.mapView = {c:[p.lat,p.lng], z:11}; window.scrollTo(0,0); } render(); });
    });
    L.marker(TOWNS['hauenstein'], {icon:L.divIcon({className:'', html:'<div class="hqpin"></div>', iconSize:[18,18], iconAnchor:[9,9]}), zIndexOffset:1000})
      .addTo(map).bindTooltip('Gundermann GmbH, Hauenstein');
    const sp = sel && pts.find(p => p.o.id===sel);
    if(sp) L.circle([sp.lat, sp.lng], {radius:20000, color:'#12355b', weight:2, dashArray:'6 6', fill:false, interactive:false}).addTo(map);
    if(sp && UI.mapFocus){ map.setView([sp.lat, sp.lng], 11); UI.mapFocus = false; }
    else if(!mini && UI.mapView) map.setView(UI.mapView.c, UI.mapView.z);
    else map.fitBounds(L.latLngBounds(pts.map(p => [p.lat,p.lng]).concat([TOWNS['hauenstein']])), {padding:[24,24], maxZoom:12});
    // Hatte das Kartenfeld beim Anlegen noch keine Größe, Ansicht neu berechnen, sobald es sichtbar ist
    let ohneGroesse = !el.clientWidth || !el.clientHeight, bewegt = false;
    if(mini){ map.on('click focus', () => map.scrollWheelZoom.enable()); map.on('mouseout blur', () => map.scrollWheelZoom.disable()); }
    if(!mini) map.on('moveend', () => { if(ohneGroesse) return; const c = map.getCenter(); UI.mapView = {c:[c.lat,c.lng], z:map.getZoom()}; });
    map.on('dragstart zoomstart', () => { bewegt = true; });
    const pruefen = () => { if(!LMAPS.includes(map) || !el.clientWidth || !el.clientHeight) return; map.invalidateSize();
      // Karte komplett neu aufbauen, jetzt mit Größe: Ausschnitt und Punkte stimmen dann sicher
      if(ohneGroesse && !bewegt){ ohneGroesse = false; initMaps(); } };
    if(window.ResizeObserver){ const ro = new ResizeObserver(pruefen); ro.observe(el); map.on('unload', () => ro.disconnect()); }
    addEventListener('resize', pruefen); document.addEventListener('visibilitychange', pruefen);
    map.on('unload', () => { removeEventListener('resize', pruefen); document.removeEventListener('visibilitychange', pruefen); });
    [300, 1000, 2500].forEach(t => setTimeout(pruefen, t));
    LMAPS.push(map);
  });
}
const legend = () => `<div class="legend"><span><i style="background:var(--bad)"></i>Überfällig</span><span><i style="background:var(--warn)"></i>Fällig in 30 Tagen</span><span><i style="background:var(--ok)"></i>Aktuell</span><span><i style="background:var(--muted)"></i>Unbekannt</span><span><i style="background:var(--signal);border-radius:2px"></i>Firmensitz</span></div>`;

