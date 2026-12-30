/* ---------- Dialoge ---------- */
const modal = document.getElementById('modal');
function openModal(html, after){ modal.innerHTML = `<div class="mbox" role="dialog" aria-modal="true">${html}</div>`; modal.hidden = false; after && after(); }
function closeModal(){ modal.hidden = true; modal.innerHTML = ''; }
const modalHatText = () => [...modal.querySelectorAll('textarea, input:not([type=hidden]):not([type=checkbox]):not([type=file])')].some(x => x.value.trim() && x.value!==x.defaultValue);
modal.addEventListener('click', e => { if(e.target.closest('[data-close]') || (e.target===modal && !modalHatText())) closeModal(); });
function labelHtml(c){
  const {o} = ctx(c.anlageId), t = typOf(c);
  return `<div class="label"><div class="qr" data-qr="${h(o.nr)}/${kNr(c)}"></div><div><small>Gundermann GmbH · Service</small><b class="mono" style="font-family:var(--f-mono)">${h(o.nr)} · ${kNr(c)}</b><div>${h(typLabel(t))}</div><small>${h(kText(c))}</small><small>${h(o.name)}</small></div></div>`;
}
function drawQr(root){
  root.querySelectorAll('[data-qr]').forEach(el => {
    try{ new QRCode(el, {text:'GM-WARTUNG:'+el.dataset.qr, width:104, height:104, colorDark:'#000000', colorLight:'#ffffff', correctLevel:QRCode.CorrectLevel.M}); }
    catch(e){ el.textContent = 'QR'; }
  });
}
/* Störungen von Hand melden und bearbeiten */
const stoerOffen = kid => S.stoerungen.filter(x => x.kompId===kid && x.status==='offen');
function stoerPanel(aid){
  const ids = new Set(kompsOf(aid).map(c => c.id));
  const list = S.stoerungen.filter(x => ids.has(x.kompId) && x.status==='offen').sort((a,b) => a.datum < b.datum ? 1 : -1);
  if(!list.length) return '';
  return `<section class="panel" style="border-color:var(--bad)"><div class="panel-h"><h2>Offene Störungen an dieser Anlage</h2><span class="pill bad">${list.length}</span></div>
    <div class="tbl-wrap"><table><thead><tr><th>Nr.</th><th>Störung</th><th>Einstufung</th><th></th></tr></thead><tbody>${list.map(x => { const c = by(S.komponenten, x.kompId); return `<tr>
      <td class="mono">#${x.nr}</td>
      <td class="ktlang"><b style="font-weight:600">${h(x.titel)}</b>${x.text ? `<span class="t2" style="color:var(--ink);white-space:pre-wrap">${h(x.text)}</span>` : ''}<span class="t2">${kNr(c)} ${h(tname(typOf(c)))} · ${fmt(x.datum)}${x.von ? ' · '+h(x.von) : ''}${x.auftragNr ? ' · '+h(x.auftragNr) : ''}</span></td>
      <td>${schwerePill(x.schwere)}</td>
      <td><div class="row" style="flex-wrap:nowrap;gap:4px"><button class="btn sm" data-act="stoeredit" data-id="${x.id}">Bearbeiten</button><button class="btn sm" data-act="sfix" data-id="${x.id}">Behoben</button></div></td></tr>`; }).join('')}</tbody></table></div></section>`;
}
/* Fotos im Störungsfenster: werden erst beim Speichern übernommen */
const stFotoVorschau = () => (UI.stFotos||[]).map((f,i) => `<div class="foto"><img src="${f}" alt="Foto ${i+1}"><button type="button" data-stfweg="${i}" aria-label="Foto entfernen">×</button></div>`).join('');
function bildVerkleinern(file){ return new Promise((ok, no) => { const fr = new FileReader(); fr.onerror = no; fr.onload = () => { const img = new Image(); img.onerror = () => no(new Error('Bild nicht lesbar'));
  img.onload = () => { const sc = Math.min(1, 900/Math.max(img.width,img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width*sc); cv.height = Math.round(img.height*sc); cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height); ok(cv.toDataURL('image/jpeg',.72)); };
  img.src = fr.result; }; fr.readAsDataURL(file); }); }
document.addEventListener('change', async e => { if(e.target.id!=='stf' || !e.target.files[0]) return;
  try{ (UI.stFotos = UI.stFotos || []).push(await bildVerkleinern(e.target.files[0])); }catch(x){ toast('Das Foto konnte nicht gelesen werden'); }
  e.target.value = ''; const v = document.getElementById('stfv'); if(v) v.innerHTML = stFotoVorschau(); });
