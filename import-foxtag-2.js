/* Firmendaten: verschlüsselte Foxtag-Daten (daten.bin) neben der Seite. Beim ersten Öffnen Anmeldung, danach lokal gespeichert. */
const DATEN_STAND = '2026-10-28';
let datenVorhanden = false;
async function datenPruefen(){
  try{ const r = await fetch('daten.bin', {method:'HEAD', cache:'no-cache'}); datenVorhanden = r.ok; }catch(e){ datenVorhanden = false; }
}
const brauchtAnmeldung = () => datenVorhanden && !S.daten;
async function datenEntschluesseln(user, pw){
  const buf = new Uint8Array(await (await fetch('daten.bin', {cache:'no-cache'})).arrayBuffer());
  if(String.fromCharCode(...buf.slice(0,4))!=='GMW1') throw new Error('Die Datendatei ist beschädigt.');
  const salt = buf.slice(4,20), iv = buf.slice(20,36), mac = buf.slice(36,68), ct = buf.slice(68);
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(user.trim().toLowerCase()+'|'+pw), 'PBKDF2', false, ['deriveBits']);
  const bits = new Uint8Array(await crypto.subtle.deriveBits({name:'PBKDF2', hash:'SHA-256', salt, iterations:1000000}, base, 512));
  const hk = await crypto.subtle.importKey('raw', bits.slice(32), {name:'HMAC', hash:'SHA-256'}, false, ['verify']);
  const signiert = new Uint8Array(iv.length + ct.length); signiert.set(iv); signiert.set(ct, iv.length);
  if(!await crypto.subtle.verify('HMAC', hk, mac, signiert)) return null;
  const ak = await crypto.subtle.importKey('raw', bits.slice(0,32), {name:'AES-CBC'}, false, ['decrypt']);
  const gz = await crypto.subtle.decrypt({name:'AES-CBC', iv}, ak, ct);
  return JSON.parse(await new Response(new Blob([gz]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
}
function vLogin(){
  return `<section class="panel" style="max-width:420px;width:100%;margin:24px auto;padding:24px;gap:16px">
    <div><h1 style="font-size:26px">Anmelden</h1><p class="sub">Beim ersten Öffnen in diesem Browser werden eure Kunden- und Anlagendaten geladen. Danach ist keine Anmeldung mehr nötig.</p></div>
    <form data-form="login" style="display:grid;gap:12px">
      <label class="f" for="lu">Benutzer<input id="lu" name="user" autocomplete="username" required autofocus></label>
      <label class="f" for="lp">Passwort<input id="lp" name="pw" type="password" autocomplete="current-password" required></label>
      <div class="err" id="lerr" aria-live="polite">${h(UI.loginErr||'')}</div>
      <button class="btn pri block" type="submit" id="lbtn">Anmelden</button>
    </form></section>`;
}
async function anmelden(user, pw){
  const err = document.getElementById('lerr'), btn = document.getElementById('lbtn');
  err.textContent = ''; btn.disabled = true; btn.textContent = 'Wird geprüft …';
  try{
    const B = await datenEntschluesseln(user, pw);
    if(!B){ UI.loginErr = 'Benutzer oder Passwort ist falsch.'; btn.disabled = false; btn.textContent = 'Anmelden'; err.textContent = UI.loginErr; return; }
    importBundle(B, true);
    S.daten = DATEN_STAND; UI.loginErr = ''; UI.view = 'start';
    await saveNow(); render(); toast('Angemeldet. Alle Kunden und Anlagen sind geladen.');
  }catch(e){ btn.disabled = false; btn.textContent = 'Anmelden'; err.textContent = e.message || 'Die Daten konnten nicht geladen werden.'; }
}
function importBundle(B, replace){
  if(!B || B.format!=='gm-foxtag-bundle') throw new Error('Das ist keine Foxtag-Gesamtdatei.');
  if(replace){ S.kunden = []; S.objekte = []; S.anlagen = []; S.komponenten = []; S.auftraege = []; S.stoerungen = []; S.berichte = []; S.mails = []; S.gruppen = {}; S.gruppenWeg = []; }
  const gnZahl = {}, gnMehr = {};
  (B.komponenten||[]).forEach(r => { if(!r.gruppeName) return; const g = gnZahl[r.gruppe] = gnZahl[r.gruppe] || {}; g[r.gruppeName] = (g[r.gruppeName]||0)+1; });
  Object.entries(gnZahl).forEach(([g,z]) => { gnMehr[g] = Object.keys(z).sort((a,b) => z[b]-z[a])[0]; });
  const kByNr = {}; S.kunden.forEach(k => kByNr[k.nr] = k);
  const kunde = (nr, name) => {
    nr = nr || 'OHNE-KUNDE';
    if(!kByNr[nr]){ kByNr[nr] = {id:'k'+uid(), nr, name: name || (nr==='OHNE-KUNDE' ? 'Ohne Kunde' : nr), adresse:'', ort:''}; S.kunden.push(kByNr[nr]); }
    return kByNr[nr];
  };
  B.kunden.forEach(r => Object.assign(kunde(r.nr, r.name), {name:r.name || r.nr, adresse:r.adresse||'', ort:r.ort||''}));
  const oByKey = {}, aByKey = {};
  B.objekte.forEach(r => { const k = kunde(r.kundeNr, r.kundeName); const o = {id:'o'+uid(), kundeId:k.id, nr:r.nr||'', name:r.name||'', adresse:r.adresse||'', ort:r.ort||'', lat:r.lat ?? null, lng:r.lng ?? null}; if(o.lat==null) delete o.lat, delete o.lng; S.objekte.push(o); oByKey[r.key] = o; });
  B.anlagen.forEach(r => { const o = oByKey[r.objektKey]; if(!o) return; const a = {id:'a'+uid(), objektId:o.id, name:r.name||'Wartung', hinweis:r.hinweis||'', techName:r.techName||''}; S.anlagen.push(a); aByKey[r.key] = a; });
  S.objekte.forEach(o => { if(!S.anlagen.some(a => a.objektId===o.id)) S.anlagen.push({id:'a'+uid(), objektId:o.id, name:'Wartung', hinweis:''}); });
  S.gruppen = S.gruppen || {};
  B.komponenten.forEach(r => {
    const a = aByKey[r.anlageKey]; if(!a) return;
    const g = +r.gruppe || 7;
    if(!GRUPPEN[g] && gnMehr[r.gruppe]) S.gruppen[g] = gnMehr[r.gruppe]; // Gruppen 1 bis 7 heißen fest
    const name = r.typName || r.gruppeName || 'Komponente', code = r.code || '';
    let t = S.typen.find(x => tname(x)===name && (x.code||'')===code);
    if(!t){
      const cl = S.checklisten.find(c => name.toLowerCase().startsWith(c.name.toLowerCase())) || by(S.checklisten,'cl-sonst') || S.checklisten[0];
      t = {id:'t'+uid(), gruppe:g, name, code, intervall: code ? CODES[code][1] : 12, checklisteId:cl.id};
      if(/rauchmelder/i.test(name)) t.ersatzJahre = 8;
      S.typen.push(t);
    }
    S.komponenten.push({id:'c'+uid(), anlageId:a.id, gruppe:g, nr:+r.nr||1, sub:+r.sub||0, typId:t.id,
      standort:r.standort || [r.hersteller, r.modell].filter(Boolean).join(' | '), sn:r.sn||'', baujahr:r.baujahr ? String(r.baujahr) : '',
      letzte: r.naechste ? addMonths(r.naechste, -t.intervall) : null});
  });
  return {kunden:S.kunden.length, objekte:S.objekte.length, anlagen:S.anlagen.length, komponenten:S.komponenten.length};
}
function importModal(){
  const nDat = S.anlagen.reduce((n,a) => n + (a.dateien||[]).length + (a.notizen||[]).length, 0);
  const wichtig = [[S.auftraege.length,S.auftraege.length===1 ? 'Auftrag' : 'Aufträge'],[S.berichte.length,S.berichte.length===1 ? 'Bericht' : 'Berichte'],[S.stoerungen.length,S.stoerungen.length===1 ? 'Störung' : 'Störungen'],[nDat,'Dateien und Notizen'],[S.komponenten.filter(c => !c.spAuto && (c.spAus || KFELDER.some(([k]) => c[k]))).length,'Komponenten mit eigenen Angaben']].filter(x => x[0]);
  openModal(`<h2>Foxtag-Daten importieren</h2>
    <p style="margin:0">Entweder die <b>Foxtag-Gesamtdatei (.json)</b> mit Kunden, Objekten, Anlagen und allen Komponenten, oder die Excel-Exporte aus Foxtag: <b>Anlagen → Import/Export → Anlagen exportieren</b> und <b>Kunden → Import/Export → Kunden exportieren</b>.</p>
    <form data-form="import" style="display:grid;gap:12px">
      <label class="f" for="imA">Gesamtdatei (.json) oder Anlagen-Export (.xlsx)<input id="imA" name="anl" type="file" required></label>
      <label class="f" for="imK">Kunden-Export (optional, ergänzt die Kundenadressen)<input id="imK" name="kun" type="file" accept=".xlsx,.csv"></label>
      <div class="imwarn">
        <div class="checks"><label><input type="checkbox" name="replace" checked><b>Alle bisherigen Daten in diesem Browser löschen und ersetzen</b></label></div>
        <p style="margin:0">Gelöscht werden ${S.kunden.length} Kunden, ${S.objekte.length} Objekte und ${S.komponenten.filter(c => !c.entfernt).length} Komponenten${wichtig.length ? ', außerdem '+wichtig.map(([n,l]) => n+' '+l).join(', ') : ''}. Das lässt sich nicht rückgängig machen.</p>
        <p class="small" style="margin:0">Ohne Haken kommen die neuen Daten dazu. Objekte und Komponenten können dann doppelt erscheinen.</p>
        ${wichtig.length ? `<div class="checks"><label><input type="checkbox" name="sicher">Ja, auch ${h(wichtig.map(([n,l]) => n+' '+l).join(', '))} löschen</label></div>` : ''}
      </div>
      <p class="muted small" style="margin:0">Die Dateien werden nur in diesem Browser gelesen und gespeichert, nicht hochgeladen. Komponenten importierst du danach je Anlage über „Aus Foxtag importieren“.</p>
      <div class="err" id="imErr" aria-live="polite"></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Importieren</button></div>
    </form>`);
}
modal.addEventListener('change', e => {
  if(e.target.id==='pu' || e.target.id==='pa') pgwFuellen();
  if(e.target.id==='pa'){ const kt = (by(S.anlagen, e.target.value)||{}).kontakt || {}, box = document.getElementById('kpbox'); if(box) box.outerHTML = kontaktFelder(kt.name, kt.tel, e.target.value); }
  if(e.target.id==='kpw'){ const x = kontaktListe(by(S.anlagen, e.target.dataset.kpw))[e.target.value], n = document.getElementById('kpn'), t = document.getElementById('kpt');
    n.value = x ? x.name||'' : ''; t.value = x ? x.tel||'' : ''; if(!x) n.focus(); }
});
modal.addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target), kind = e.target.dataset.form;
  if(kind==='import'){
    const err = document.getElementById('imErr');
    if(f.get('replace') && e.target.querySelector('[name=sicher]') && !f.get('sicher')){ err.textContent = 'Bitte das Löschen bestätigen oder den Haken bei „löschen und ersetzen“ entfernen.'; return; }
    err.textContent = 'Wird eingelesen …';
    (async () => {
      try{
        const file = f.get('anl'); let r;
        if(!file || !file.size) throw new Error('Bitte eine Datei auswählen.');
        // Am Handy ändern manche Apps den Dateinamen, deshalb am Inhalt erkennen statt an der Endung
        const kopf = new TextDecoder().decode(new Uint8Array(await file.slice(0, 64).arrayBuffer())).replace(/^﻿/, '').trim();
        if(kopf.startsWith('{')){
          let B; try{ B = JSON.parse((await file.text()).replace(/^﻿/, '')); }catch(x){ throw new Error('Die JSON-Datei ist beschädigt oder unvollständig. Bitte erneut herunterladen.'); }
          r = importBundle(B, !!f.get('replace'));
        } else {
          const rows = await readTable(file);
          const kf = f.get('kun'), krows = kf && kf.size ? await readTable(kf) : null;
          r = importAnlagen(rows, krows, !!f.get('replace'));
        }
        const sp = spAlleEinordnen();
        const ok = await saveNow();
        closeModal(); UI.view = 'kunden'; UI.q = ''; render();
        toast(`${r.kunden} Kunden, ${r.objekte} Objekte, ${r.anlagen} Anlagen${r.komponenten!=null ? ', '+r.komponenten+' Komponenten' : ''} importiert` + (sp.sicher + sp.pruefen ? `. Standort aufgeteilt: ${sp.sicher} eindeutig, ${sp.pruefen} bitte prüfen` : '') + (ok ? '' : '. Achtung: zu groß für den Browserspeicher, nach dem Neuladen weg'));
      }catch(ex){ err.textContent = ex.message || 'Die Datei konnte nicht gelesen werden.'; }
    })();
  }
  if(kind==='sicherung'){
    const err = document.getElementById('siErr'); err.textContent = 'Wird eingelesen …';
    (async () => {
      try{
        const file = f.get('datei'); if(!file || !file.size) throw new Error('Bitte eine Datei auswählen.');
        let B; try{ B = JSON.parse((await file.text()).replace(/^\uFEFF/, '')); }catch(x){ throw new Error('Die Datei ist beschädigt oder unvollständig.'); }
        if(!B || B.format!=='gm-sicherung' || !B.daten || !Array.isArray(B.daten.komponenten) || !Array.isArray(B.daten.kunden) || !Array.isArray(B.daten.users)) throw new Error('Das ist keine Stand-Datei aus dem Wartungsportal.');
        const alt = S;
        try{ S = B.daten; migrate(); render(); }catch(x){ S = alt; render(); throw new Error('Die Datei ist unvollständig, der bisherige Stand bleibt. (' + (x.message||x) + ')'); }
        const ok = await saveNow(); dateienAufraeumen();
        closeModal(); render(); window.scrollTo(0,0);
        toast(`Stand vom ${new Date(B.stand).toLocaleString('de-DE', {dateStyle:'short', timeStyle:'short'})} eingespielt: ${S.komponenten.length} Komponenten, ${spOffenZahl()} noch zu prüfen` + (ok ? '' : '. Achtung: zu groß für den Browserspeicher, nach dem Neuladen weg'));
      }catch(ex){ err.textContent = ex.message || 'Die Datei konnte nicht gelesen werden.'; }
    })();
  }
  if(kind==='planen'){
    if(!by(S.anlagen, f.get('anlage'))){ toast('Bitte oben ein Objekt auswählen'); document.getElementById('pas')?.focus(); return; }
    const schonOffen = S.auftraege.find(x => x.anlageId===f.get('anlage') && isOpen(x));
    if(schonOffen && UI.doppelOk!==schonOffen.id){ UI.doppelOk = schonOffen.id; toast(`Für diese Anlage gibt es schon den offenen Auftrag ${schonOffen.nr}. Nochmal „Auftrag anlegen“ drücken, um trotzdem einen zweiten anzulegen.`); return; }
    UI.doppelOk = null;
    if(!f.get('datum')){ toast('Bitte ein gültiges Datum eingeben, z. B. 12.11.2026'); return; }
    const zeit = zeitLesen(f.get('zeit')); if(zeit===null){ toast('Bitte eine gültige Uhrzeit eingeben, z. B. 08:30'); return; }
    f.set('zeit', zeit);
    const aid = f.get('anlage'), umfang = f.get('umfang'), gruppen = f.getAll('gruppe').map(Number);
    if(umfang==='gruppen' && !gruppen.length){ toast('Bitte mindestens eine Gruppe auswählen'); return; }
    const techs = f.getAll('tech');
    if(!umfangKomps(aid, umfang, gruppen).length){ toast(kompsOf(aid).length ? 'Im gewählten Umfang ist keine Komponente. Bitte „Ganze Anlage“ oder andere Gruppen wählen.' : 'Diese Anlage hat noch keine Komponenten. Bitte zuerst Komponenten anlegen.'); return; }
    const A = auftragNeu({aid, datum:f.get('datum'), zeit:f.get('zeit'), techs, frei:!!f.get('frei'), umfang, gruppen, ansp:(f.get('ansp')||'').trim(), tel:(f.get('tel')||'').trim()});
    save(); closeModal(); UI.view = 'auftrag'; UI.auftrag = A.id; render(); window.scrollTo(0,0);
    toast(A.status==='geplant' ? `Auftrag ${A.nr} liegt jetzt in der App bei ${techNames(techs)}` : `Auftrag ${A.nr} angelegt, noch nicht freigegeben`);
  }
  if(kind==='stoer' && UI.stoer && UI.stoer.id){ const x0 = by(S.stoerungen, UI.stoer.id); if(x0 && S.mode!=='app') x0.bearbeitet = true; }
  if(kind==='stoer'){
    const st = UI.stoer || {}, titel = String(f.get('titel')||'').trim(); if(!titel) return;
    if(st.id){
      const x = by(S.stoerungen, st.id); if(!x) return closeModal();
      Object.assign(x, {titel, text:String(f.get('text')||'').trim(), schwere:f.get('schwere'), status:f.get('status') || x.status, fotos:(UI.stFotos||[]).slice()});
      if(!x.fotos.length) delete x.fotos;
      save(); closeModal(); render(); toast(`Störung #${x.nr} gespeichert`);
    } else {
      const x = {id:uid(), nr:S.nextStoerung++, auftragNr:st.auftragNr, kompId:st.kompId, titel, text:String(f.get('text')||'').trim(), schwere:f.get('schwere'), status:'offen', datum:iso(TODAY), von:me().name};
      if((UI.stFotos||[]).length) x.fotos = UI.stFotos.slice();
      S.stoerungen.unshift(x); save(); closeModal(); render(); toast(`Störung #${x.nr} angelegt`);
    }
  }
  if(kind==='kontakt'){
    const a = by(S.anlagen, UI.ktEdit); if(!a) return closeModal();
    const name = (f.get('ansp')||'').trim(), tel = (f.get('tel')||'').trim();
    if(name || tel) kontaktSpeichern(a, name, tel); else a.kontakt = null;
    save(); closeModal(); render(); toast('Ansprechpartner gespeichert');
  }
  if(kind==='loeschen'){ loeschAusfuehren(); return; }
  if(kind==='udel'){ const u = by(S.users, UI.uDel); if(!u) return closeModal();
    u.entfernt = true; u.web = false; u.app = false;
    technikerAustragen(u.id);
    save(); closeModal(); render(); toast(`${u.name} entfernt`); return; }
  if(kind==='ksub'){
    const m = by(S.komponenten, UI.kSubVon); if(!m) return closeModal();
    const sub = Math.max(0, ...kSubsVon(m).map(x => x.sub)) + 1;
    const c = {id:'c'+uid(), anlageId:m.anlageId, gruppe:m.gruppe, nr:m.nr, sub, typId:kMsrTyp(m.gruppe).id, standort:'', sn:'', baujahr:'', letzte:null, ...kFelderLesen(f)};
    S.komponenten.push(c); const zus = nachtragen([c]); save(); closeModal(); render(); toast(`Unterkomponente ${kNr(c)} angelegt${zus}`);
  }
  if(kind==='kneu'){
    const A = curA(); if(!A || A.status!=='laeuft' || A.korrektur) return closeModal();
    const g = parseInt(f.get('gruppe'),10), nr = parseInt(f.get('nr'),10), typId = f.get('typ');
    if(!g || !nr || !by(S.typen, typId)){ toast('Bitte Gruppe, Nummer und Typ angeben'); return; }
    if(S.komponenten.some(x => !x.entfernt && x.anlageId===A.anlageId && x.gruppe===g && x.nr===nr && !x.sub)){ toast(`Nummer ${g}.${nr} ist in dieser Anlage schon vergeben`); return; }
    const c = {id:'c'+uid(), anlageId:A.anlageId, gruppe:g, nr, sub:0, typId, standort:'', sn:'', baujahr:'', letzte:null, ...kFelderLesen(f), vorOrt:{von:me().name, am:iso(TODAY), auftrag:A.nr}};
    delete c.letzte; c.letzte = null;
    S.komponenten.push(c); A.kompIds.push(c.id); (A.nachtrag = A.nachtrag || {})[c.id] = true;
    A.felder = A.felder || {}; A.felder[c.id] = JSON.parse(JSON.stringify(clOf(c).felder));
    A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${me().name} hat vor Ort Komponente ${kNr(c)} angelegt`);
    nachtragen([c]);
    save(); closeModal(); UI.app.screen = 'komp'; UI.app.komp = c.id; render(); window.scrollTo(0,0); toast(`Komponente ${kNr(c)} angelegt, jetzt prüfen`);
    return;
  }
  if(kind==='kedit'){
    const c = by(S.komponenten, UI.kEdit); if(!c) return closeModal();
    const typVorher = c.typId;
    const g = parseInt(f.get('gruppe'),10) || c.gruppe, nr = parseInt(f.get('nr'),10) || c.nr, sub = parseInt(f.get('sub'),10) || 0;
    if(S.komponenten.some(x => x!==c && !x.entfernt && x.anlageId===c.anlageId && x.gruppe===g && x.nr===nr && (x.sub||0)===sub)){ toast(`Nummer ${g}.${nr}${sub ? '.'+sub : ''} ist in dieser Anlage schon vergeben`); return; }
    const unter = kSubsVon(c);
    if(sub && unter.length){ toast(`${kNr(c)} hat Unterkomponenten und kann deshalb selbst keine werden`); return; }
    if(sub && !S.komponenten.some(x => x!==c && !x.entfernt && x.anlageId===c.anlageId && x.gruppe===g && x.nr===nr && !x.sub)){ toast(`Zu ${g}.${nr}.${sub} gibt es keine Hauptanlage ${g}.${nr}`); return; }
    if(S.mode!=='app'){ delete c.vorOrt; delete c.geaendertVorOrt; }
    delete c.spAuto; delete c.spPruefen; delete c.spAus; Object.assign(c, {typId:f.get('typ'), gruppe:g, nr, sub}, f.has('standort') ? {standort:f.get('standort')||''} : {}, kFelderLesen(f));
    unter.forEach(x => { x.gruppe = g; x.nr = nr; });
    if(S.mode==='app'){ const A = curA(); c.geaendertVorOrt = {von:me().name, am:iso(TODAY), auftrag:A ? A.nr : ''};
      if(A){ A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${me().name} hat vor Ort Komponente ${kNr(c)} bearbeitet`);
        // Neuer Typ: passende Checkliste, solange an der Komponente noch nichts eingetragen ist
        const p = A.pr[c.id], leer = !p || !Object.values(p.f||{}).some(x => x && x.v!=null && x.v!=='');
        if(typVorher!==c.typId && A.felder && leer) A.felder[c.id] = JSON.parse(JSON.stringify(clOf(c).felder)); } }
    save(); closeModal(); render(); toast(`Komponente ${kNr(c)} gespeichert` + (unter.length ? `, ${unter.length} Unterkomponente${unter.length>1 ? 'n' : ''} mit angepasst` : ''));
  }
  if(kind==='aedit'){
    const A = curA(), techs = f.getAll('tech');
    A.datum = f.get('datum'); A.zeit = f.get('zeit') || ''; A.techIds = techs;
    A.ansp = (f.get('ansp')||'').trim(); A.tel = (f.get('tel')||'').trim(); kontaktMerken(A);
    if(!techs.length && A.status==='geplant') A.status = 'planung';
    save(); closeModal(); render();
    toast(techs.length ? `Auftrag ${A.nr} gespeichert` : A.status==='laeuft' ? `Auftrag ${A.nr} ohne Techniker. Er ist schon begonnen, bitte einen Techniker einteilen.` : `Auftrag ${A.nr} ohne Techniker, zurück auf „In Planung“`);
  }
  if(kind==='neukunde'){
    const nr = String(f.get('knr')||'').trim(), name = String(f.get('kname')||'').trim(); if(!nr || !name) return;
    const alt = UI.kEditId && by(S.kunden, UI.kEditId);
    if(S.kunden.some(k => k.nr===nr && k!==alt)){ toast(`Adr-Kürzel ${nr} gibt es schon`); return; }
    if(alt){ Object.assign(alt, {nr, name}, adrLesen(f)); save(); closeModal(); render(); toast('Kunde gespeichert'); return; }
    const kid = 'k'+uid(); S.kunden.push({id:kid, nr, name, ...adrLesen(f)});
    save(); closeModal(); UI.view = 'kunde'; UI.kunde = kid; render(); window.scrollTo(0,0); toast('Kunde angelegt. Jetzt ein Objekt anlegen.');
  }
  if(kind==='objektedit'){
    const o = by(S.objekte, UI.oEditId); if(!o) return closeModal();
    const nr = String(f.get('onr')||'').trim(), name = String(f.get('oname')||'').trim(); if(!nr || !name) return;
    if(S.objekte.some(x => x.nr===nr && x!==o)){ toast(`Wartungsnummer ${nr} gibt es schon`); return; }
    const adr = adrLesen(f);
    if(adr.adresse!==String(o.adresse||'').trim() || adr.ort!==String(o.ort||'').trim()){ o.lat = null; o.lng = null; } // Kartenposition passt nicht mehr zur neuen Adresse
    Object.assign(o, {nr, name}, adr); save(); closeModal(); render(); toast('Objekt gespeichert');
  }
  if(kind==='still'){
    const a = by(S.anlagen, UI.stillA); if(!a) return closeModal();
    a.stillgelegt = {am:f.get('am') || iso(TODAY), grund:String(f.get('grund')||'').trim(), von:me().name};
    const kIds = new Set(S.komponenten.filter(c => c.anlageId===a.id).map(c => c.id));
    S.stoerungen.filter(y => kIds.has(y.kompId) && y.status==='offen').forEach(y => { y.status = 'behoben'; y.text = [y.text, `Wartungsvertrag am ${fmt(iso(TODAY))} stillgelegt.`].filter(Boolean).join('\n'); });
    save(); closeModal(); render(); toast('Wartungsvertrag stillgelegt');
  }
  if(kind==='neuobjekt'){
    const kid = f.get('k'), k = by(S.kunden,kid);
    const onr = String(f.get('onr')||'').trim();
    if(S.objekte.some(x => x.nr===onr)){ toast(`Wartungsnummer ${onr} gibt es schon`); return; }
    const adr = adrLesen(f);
    const oid = 'o'+uid(); S.objekte.push({id:oid, kundeId:kid, nr:onr, name:f.get('oname'), adresse:adr.adresse||k.adresse, ort:adr.ort||k.ort});
    const aid = 'a'+uid(); S.anlagen.push({id:aid, objektId:oid, name:'Wartung', hinweis:''});
    save(); closeModal(); UI.view = 'anlage'; UI.anlage = aid; UI.addK = false; UI.kw = null; UI.xi = null; render(); window.scrollTo(0,0); toast('Objekt angelegt. Jetzt die Listen importieren oder Komponenten von Hand anlegen.');
  }
});