document.addEventListener('click', e => { const b = e.target.closest && e.target.closest('[data-stfweg]'); if(!b) return; e.preventDefault(); e.stopPropagation();
  (UI.stFotos||[]).splice(+b.dataset.stfweg, 1); const v = document.getElementById('stfv'); if(v) v.innerHTML = stFotoVorschau(); }, true);
function stoerModal(x, c, auftragNr){
  UI.stoer = {id: x ? x.id : null, kompId: c.id, auftragNr: auftragNr || ''};
  UI.stFotos = x && x.fotos ? x.fotos.slice() : [];
  openModal(`<h2>${x ? `Störung #${x.nr} bearbeiten` : 'Störung melden'}</h2>
    <p class="muted" style="margin:0"><span class="mono">${kNr(c)}</span> ${h(typLabel(typOf(c)))} · ${h(kText(c))}${auftragNr ? ' · Auftrag '+h(auftragNr) : ''}</p>
    <form data-form="stoer" style="display:grid;gap:12px">
      <label class="f" for="sti">Titel<input id="sti" name="titel" required value="${h(x ? x.titel : '')}" placeholder="z. B. Keilriemen verschlissen"></label>
      <label class="f" for="stt">Beschreibung<textarea id="stt" name="text" placeholder="Was ist los, was muss getan werden?">${h(x ? x.text || '' : '')}</textarea></label>
      <div class="f">Foto <span class="muted" style="font-weight:400">(optional)</span><div class="stfotos" id="stfv">${stFotoVorschau()}</div>
        <label class="btn sm upl" style="justify-self:start">${ico('plus')} Foto hinzufügen<input type="file" accept="image/*" capture="environment" id="stf"></label></div>
      <div class="fgrid">
        <label class="f" for="sts">Einstufung<select id="sts" name="schwere">${SCHWERE.map(s => `<option ${(x ? x.schwere : 'Mangel')===s?'selected':''}>${s}</option>`).join('')}</select></label>
        ${x ? `<label class="f" for="stz">Status<select id="stz" name="status"><option value="offen" ${x.status==='offen'?'selected':''}>Offen</option><option value="behoben" ${x.status==='behoben'?'selected':''}>Behoben</option></select></label>` : ''}
      </div>
      <p class="muted small" style="margin:0">${auftragNr || (x && x.auftragNr) ? 'Die Störung erscheint im Wartungsbericht dieses Auftrags, ' : ''}bleibt unter „Störungen“ und bei der Anlage sichtbar, bis sie behoben ist.</p>
      <div class="row" style="justify-content:${x && S.mode!=='app' ? 'space-between' : 'flex-end'}">${x && S.mode!=='app' ? `<button type="button" class="btn danger" data-act="stdel">Störung löschen</button>` : ''}<span class="row"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">${x ? 'Speichern' : 'Störung anlegen'}</button></span></div>
    </form>`);
}
/* Ansprechpartner je Anlage: der zuletzt genutzte steht in a.kontakt, frühere bleiben in a.kontakte zur Auswahl */
function kontaktListe(a){
  if(!a) return [];
  const l = [...(a.kontakte||[])];
  if(a.kontakt && (a.kontakt.name || a.kontakt.tel) && !l.some(x => x.name===a.kontakt.name && x.tel===a.kontakt.tel)) l.unshift(a.kontakt);
  return l;
}
function kontaktSpeichern(a, name, tel){
  if(!a || !(name || tel)) return;
  const gleich = x => name ? (x.name||'').toLowerCase()===name.toLowerCase() : x.tel===tel;
  a.kontakt = {name, tel};
  a.kontakte = [{name, tel}, ...kontaktListe(a).filter(x => !gleich(x) && !(x.name===name && x.tel===tel))].slice(0, 6);
}
function kontaktWahl(aid, name, tel){
  const l = kontaktListe(by(S.anlagen, aid)); if(!l.length) return '';
  const i = l.findIndex(x => (x.name||'')===(name||'') && (x.tel||'')===(tel||''));
  return `<label class="f" for="kpw">Gespeicherter Ansprechpartner<select id="kpw" data-kpw="${h(aid)}"><option value="">Selbst eintragen</option>${l.map((x, j) => `<option value="${j}" ${j===i?'selected':''}>${h([x.name, x.tel].filter(Boolean).join(' · '))}</option>`).join('')}</select></label>`;
}
function kontaktFelder(name, tel, aid){
  return `<div id="kpbox" style="display:grid;gap:12px">${aid ? kontaktWahl(aid, name, tel) : ''}<div class="fgrid"><label class="f" for="kpn">Ansprechpartner vor Ort<input id="kpn" name="ansp" value="${h(name||'')}" placeholder="z. B. Herr Müller" autocomplete="off"></label>
    <label class="f" for="kpt">Telefon<input id="kpt" name="tel" type="tel" value="${h(tel||'')}" placeholder="z. B. 06392 123456" autocomplete="off"></label></div></div>`;
}
/* Abgelegter Bericht: so, wie er verschickt wurde; ältere Stände ohne Ablage werden wie bisher neu aufgebaut */
const berichtHtml = (b, A) => b && b.html ? b.html.split('__LOGO__').join((document.querySelector('.brand .logo') || {}).src || '') : vBericht(A);
const telLink = t => `<a href="tel:${h(String(t).replace(/[^\d+]/g,''))}">${h(t)}</a>`;
function kontaktText(A){
  if(!A.ansp && !A.tel) return '';
  return [h(A.ansp||''), A.tel ? telLink(A.tel) : ''].filter(Boolean).join(' · ');
}
function kontaktMerken(A){
  const a = by(S.anlagen, A.anlageId);
  kontaktSpeichern(a, A.ansp||'', A.tel||'');
}
function kompEditModal(c){
  UI.kEdit = c.id;
  openModal(`<h2>Komponente ${kNr(c)} bearbeiten</h2>
    <form data-form="kedit" style="display:grid;gap:12px">
      <label class="f" for="ket">Typ<select id="ket" name="typ">${S.typen.map(t => `<option value="${t.id}" ${t.id===c.typId?'selected':''}>${h(typLabel(t))} · ${t.intervall} Monate</option>`).join('')}</select></label>
      <div class="fgrid">
        <label class="f" for="keg">Gruppe<select id="keg" name="gruppe">${gruppenOptionen(c.gruppe)}</select></label>
        <label class="f" for="ken">Nummer<input id="ken" name="nr" type="number" min="1" value="${c.nr}" required></label>
        <label class="f" for="kes">Sub-Nummer<input id="kes" name="sub" type="number" min="0" value="${c.sub||0}"></label>
      </div>
      ${kFormFelder(c, c.gruppe, c.anlageId, 'ke_')}
      <div class="fgrid">${S.mode!=='app' && !kfListe(c.gruppe).includes('letzte') ? `<label class="f" for="ke_letzte">Letzte Prüfung<input id="ke_letzte" name="letzte" type="date" value="${c.letzte||''}"></label>` : ''}
        ${String(c.standort||'').trim() ? `<label class="f" for="keo">Standort-Text (aus Foxtag)<input id="keo" name="standort" value="${h(c.standort)}"></label>` : ''}</div>
      <p class="muted small" style="margin:0">Die nächste Fälligkeit ergibt sich aus letzter Prüfung und Prüfintervall des Typs.</p>
      <div class="row" style="justify-content:space-between">
        ${S.mode==='app' ? '<span></span>' : `<button type="button" class="btn ghost danger" data-act="kdel">Komponente entfernen</button>`}
        <div class="row"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Speichern</button></div>
      </div>
    </form>`);
}
/* Techniker legt vor Ort eine Komponente an, die im Auftrag fehlt */
function komponenteNeuModal(){
  const A = curA(); if(!A) return;
  const g = UI.kNeuG, aid = A.anlageId;
  const nr = Math.max(0, ...S.komponenten.filter(c => c.anlageId===aid && c.gruppe===g && !c.entfernt).map(c => c.nr)) + 1;
  const typen = S.typen.filter(t => t.gruppe===g), alle = typen.length ? typen : S.typen;
  openModal(`<h2>Komponente hinzufügen</h2><p class="muted small" style="margin:0">Wird an der Anlage gespeichert und in diesem Auftrag gleich mitgeprüft. Das Büro sieht sie als „vor Ort angelegt“.</p>
    <form data-form="kneu" style="display:grid;gap:12px">
      <div class="fgrid"><label class="f" for="kng">Gruppe<select id="kng" name="gruppe">${gruppenOptionen(g)}</select></label>
        <label class="f" for="knn">Nummer<input id="knn" name="nr" type="number" min="1" value="${nr}" required></label></div>
      <label class="f" for="knt">Typ<select id="knt" name="typ">${alle.map(t => `<option value="${t.id}">${h(typLabel(t))} · ${t.intervall} Monate</option>`).join('')}</select></label>
      ${kFormFelder({}, g, aid, 'kn_')}
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Hinzufügen</button></div>
    </form>`);
}
function editModal(A){
  const {o} = ctx(A.anlageId);
  openModal(`<h2>Auftrag ${A.nr} bearbeiten</h2>
    <p class="muted" style="margin:0"><span class="code">${h(o.nr)}</span> ${h(o.name)}</p>
    <form data-form="aedit" style="display:grid;gap:12px">
      <div class="fgrid"><label class="f" for="ed">Datum<input id="ed" name="datum" type="date" value="${A.datum}" required></label><label class="f" for="ez">Uhrzeit<input id="ez" name="zeit" type="time" value="${h(A.zeit)}"></label></div>
      ${kontaktFelder(A.ansp, A.tel, A.anlageId)}
      <div class="f">Techniker<div class="checks">${appUsers().map(t => `<label><input type="checkbox" name="tech" value="${t.id}" ${A.techIds.includes(t.id)?'checked':''}>${h(t.name)}</label>`).join('')}</div></div>
      <p class="muted small" style="margin:0">Ohne Techniker geht der Auftrag zurück auf „In Planung“ und ist in keiner App mehr zu sehen.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Speichern</button></div>
    </form>`);
}
function planenModal(aid, datum, techId){
  UI.doppelOk = null;
  const a1 = by(S.anlagen, aid), o1 = a1 && by(S.objekte, a1.objektId);
  openModal(`<h2>Auftrag planen</h2>
    <form data-form="planen" style="display:grid;gap:12px">
      <div class="pspalten"><div>
      <div class="f psuche"><label for="pas">Objekt / Anlage</label><input id="pas" type="search" autocomplete="off" placeholder="Suchen: W-Nummer, Objekt, Kunde oder Ort" value="${o1 ? h(pAnzeige(a1, o1)) : ''}" role="combobox" aria-expanded="false" aria-controls="pliste"><input type="hidden" id="pa" name="anlage" value="${a1 ? a1.id : ''}"><div class="pliste" id="pliste" role="listbox" hidden></div></div>
      <div class="fgrid"><label class="f" for="pdt">Datum<input id="pdt" type="text" inputmode="numeric" autocomplete="off" placeholder="TT.MM.JJJJ" value="${fmt(datum || iso(TODAY))}"><input id="pd" name="datum" type="hidden" value="${datum || iso(TODAY)}"></label>
        <div class="f puhr-feld"><label for="pz">Uhrzeit</label><input id="pz" name="zeit" type="text" inputmode="numeric" autocomplete="off" placeholder="--:--"><button type="button" class="puhr-knopf" data-uhr aria-label="Uhrzeit auswählen" aria-expanded="false"><svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></svg></button><div class="puhr" id="puhr" hidden></div></div></div>
      <div class="pkal" id="pkal"></div>
      </div><div>
      ${kontaktFelder(...(() => { const a0 = by(S.anlagen, aid); const kt = (a0 && a0.kontakt) || {}; return [kt.name, kt.tel]; })(), aid)}
      <div class="f">Techniker<div class="checks">${appUsers().map(t => `<label><input type="checkbox" name="tech" value="${t.id}" ${t.id===techId?'checked':''}>${h(t.name)}</label>`).join('')}</div></div>
      <label class="f" for="pu">Umfang<select id="pu" name="umfang"><option value="ganz">Ganze Anlage</option><option value="faellig">Nur fällige Komponenten</option><option value="gruppen">Gruppen auswählen</option></select></label>
      <div class="f" id="pgw" hidden></div>
      <div class="checks"><label><input type="checkbox" name="frei" checked>Direkt an die Techniker freigeben</label></div>
      </div></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Auftrag anlegen</button></div>
    </form>`, () => {
      modal.querySelector('.mbox').classList.add('gross');
      const pd = document.getElementById('pd'), pdt = document.getElementById('pdt'), pz = document.getElementById('pz'), d0 = new Date((pd.value || iso(TODAY))+'T00:00');
      UI.pkMonat = new Date(d0.getFullYear(), d0.getMonth(), 1);
      pdt.addEventListener('input', () => { pd.value = datumLesen(pdt.value); if(pd.value){ const d = new Date(pd.value+'T00:00'); UI.pkMonat = new Date(d.getFullYear(), d.getMonth(), 1); } pkalZeichnen(); });
      pdt.addEventListener('blur', () => { if(pd.value) pdt.value = fmt(pd.value); });
      pz.addEventListener('blur', () => { const z = zeitLesen(pz.value); if(z!==null) pz.value = z; });
      pz.addEventListener('input', () => puhrZeichnen());
      pkalZeichnen(); pgwFuellen(); psucheStarten();
      if(!a1) document.getElementById('pas').focus();
    });
}
/* Suchfeld für Objekt / Anlage im Fenster „Auftrag planen“ */
const pName = o => [o.nr, o.name].filter(Boolean).join(' ');
// Mit Anlagenname, wenn das Objekt mehrere aktive Anlagen hat
const pAnzeige = (a, o) => pName(o) + (a.name && S.anlagen.filter(x => x.objektId===o.id && !x.stillgelegt).length > 1 ? ' · ' + a.name : '');
function psucheTreffer(text){
  const w = String(text||'').toLowerCase().split(/\s+/).filter(Boolean), l = [];
  S.anlagen.forEach(a => { if(a.stillgelegt) return; const o = by(S.objekte, a.objektId); if(!o) return; const k = by(S.kunden, o.kundeId) || {};
    const heu = [o.nr, o.name, k.nr, k.name, o.adresse, o.ort].join(' ').toLowerCase();
    if(w.every(x => heu.includes(x))) l.push({a, o, k}); });
  return l.sort((x, y) => String(x.o.nr).localeCompare(String(y.o.nr), 'de', {numeric:true}));
}
function psucheStarten(){
  const ein = document.getElementById('pas'), pa = document.getElementById('pa'), liste = document.getElementById('pliste'); if(!ein) return;
  let treffer = [], akt = -1;
  const zeigen = () => {
    const alle = !ein.value.trim() || ein.value===ein.dataset.gewaehlt;
    treffer = psucheTreffer(alle ? '' : ein.value).slice(0, 60); akt = treffer.findIndex(t => t.a.id===pa.value);
    const mehr = new Set(S.anlagen.filter(a => !a.stillgelegt).map(a => a.objektId).filter((id, i, l) => l.indexOf(id)!==i));
    liste.innerHTML = treffer.length ? treffer.map((t, i) => { const off = S.auftraege.find(A => A.anlageId===t.a.id && isOpen(A));
      return `<button type="button" role="option" data-pwahl="${i}" class="${i===akt?'akt':''}">${h(pName(t.o))}${mehr.has(t.o.id) && t.a.name ? ` · ${h(t.a.name)}` : ''}<small>${h([t.k.name, t.o.ort].filter(Boolean).join(' · '))}${off ? ` · <b style="color:var(--warn)">offener Auftrag ${h(off.nr)}</b>` : ''}</small></button>`; }).join('') : '<div class="leer">Nichts gefunden</div>';
    liste.hidden = false; ein.setAttribute('aria-expanded', 'true');
    const b = liste.querySelector('.akt'); b && b.scrollIntoView({block:'nearest'});
  };
  const zu = () => { liste.hidden = true; ein.setAttribute('aria-expanded', 'false'); };
  const waehlen = i => { const t = treffer[i]; if(!t) return; pa.value = t.a.id; ein.value = ein.dataset.gewaehlt = pAnzeige(t.a, t.o); zu(); pa.dispatchEvent(new Event('change', {bubbles:true})); };
  ein.dataset.gewaehlt = ein.value;
  ein.addEventListener('focus', () => { ein.select(); zeigen(); });
  ein.addEventListener('input', zeigen);
  ein.addEventListener('click', () => { if(liste.hidden) zeigen(); });
  ein.addEventListener('keydown', e => {
    if(e.key==='ArrowDown' || e.key==='ArrowUp'){ e.preventDefault(); if(liste.hidden) return zeigen(); akt = Math.max(0, Math.min(treffer.length-1, akt + (e.key==='ArrowDown' ? 1 : -1)));
      liste.querySelectorAll('button').forEach((b, i) => b.classList.toggle('akt', i===akt)); const b = liste.querySelector('.akt'); b && b.scrollIntoView({block:'nearest'}); }
    else if(e.key==='Enter'){ e.preventDefault(); if(!liste.hidden) waehlen(akt >= 0 ? akt : 0); }
    else if(e.key==='Escape' && !liste.hidden){ e.preventDefault(); e.stopPropagation(); zu(); ein.value = ein.dataset.gewaehlt || ''; }
  });
  ein.addEventListener('blur', () => setTimeout(() => { if(!liste.contains(document.activeElement)){ zu(); ein.value = ein.dataset.gewaehlt || ''; } }, 150));
  liste.addEventListener('mousedown', e => e.preventDefault());
  liste.addEventListener('click', e => { const b = e.target.closest('[data-pwahl]'); if(b) waehlen(+b.dataset.pwahl); });
}
/* Monatskalender zum Anklicken im Fenster „Auftrag planen“ */
function pkalZeichnen(){
  const box = document.getElementById('pkal'), pd = document.getElementById('pd'); if(!box || !pd) return;
  const m = UI.pkMonat, jahr = m.getFullYear(), mon = m.getMonth(), erster = (new Date(jahr, mon, 1).getDay()+6)%7, tage = new Date(jahr, mon+1, 0).getDate();
  const zellen = [];
  for(let i = 0; i < erster; i++) zellen.push('<span></span>');
  for(let t = 1; t <= tage; t++){
    const d = new Date(jahr, mon, t), w = iso(d), wt = d.getDay();
    const kl = ['pkal-tag', (wt===0||wt===6) && 'we', d < TODAY && 'alt', w===iso(TODAY) && 'heute', w===pd.value && 'sel'].filter(Boolean).join(' ');
    zellen.push(`<button type="button" class="${kl}" data-kal="${w}" aria-label="${d.toLocaleDateString('de-DE',{weekday:'long',day:'numeric',month:'long'})}">${t}</button>`);
  }
  box.innerHTML = `<div class="pkal-kopf"><button type="button" data-kalm="-1" aria-label="Monat zurück">‹</button><b>${m.toLocaleDateString('de-DE',{month:'long',year:'numeric'})}</b><button type="button" data-kalm="1" aria-label="Monat vor">›</button></div>
    <div class="pkal-grid">${['Mo','Di','Mi','Do','Fr','Sa','So'].map(x => `<span class="pkal-wt">${x}</span>`).join('')}${zellen.join('')}</div>`;
}
/* Eingetipptes Datum „8.11.26“ oder „08.11.2026“ → 2026-11-08; ungültig → '' */
function datumLesen(t){
  const m = String(t||'').trim().match(/^(\d{1,2})\.(\d{1,2})\.(\d{2}|\d{4})$/); if(!m) return '';
  const j = m[3].length===2 ? 2000 + +m[3] : +m[3], d = new Date(j, m[2]-1, +m[1]);
  return d.getDate()===+m[1] && d.getMonth()===m[2]-1 ? iso(d) : '';
}
/* Eingetippte Uhrzeit „8“, „830“, „8:30“, „8.30“ → „08:30“; leer → ''; ungültig → null */
function zeitLesen(t){
  t = String(t||'').trim(); if(!t) return '';
  const m = t.match(/^(\d{1,2})(?:[:.,]?(\d{2}))?$/); if(!m) return null;
  const hh = +m[1], mm = +(m[2]||0); if(hh>23 || mm>59) return null;
  return pad(hh)+':'+pad(mm);
}
/* Eigene Uhrzeit-Auswahl: erst Stunde, dann Minute */
function puhrZeichnen(){
  const box = document.getElementById('puhr'), pz = document.getElementById('pz'); if(!box || !pz || box.hidden) return;
  const z = zeitLesen(pz.value) || '', hh = z ? +z.slice(0,2) : -1, mm = z ? +z.slice(3) : -1;
  const std = []; for(let i = 6; i <= 20; i++) std.push(i);
  box.innerHTML = `<small>Stunde</small><div class="puhr-grid">${std.map(i => `<button type="button" data-uhrh="${i}" class="${i===hh?'sel':''}">${pad(i)}</button>`).join('')}</div>
    <small>Minute</small><div class="puhr-grid min">${[0,15,30,45].map(i => `<button type="button" data-uhrm="${i}" class="${i===mm?'sel':''}">:${pad(i)}</button>`).join('')}</div>
    <div class="puhr-fuss"><button type="button" data-uhrleer>Keine Uhrzeit</button><button type="button" data-uhrzu>Fertig</button></div>`;
}
function puhrAuf(auf){
  const box = document.getElementById('puhr'), k = document.querySelector('[data-uhr]'); if(!box) return;
  box.hidden = !auf; k && k.setAttribute('aria-expanded', auf ? 'true' : 'false'); puhrZeichnen();
}
modal.addEventListener('click', e => {
  const pz = document.getElementById('pz'), box = document.getElementById('puhr');
  if(pz && box){
    const z = zeitLesen(pz.value) || '';
    if(e.target.closest('[data-uhr]')){ puhrAuf(box.hidden); return; }
    const uh = e.target.closest('[data-uhrh]'), um = e.target.closest('[data-uhrm]');
    if(uh){ pz.value = pad(+uh.dataset.uhrh)+':'+(z ? z.slice(3) : '00'); puhrZeichnen(); return; }
    if(um){ pz.value = (z ? z.slice(0,2) : '08')+':'+pad(+um.dataset.uhrm); puhrAuf(false); return; }
    if(e.target.closest('[data-uhrleer]')){ pz.value = ''; puhrAuf(false); return; }
    if(e.target.closest('[data-uhrzu]')){ puhrAuf(false); return; }
    if(!box.hidden && !e.target.closest('.puhr-feld')) puhrAuf(false);
  }
  const tag = e.target.closest('[data-kal]'), mb = e.target.closest('[data-kalm]');
  if(tag){ const pd = document.getElementById('pd'), pdt = document.getElementById('pdt'); if(pd){ pd.value = tag.dataset.kal; if(pdt) pdt.value = fmt(pd.value); pkalZeichnen(); } }
  else if(mb){ const m = UI.pkMonat; UI.pkMonat = new Date(m.getFullYear(), m.getMonth() + +mb.dataset.kalm, 1); pkalZeichnen(); }
});
/* Bei Umfang „Gruppen auswählen“: Gruppen der gewählten Anlage zum Anhaken */
function pgwFuellen(){
  const box = document.getElementById('pgw'), pa = document.getElementById('pa'), pu = document.getElementById('pu'); if(!box || !pa || !pu) return;
  box.hidden = pu.value!=='gruppen';
  if(box.hidden) return;
  const ks = kompsOf(pa.value), gruppen = [...new Set(ks.map(c => c.gruppe))].sort((x,y) => x-y);
  box.innerHTML = gruppen.length ? `Gruppen<div class="checks">${gruppen.map(g => { const l = ks.filter(c => c.gruppe===g), fl = l.filter(c => ['bad','warn'].includes(st(c).cls)).length;
    return `<label><input type="checkbox" name="gruppe" value="${g}">${g} ${gname(g)} (${l.length}${fl ? `, davon ${fl} fällig` : ''})</label>`; }).join('')}</div>` : `<span class="muted small">Diese Anlage hat noch keine Komponenten.</span>`;
}
const umfangKomps = (aid, umfang, gruppen) => kompsOf(aid).filter(c => umfang==='ganz' || (umfang==='gruppen' ? (gruppen||[]).includes(c.gruppe) : (['bad','warn'].includes(st(c).cls) || !c.letzte)));
function auftragNeu({aid, datum, zeit, techs, frei, umfang, gruppen, ansp, tel}){
  const ks = umfangKomps(aid, umfang, gruppen);
  const A = {id:uid(), nr:'A-'+(S.nextAuftrag++), anlageId:aid, datum, zeit:zeit||'', techIds:techs, status: techs.length && frei ? 'geplant' : 'planung', umfang, gruppen:umfang==='gruppen' ? gruppen : undefined, kompIds:ks.map(c => c.id), pr:{}, bem:'', kunde:'', sigTech:null, sigKunde:null, ansp:ansp||'', tel:tel||''};
  kontaktMerken(A); S.auftraege.push(A);
  return A;
}
const umfangText = A => A.umfang==='ganz' ? 'Ganze Anlage' : A.umfang==='gruppen' ? 'Gruppen '+(A.gruppen||[]).join(', ') : 'Nur fällige Komponenten';
/* Adresse: im Formular vier Felder, gespeichert weiter als „Straße Hausnummer“ und „PLZ Ort“ */
function adrTeilen(adresse, ort){
  const a = String(adresse||'').trim(), m = a.match(/^(.*?)[\s,]+(\d+\s*[a-zA-Z]?(?:\s*[-/+]\s*\d+\s*[a-zA-Z]?)?)$/), o = String(ort||'').trim(), n = o.match(/^(\d{4,5})\s+(.*)$/);
  return {strasse:m ? m[1] : a, hausnr:m ? m[2] : '', plz:n ? n[1] : (/^\d{4,5}$/.test(o) ? o : ''), ortname:n ? n[2] : (/^\d{4,5}$/.test(o) ? '' : o)};
}
const adrFelder = (adresse, ort) => { const t = adrTeilen(adresse, ort); return `<div class="adrgrid">
    <label class="f adr-str" for="adrS">Straße<input id="adrS" name="strasse" value="${h(t.strasse)}" placeholder="z. B. Alte Bundesstraße" autocomplete="off"></label>
    <label class="f" for="adrH">Hausnummer<input id="adrH" name="hausnr" value="${h(t.hausnr)}" placeholder="z. B. 21" autocomplete="off"></label>
    <label class="f" for="adrP">Postleitzahl<input id="adrP" name="plz" value="${h(t.plz)}" inputmode="numeric" placeholder="z. B. 76846" autocomplete="off"></label>
    <label class="f adr-ort" for="adrO">Ort<input id="adrO" name="ortname" value="${h(t.ortname)}" placeholder="z. B. Hauenstein" autocomplete="off"></label></div>`; };
/* Hinweis, woher die Angaben in KWP stehen (Wartungswesen) */
const kwpHinweis = art => `<p class="muted small" style="margin:0">${art==='kunde'
  ? '<b>Aus KWP:</b> Primäre Rechnungsadresse, vorne das Adr-Kürzel, dann Name und Adresse.'
  : '<b>Aus KWP:</b> Anlagennr. = Wartungsnummer, Bezeichnung = Objektname, Adresse aus dem Link neben der Anlagennr.'}</p>`;
const adrLesen = f => { const w = k => String(f.get(k)||'').trim(); return {adresse:[w('strasse'), w('hausnr')].filter(Boolean).join(' '), ort:[w('plz'), w('ortname')].filter(Boolean).join(' ')}; };
function kundeModal(k){
  UI.kEditId = k ? k.id : null;
  openModal(`<h2>${k ? 'Kunde bearbeiten' : 'Kunde anlegen'}</h2>
    <form data-form="neukunde" style="display:grid;gap:12px">
      ${kwpHinweis('kunde')}
      <div class="fgrid"><label class="f" for="mkn">Adr-Kürzel<input id="mkn" name="knr" required value="${h(k ? k.nr : '')}" placeholder="z. B. STADT LUDWIGSHAFEN1" autocomplete="off"></label>
        <label class="f" for="mkname">Name<input id="mkname" name="kname" required value="${h(k ? k.name : '')}" autocomplete="off"></label></div>
      ${adrFelder(k && k.adresse, k && k.ort)}
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">${k ? 'Speichern' : 'Kunde anlegen'}</button></div>
    </form>`);
}
const neuKundeModal = () => kundeModal(null);
function neuObjektModal(kid){
  if(kid) UI.neuK = kid;
  openModal(`<h2>Objekt anlegen</h2>
    <form data-form="neuobjekt" style="display:grid;gap:12px">
      <label class="f" for="mk">Kunde<select id="mk" name="k">${S.kunden.slice().sort((x,y) => cmpDe(kName(x), kName(y))).map(k => `<option value="${k.id}" ${UI.neuK===k.id ? 'selected' : ''}>${h(k.nr+' '+k.name)}</option>`).join('')}</select></label>
      ${kwpHinweis('objekt')}
      <div class="fgrid"><label class="f" for="mon">Wartungsnummer<input id="mon" name="onr" required placeholder="z. B. W26-0413" autocomplete="off" autofocus></label>
        <label class="f" for="mona">Objektname<input id="mona" name="oname" required placeholder="z. B. Grundschule Langgewann" autocomplete="off"></label></div>
      ${adrFelder('', '')}
      <p class="muted small" style="margin:0">Ohne Angabe wird die Adresse des Kunden übernommen.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Anlegen</button></div>
    </form>`);
}
function objektModal(o){
  UI.oEditId = o.id;
  openModal(`<h2>Objekt bearbeiten</h2>
    <form data-form="objektedit" style="display:grid;gap:12px">
      ${kwpHinweis('objekt')}
      <div class="fgrid"><label class="f" for="mon">Wartungsnummer<input id="mon" name="onr" required value="${h(o.nr)}" autocomplete="off"></label>
        <label class="f" for="mona">Objektname<input id="mona" name="oname" required value="${h(o.name)}" autocomplete="off"></label></div>
      ${adrFelder(o.adresse, o.ort)}
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Speichern</button></div>
    </form>`);
}

