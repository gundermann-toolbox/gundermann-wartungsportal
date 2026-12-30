/* ---------- Büro: Kunden & Anlagen ---------- */
const kName = k => (k.name || k.nr || '').trim();
const ersterBuchstabe = k => { const c = kName(k).charAt(0).toUpperCase().replace(/[ÄÖÜ]/, x => ({Ä:'A',Ö:'O',Ü:'U'}[x])); return /[A-Z]/.test(c) ? c : '#'; };
function buchstaben(){ return [...new Set(S.kunden.map(ersterBuchstabe))].sort(); }
const cmpDe = (x,y) => String(x||'').localeCompare(String(y||''), 'de', {numeric:true, sensitivity:'base'});
const rankSt = {bad:0, warn:1, '':2, ok:3};
const anlagenVon = k => S.objekte.filter(o => o.kundeId===k.id).flatMap(o => S.anlagen.filter(a => a.objektId===o.id).map(a => ({o, a})));
const naechsteVon = aids => aids.filter(id => !istStill(id)).flatMap(id => kompsOf(id).map(nextDue)).filter(Boolean).sort()[0] || '';
function stVon(aids){
  const s = aids.map(anlSt).sort((a,b) => rankSt[a.cls]-rankSt[b.cls])[0];
  return s || {cls:'', label:'Keine Anlage'};
}
function vKunden(){
  const modus = UI.km || 'kunden';
  const sorts = modus==='kunden' ? [['name','Name'],['nummer','Adr-Kürzel'],['faellig','Fälligkeit']] : [['nummer','Wartungsnummer'],['name','Name'],['faellig','Fälligkeit']];
  if(!sorts.some(([v]) => v===UI.ks)) UI.ks = sorts[0][0];
  return `
  <div class="head"><div><h1>Kunden & Anlagen</h1><p class="sub">${S.kunden.length} Kunden · ${S.objekte.length} Objekte · ${S.komponenten.filter(c => !c.entfernt).length} Komponenten</p></div>
    <div class="row"><button class="btn" data-act="neuobjekt">Objekt anlegen</button><button class="btn pri" data-act="neukunde">${ico('plus')} Kunde anlegen</button></div></div>
  <section class="panel">
    <div class="row" style="justify-content:space-between;gap:12px">
      <div class="modes" role="group" aria-label="Ansicht">${[['kunden','Kunden'],['objekte','Objekte']].map(([v,l]) => `<button data-act="kmodus" data-v="${v}" class="${modus===v?'on':''}" aria-pressed="${modus===v}">${l}</button>`).join('')}</div>
      <input id="q" type="search" placeholder="${modus==='kunden' ? 'Suchen: Adr-Kürzel, Name oder Ort' : 'Suchen: Wartungsnummer (z. B. W26-0603), Name oder Ort'}" value="${h(UI.q)}" data-in="q" style="flex:1 1 280px">
    </div>
    <div class="row" style="justify-content:space-between;gap:8px">
      <div class="chips" aria-label="Anfangsbuchstabe">${['', ...buchstaben()].map(b => `<button class="chip ${(UI.kb||'')===b?'on':''}" data-act="kbuch" data-v="${b}" style="min-width:34px;padding-inline:8px">${b || 'Alle'}</button>`).join('')}</div>
      <label class="f" style="display:flex;align-items:center;gap:8px" for="ksort">Sortieren<select id="ksort" data-in="ksort" style="width:auto">${sorts.map(([v,l]) => `<option value="${v}" ${UI.ks===v?'selected':''}>${l}</option>`).join('')}</select></label>
    </div>
    <div id="alist">${kundenList()}</div>
  </section>`;
}
function kundenList(){
  const q = UI.q.trim().toLowerCase(), buch = UI.kb || '', sort = UI.ks || 'name';
  const faelligSort = (x,y) => rankSt[x.s.cls]-rankSt[y.s.cls] || cmpDe(x.next||'9999', y.next||'9999');
  const faelligZelle = r => `<td>${pill(r.s.cls, r.s.label)}${r.next ? `<span class="t2">${fmt(r.next)}</span>` : ''}</td>`;
  if((UI.km || 'kunden')==='kunden'){
    let rows = S.kunden.map(k => ({k, an:anlagenVon(k)}));
    if(buch) rows = rows.filter(r => ersterBuchstabe(r.k)===buch);
    if(q) rows = rows.filter(r => [r.k.nr, r.k.name, r.k.adresse, r.k.ort, ...r.an.flatMap(x => [x.o.nr, x.o.name, x.o.ort])].join(' ').toLowerCase().includes(q));
    rows = rows.map(r => { const aids = r.an.map(x => x.a.id); return {...r, s:stVon(aids), n:aids.reduce((s,id) => s + kompsOf(id).length, 0), next:naechsteVon(aids)}; });
    if(!rows.length) return `<div class="empty">Keine Kunden${UI.q ? ` für „${h(UI.q)}“` : ''}.</div>`;
    rows.sort(sort==='nummer' ? (x,y) => cmpDe(x.k.nr, y.k.nr) : sort==='faellig' ? faelligSort : (x,y) => cmpDe(kName(x.k), kName(y.k)));
    return `<div class="muted small">${rows.length} ${rows.length===1 ? 'Kunde' : 'Kunden'}</div>
      <div class="tbl-wrap"><table><thead><tr><th>Adr-Kürzel</th><th>Kunde</th><th>Adresse</th><th style="text-align:right">Objekte</th><th style="text-align:right">Komp.</th><th>Fälligkeit</th></tr></thead><tbody>
      ${rows.map(r => `<tr class="click" data-act="kunde" data-id="${r.k.id}">
        <td class="mono" style="white-space:nowrap">${h(r.k.nr)}</td>
        <td><b style="font-weight:600">${h(kName(r.k))}</b></td>
        <td>${h(r.k.adresse)}<span class="t2">${h(r.k.ort)}</span></td>
        <td class="mono" style="text-align:right">${r.an.length}</td>
        <td class="mono" style="text-align:right">${r.n}</td>
        ${faelligZelle(r)}</tr>`).join('')}</tbody></table></div>`;
  }
  let rows = [];
  S.kunden.forEach(k => {
    if(buch && ersterBuchstabe(k)!==buch) return;
    anlagenVon(k).forEach(({o,a}) => {
      if(q && ![k.nr, k.name, o.nr, o.name, o.adresse, o.ort].join(' ').toLowerCase().includes(q)) return;
      rows.push({k, o, a, s:anlSt(a.id), n:kompsOf(a.id).length, next:naechsteVon([a.id])});
    });
  });
  if(!rows.length) return `<div class="empty">Keine Objekte${UI.q ? ` für „${h(UI.q)}“` : ''}.</div>`;
  rows.sort(sort==='name' ? (x,y) => cmpDe(x.o.name, y.o.name) : sort==='faellig' ? faelligSort : (x,y) => cmpDe(x.o.nr||'~', y.o.nr||'~'));
  return `<div class="muted small">${rows.length} ${rows.length===1 ? 'Objekt' : 'Objekte'}</div>
    <div class="tbl-wrap"><table><thead><tr><th>Wartungs-Nr.</th><th>Objekt</th><th>Adresse</th><th style="text-align:right">Komp.</th><th>Fälligkeit</th></tr></thead><tbody>
    ${rows.map(r => `<tr class="click" data-act="anlage" data-id="${r.a.id}">
      <td class="mono" style="white-space:nowrap">${h(r.o.nr || '–')}</td>
      <td><b style="font-weight:600">${h(r.o.name)}</b><span class="t2">${h(kName(r.k))}</span></td>
      <td>${h(r.o.adresse)}<span class="t2">${h(r.o.ort)}</span></td>
      <td class="mono" style="text-align:right">${r.n}</td>
      ${faelligZelle(r)}</tr>`).join('')}</tbody></table></div>`;
}
function pdfItem(b){
  const A = by(S.auftraege, b.auftragId); if(!A) return '';
  const {o} = ctx(A.anlageId);
  return `<button class="pdf ${b.ersetzt ? 'ersetzt' : ''}" data-act="bfassung" data-id="${b.id}"><i>PDF</i><span><b>${h(b.datei)}</b>${b.ersetzt ? ' '+pill('','ersetzt') : b.fassung ? ' '+pill('warn','Korrektur '+b.fassung) : ''}<span class="muted small" style="display:block">${fmt(b.erstellt)} · ${h(o.name)} · ${h(techNames(A.techIds))}</span></span></button>`;
}
function vKunde(){
  const k = by(S.kunden, UI.kunde); if(!k) return vKunden();
  const an = anlagenVon(k), aids = new Set(an.map(x => x.a.id));
  const offeneSt = S.stoerungen.filter(x => x.status==='offen' && aids.has((by(S.komponenten, x.kompId)||{}).anlageId)).length;
  return `
  <button class="back" data-act="go" data-v="kunden">← Alle Kunden</button>
  <div class="head"><div><div class="eyebrow">Kunde · <span class="code">${h(k.nr)}</span></div><h1>${h(kName(k))}</h1><p class="sub">${h([k.adresse, k.ort].filter(Boolean).join(', '))}</p></div>
    <div class="row"><button class="btn pri" data-act="neuobjekt" data-k="${k.id}">Objekt anlegen</button><button class="btn" data-act="kundeedit" data-id="${k.id}">Kunde bearbeiten</button><span class="gefahr"><button class="btn danger" data-act="kundedel" data-id="${k.id}">Kunde löschen</button></span></div></div>
  <section class="panel"><div class="facts">
    <div><span>Adr-Kürzel</span><span class="mono">${h(k.nr)}</span></div>
    <div><span>Objekte</span>${an.length}</div>
    <div><span>Nächste Fälligkeit</span>${fmt(naechsteVon([...aids]))}</div>
    <div><span>Offene Störungen</span>${offeneSt ? `<span class="pill bad">${offeneSt}</span>` : '–'}</div>
  </div></section>
  <section class="panel"><h2>Objekte</h2>
    <div class="tbl-wrap"><table><thead><tr><th>Wartungs-Nr.</th><th>Objekt</th><th>Adresse</th><th style="text-align:right">Komp.</th><th>Fälligkeit</th><th></th></tr></thead><tbody>
    ${an.sort((x,y) => cmpDe(x.o.nr, y.o.nr)).map(({o,a}) => { const s = anlSt(a.id), oa = offenerAuftrag(a.id), nx = naechsteVon([a.id]); return `<tr class="click" data-act="anlage" data-id="${a.id}">
      <td class="mono" style="white-space:nowrap">${h(o.nr || '–')}</td>
      <td><b style="font-weight:600">${h(o.name)}</b>${an.filter(x => x.o===o).length > 1 ? `<span class="t2">${h(a.name)}</span>` : ''}</td>
      <td>${h(o.adresse)}<span class="t2">${h(o.ort)}</span></td>
      <td class="mono" style="text-align:right">${kompsOf(a.id).length}</td>
      <td>${pill(s.cls, s.label)}${nx ? `<span class="t2">${fmt(nx)}</span>` : ''}</td>
      <td>${oa ? statusPill(oa.status) : a.stillgelegt ? '' : `<button class="btn sm" data-act="planen" data-a="${a.id}">Planen</button>`}</td></tr>`; }).join('')}
    ${an.length ? '' : `<tr><td colspan="6"><div class="empty">Noch kein Objekt. Über „Objekt anlegen“ das erste hinzufügen.</div></td></tr>`}
    </tbody></table></div></section>`;
}
function vAnlage(){
  const aid = UI.anlage, {a,o,k} = ctx(aid); if(!a) return vKunden();
  const ks = kompsOf(aid);
  const auftr = S.auftraege.filter(x => x.anlageId===aid).sort((x,y) => x.datum < y.datum ? 1 : -1);
  const ber = S.berichte.filter(b => auftr.some(x => x.id===b.auftragId)).sort((x,y) => x.erstellt < y.erstellt ? 1 : -1);
  const next = a.stillgelegt ? null : ks.map(nextDue).filter(Boolean).sort()[0];
  const offen = offenerAuftrag(aid);
  const zaehl = c => ks.filter(x => st(x).cls===c).length;
  const kOffen = UI.kOpen !== false || UI.addK;
  let lastG = 0;
  return `
  <button class="back" data-act="kunde" data-id="${k.id}">← ${h(kName(k))}</button>
  <div class="head"><div><div class="eyebrow">${h(kName(k))} · Anlage ${h(a.name)}</div><h1><span class="mono">${h(o.nr)}</span>${h(o.name)}</h1></div>
    <div class="row">${offen ? `<button class="btn pri" data-act="auftrag" data-id="${offen.id}">Auftrag ${offen.nr} öffnen</button>` : a.stillgelegt ? '' : `<button class="btn pri" data-act="planen" data-a="${aid}">Auftrag planen</button>`}
      <button class="btn" data-act="objektedit" data-id="${o.id}">Objekt bearbeiten</button>
      <span class="gefahr">${a.stillgelegt ? '' : `<button class="btn danger" data-act="stilllegen" data-a="${aid}">Wartungsvertrag stilllegen</button>`}
      <button class="btn danger" data-act="objektdel" data-id="${o.id}">Objekt löschen</button></span></div></div>
  ${a.stillgelegt ? `<section class="panel" style="border-color:var(--warn)"><div class="panel-h"><h2>Wartungsvertrag stillgelegt</h2>${pill('warn','Stillgelegt')}</div>
    <p style="margin:0">Seit ${fmt(a.stillgelegt.am)}${a.stillgelegt.grund ? ` · ${h(a.stillgelegt.grund)}` : ''} · eingetragen von ${h(a.stillgelegt.von)}. Die Anlage zählt nicht mehr bei Fälligkeiten, erscheint nicht auf der Karte und kann nicht geplant werden. Berichte, Dateien und Störungen bleiben erhalten.</p>
    <div><button class="btn" data-act="stillauf" data-a="${aid}">Wieder aktivieren</button></div></section>` : ''}
  <section class="panel"><div class="facts">
    <div><span>Kunde</span><span class="code">${h(k.nr)}</span><br>${h(k.name)}<br>${h([k.adresse,k.ort].filter(Boolean).join(', '))}</div>
    <div><span>Objekt</span>${h(o.adresse)}<br>${h(o.ort)}</div>
    <div><span>Nächste Fälligkeit</span>${fmt(next)}</div>
    ${rmFakt(aid)}
    <div><span>Ansprechpartner vor Ort</span>${a.kontakt && (a.kontakt.name || a.kontakt.tel) ? [h(a.kontakt.name||''), a.kontakt.tel ? telLink(a.kontakt.tel) : ''].filter(Boolean).join(' · ') : '<span class="muted">nicht angegeben</span>'}
      <br><button class="btn sm ghost" data-act="kontaktedit" data-a="${aid}" style="margin-top:4px">${a.kontakt && a.kontakt.name ? 'Ändern' : 'Eintragen'}</button></div>
    <div><span>Hinweise für den Techniker</span>${h(a.hinweis || '–')}</div>
    ${a.techName ? `<div><span>Techniker laut Foxtag</span>${h(a.techName)}</div>` : ''}
  </div></section>
  ${imPanel(aid, ks.length)}
  ${stoerPanel(aid)}
  <div class="grid2">
    <section class="panel"><h2>Aufträge</h2>${auftragTable(auftr, true)}</section>
    <section class="panel"><h2>Berichte (Kundenordner)</h2>${ber.length ? `<div class="alist">${ber.map(pdfItem).join('')}</div>` : `<div class="empty">Noch keine Berichte zu dieser Anlage.</div>`}</section>
  </div>
  <div class="grid2">${dateiPanel(a)}${notizPanel(a)}</div>
  <details class="panel kdet" id="kdetails" ${kOffen ? 'open' : ''}>
    <summary><h2>Komponenten <span class="muted" style="font-weight:500">(${ks.length})</span></h2>
      <span class="row">${zaehl('bad') ? `<span class="pill bad">${zaehl('bad')} überfällig</span>` : ''}${zaehl('warn') ? `<span class="pill warn">${zaehl('warn')} fällig</span>` : ''}<span class="muted small kdet-hint"></span></span></summary>
    <div style="display:grid;gap:12px;margin-top:12px">
    <div class="row" style="justify-content:flex-end">
      ${imKnoepfe(aid, 'btn sm')}
      <label class="btn sm upl" title="In Foxtag: Anlage → Komponenten → Import/Export → Komponenten exportieren">Aus Foxtag importieren<input type="file" accept=".xlsx,.csv" data-kimport="${aid}"></label>
    </div>
    <div class="tbl-wrap"><table>
      <thead><tr><th>Nummer</th><th>Typ</th><th>Details</th><th>Fälligkeit</th><th></th></tr></thead>
      <tbody>${[...new Set([...alleGruppen().filter(g => g > 0), ...ks.map(c => c.gruppe)])].sort((x,y) => x-y).map(g => { const inG = ks.filter(c => c.gruppe===g), offen = UI.addK && UI.addG===g;
        return `<tr class="grp"><td colspan="5"><div class="row" style="justify-content:space-between"><span>Gruppe ${g} · ${gname(g)} <span class="muted small" style="font-weight:400">(${inG.length})</span></span>
            <button class="btn sm" data-act="kadd" data-g="${g}">${offen ? 'Schließen' : ico('plus')+' Komponente hinzufügen'}</button></div></td></tr>
          ${offen ? `<tr class="kform"><td colspan="5"><form class="fgrid inset" data-form="addk"><input type="hidden" name="gruppe" value="${g}">
            <label class="f" for="nkt">Komponenten-Typ<select id="nkt" name="typ">${kwTypen(g).map(t => `<option value="${t.id}">${h(typLabel(t))}</option>`).join('')}</select></label>
            <div style="grid-column:1/-1">${kFormFelder(null, g, aid, 'nk_')}</div>
            <button class="btn pri" type="submit">Komponente anlegen</button></form></td></tr>` : ''}
          ${inG.length ? inG.map(c => { const s = st(c), t = typOf(c), e = ersatz(c), so = stoerOffen(c.id).length; return `<tr class="${kSub(c)}">
        <td class="mono">${kNr(c)}</td>
        <td>${h(tname(t))}${tcode(t)}<span class="t2">${t.code ? CODES[t.code][0] : 'alle '+t.intervall+' Monate'}</span></td>
        <td>${h(kText(c))}${c.hinweis ? `<span class="t2" style="color:var(--warn);font-weight:600">Hinweis: ${h(c.hinweis)}</span>` : ''}${c.sn ? `<span class="t2">S/N ${h(c.sn)}</span>` : ''}${c.baujahr ? `<span class="t2">Baujahr ${h(c.baujahr)}</span>` : ''}</td>
        <td>${pill(s.cls,s.label)}<span class="t2">${c.letzte ? fmt(nextDue(c))+' · '+dueText(s) : 'keine Prüfung erfasst'}</span>${e ? `<span class="t2" style="color:var(--bad)">${h(e)}</span>` : ''}${so ? `<span class="t2"><span class="pill bad">${so} Störung${so>1?'en':''}</span></span>` : ''}</td>
        <td><div class="row" style="flex-wrap:nowrap;gap:4px">${c.vorOrt ? `<span class="pill warn" title="${h(c.vorOrt.von)}, ${fmt(c.vorOrt.am)}, Auftrag ${h(c.vorOrt.auftrag)}">vor Ort angelegt</span>` : c.geaendertVorOrt ? `<span class="pill acc" title="${h(c.geaendertVorOrt.von)}, ${fmt(c.geaendertVorOrt.am)}">vor Ort geändert</span>` : ''}<button class="btn sm ikon" data-act="kedit" data-c="${c.id}" title="Komponente bearbeiten" aria-label="Komponente ${kNr(c)} bearbeiten">${STIFT}</button>${c.sub ? '' : `<button class="btn sm" data-act="ksubneu" data-c="${c.id}" aria-label="Unterkomponente zu ${kNr(c)} hinzufügen" title="Unterkomponente hinzufügen">${ico('plus')} Unter</button>`}<button class="btn sm danger" data-act="stoerneu" data-c="${c.id}">Störung</button></div></td>
      </tr>`; }).join('') : (offen ? '' : `<tr class="kleer"><td colspan="5" class="muted small">Noch keine Komponenten in dieser Gruppe.</td></tr>`)}`; }).join('')}</tbody></table></div>
    </div>
  </details>`;
}

/* ---------- Notizen & Dateien je Anlage ---------- */
const fmtSize = b => b < 1024*1024 ? Math.max(1, Math.round(b/1024))+' KB' : (b/1024/1024).toFixed(1).replace('.',',')+' MB';
const dokArt = d => /pdf/i.test(d.type) || /\.pdf$/i.test(d.name) ? 'PDF' : /^image\//.test(d.type) ? 'BILD' : /\.(dwg|dxf)$/i.test(d.name) ? 'PLAN' : /\.(docx?|odt)$/i.test(d.name) ? 'DOC' : /\.(xlsx?|csv|ods)$/i.test(d.name) ? 'XLS' : 'DATEI';
function notizList(a, kurz){
  const list = (a.notizen||[]).slice().sort((x,y) => x.am < y.am ? 1 : -1).slice(0, kurz ? 3 : 999);
  return list.length ? list.map(n => `<div class="card" style="gap:4px;padding:10px 12px">
      <div style="white-space:pre-wrap">${h(n.text)}</div>
      <div class="row small muted" style="justify-content:space-between">${fmt(n.am.slice(0,10))} · ${h(n.von)}${kurz ? '' : `<button class="btn ghost sm danger" data-act="notizdel" data-a="${a.id}" data-id="${n.id}">Löschen</button>`}</div></div>`).join('')
    : `<div class="empty">Noch keine Notizen.</div>`;
}
function notizPanel(a){
  return `<section class="panel"><div class="panel-h"><h2>Notizen</h2><span class="muted small">auch in der Techniker-App sichtbar</span></div>
    <form data-form="notiz" data-a="${a.id}" style="display:grid;gap:8px">
      <label class="f" for="nz-${a.id}">Neue Notiz<textarea id="nz-${a.id}" name="text" required placeholder="z. B. Zugang nur mit Hausmeister, Herr Müller, Tel. im Büro hinterlegt"></textarea></label>
      <button class="btn pri sm" type="submit" style="justify-self:start">Notiz speichern</button></form>
    <div style="display:grid;gap:8px">${notizList(a)}</div></section>`;
}
function dokList(a, inApp){
  const list = (a.dateien||[]).slice().sort((x,y) => x.am < y.am ? 1 : -1);
  return list.length ? `<div class="alist">${list.map(d => `<div class="pdf" style="cursor:default">
      <i style="${dokArt(d)==='PDF' ? '' : 'background:var(--accent)'}">${dokArt(d)}</i>
      <span style="flex:1"><b>${h(d.name)}</b><span class="muted small" style="display:block">${fmtSize(d.size)} · ${fmt(d.am.slice(0,10))} · ${h(d.von)}</span></span>
      <button class="btn sm" data-act="dokopen" data-a="${a.id}" data-id="${d.id}">Öffnen</button>
      ${inApp ? '' : `<button class="btn ghost sm danger" data-act="dokdel" data-a="${a.id}" data-id="${d.id}" aria-label="${h(d.name)} löschen">✕</button>`}
    </div>`).join('')}</div>` : `<div class="empty">${inApp ? 'Keine Dokumente hinterlegt.' : 'Noch keine Dateien. Zum Beispiel Handbücher, Schaltpläne oder Grundrisse hochladen.'}</div>`;
}
function dateiPanel(a){
  return `<section class="panel"><div class="panel-h"><h2>Dateien</h2>
      <label class="btn sm pri upl">Datei hochladen<input type="file" multiple data-dupload="${a.id}"></label></div>
    <p class="muted small" style="margin:0">Handbücher, Pläne, Fotos. Im Prototyp nur in diesem Browser gespeichert, später auf eurem Server. Max. 25 MB je Datei.</p>
    ${dokList(a)}</section>`;
}
async function dateienHochladen(aid, files){
  const a = by(S.anlagen, aid); a.dateien = a.dateien || [];
  let n = 0;
  for(const file of files){
    if(file.size > 25*1024*1024){ toast(`${file.name} ist größer als 25 MB`); continue; }
    const id = 'f'+uid();
    try{ await IDB.set(id, file, 'files'); }catch(e){ toast(`${file.name} konnte nicht gespeichert werden`); continue; }
    a.dateien.push({id, name:file.name, type:file.type||'', size:file.size, am:new Date().toISOString(), von:me().name}); n++;
  }
  await saveNow(); render();
  if(n) toast(n===1 ? 'Datei hochgeladen' : `${n} Dateien hochgeladen`);
}
async function dokOeffnen(aid, id){
  const d = (by(S.anlagen, aid).dateien||[]).find(x => x.id===id); if(!d) return;
  let blob; try{ blob = await IDB.get(id, 'files'); }catch(e){}
  if(!blob){ toast('Datei ist in diesem Browser nicht vorhanden'); return; }
  const url = URL.createObjectURL(blob), art = dokArt(d);
  openModal(`<div class="panel-h"><h2 style="overflow-wrap:anywhere">${h(d.name)}</h2><button class="btn ghost sm" data-close>Schließen</button></div>
    ${art==='BILD' ? `<img src="${url}" alt="${h(d.name)}" style="width:100%;border-radius:8px">` : ''}
    ${art==='PDF' ? `<iframe src="${url}" title="${h(d.name)}" style="width:100%;height:65vh;border:1px solid var(--line);border-radius:8px"></iframe>` : ''}
    <div class="row"><a class="btn pri" href="${url}" target="_blank" rel="noopener" download="${h(d.name)}">In neuem Fenster öffnen</a><span class="muted small">${fmtSize(d.size)}</span></div>`);
  modal.querySelector('.mbox').style.maxWidth = art==='DATEI' ? '' : '900px';
}

/* ---------- Büro: Aufträge ---------- */
function vAuftraege(){
  const F = {offen:isOpen, erledigt:a => a.status==='erledigt', alle:() => true};
  const list = S.auftraege.filter(F[UI.af]).sort((x,y) => (x.datum+x.zeit) < (y.datum+y.zeit) ? -1 : 1);
  if(UI.af!=='offen') list.reverse();
  return `<div class="head"><div><h1>Aufträge</h1><p class="sub">Geplante Aufträge erscheinen sofort in der App der zugeteilten Techniker.</p></div>
    <button class="btn pri" data-act="planen">Auftrag planen</button></div>
  <div class="chips">${[['offen','Offen'],['erledigt','Erledigt'],['alle','Alle']].map(([v,l]) => `<button class="chip ${UI.af===v?'on':''}" data-act="af" data-v="${v}">${l}</button>`).join('')}</div>
  <section class="panel">${auftragTable(list)}</section>`;
}
/* Nachträglich angelegte Komponenten kommen in offene Aufträge ihrer Anlage (passend zum Umfang) */
function nachtragen(neu){
  const nrn = new Set();
  neu.forEach(c => S.auftraege.forEach(A => {
    if(!isOpen(A) || A.korrektur || A.anlageId!==c.anlageId || A.kompIds.includes(c.id)) return;
    if(A.umfang==='gruppen' && !(A.gruppen||[]).includes(c.gruppe)) return;
    A.kompIds.push(c.id); (A.nachtrag = A.nachtrag || {})[c.id] = true; nrn.add(A.nr);
    if(A.status==='laeuft' && A.felder && !A.felder[c.id]) A.felder[c.id] = JSON.parse(JSON.stringify(clOf(c).felder));
  }));
  return nrn.size ? `, auch in Auftrag ${[...nrn].join(', ')} übernommen` : '';
}
/* Abgleich: fehlende Komponenten der Anlage in offene Aufträge nachtragen (z. B. angelegt, bevor es den Nachtrag gab) */
function auftraegeAbgleichen(){
  let n = 0;
  S.auftraege.forEach(A => {
    if(!isOpen(A) || A.korrektur) return;
    const drin = new Set(A.kompIds);
    kompsOf(A.anlageId).forEach(c => {
      if(c.entfernt || drin.has(c.id)) return;
      if(A.umfang==='gruppen' && !(A.gruppen||[]).includes(c.gruppe)) return;
      if(A.umfang==='faellig' && c.letzte) return;
      A.kompIds.push(c.id); (A.nachtrag = A.nachtrag || {})[c.id] = true; n++;
      if(A.status==='laeuft' && A.felder && !A.felder[c.id]) A.felder[c.id] = JSON.parse(JSON.stringify(clOf(c).felder));
    });
  });
  if(n) save();
  return n;
}
function auftragKomps(A){ return A.kompIds.map(id => by(S.komponenten,id)).filter(Boolean).sort((x,y) => x.gruppe-y.gruppe || x.nr-y.nr || (x.sub||0)-(y.sub||0)); }
function vAuftrag(){
  const A = curA(); if(!A) return vAuftraege();
  const {a,o,k} = ctx(A.anlageId);
  const idx = STATUS.findIndex(s => s[0]===A.status);
  const ks = auftragKomps(A);
  const done = ks.filter(c => A.pr[c.id] && A.pr[c.id].done).length;
  const fb = UI.bFassung && by(S.berichte, UI.bFassung), ber = fb && fb.auftragId===A.id ? fb : aktBericht(A);
  const mail = ber && S.mails.find(m => m.berichtId===ber.id);
  let actions = '';
  if(A.status==='planung') actions = `<button class="btn pri" data-act="setstatus" data-v="geplant">Freigeben an Techniker</button>`;
  if(A.status==='erledigt'){
    if(!korrekturMoeglich(A)) actions += `<button class="btn" data-act="korrfrei">Zur Korrektur freigeben</button>`;
  }
  if(A.vorOrt && !A.geprueft) actions = `<button class="btn pri" data-act="ageprueft" style="background:var(--warn);border-color:var(--warn)">Vor-Ort-Auftrag als geprüft markieren</button>` + actions;
  const canApp = me().app && (A.techIds.includes(me().id) || me().rolle==='admin');
  if(['geplant','laeuft'].includes(A.status) && canApp) actions += `<button class="btn" data-act="inapp" data-id="${A.id}">In der App öffnen</button>`;
  if(isOpen(A)){
    actions += `<button class="btn" data-act="aedit">Bearbeiten</button>`;
    if(A.status!=='planung') actions += `<button class="btn" data-act="azurueck">Vom Techniker zurückziehen</button>`;
    if(!A.korrektur) actions += `<span class="gefahr"><button class="btn danger" data-act="adel">Auftrag löschen</button></span>`;
  }
  return `
  <button class="back" data-act="go" data-v="auftraege">← Alle Aufträge</button>
  <div class="head"><div><div class="eyebrow">Wartung · <span class="code">${h(o.nr)}</span> ${h(o.name)}</div><h1><span class="mono">${A.nr}</span>Wartung ${fmt(A.datum)}</h1></div>
    <div class="row">${actions}</div></div>
  <div class="steps" aria-label="Status">${STATUS.map(([v,l],i) => `<span class="${i===idx?'on':i<idx?'past':''}">${l}</span>`).join('')}</div>
  <section class="panel"><div class="facts">
    <div><span>Termin</span>${aDatum(A)}</div>
    <div><span>Techniker</span>${h(techNames(A.techIds))}</div>
    <div><span>Ansprechpartner vor Ort</span>${kontaktText(A) || '<span class="muted">nicht angegeben</span>'}</div>
    <div><span>Umfang</span>${umfangText(A)} (${ks.length})</div>
    ${A.vorOrt ? `<div><span>Angelegt</span>vor Ort von ${h(A.angelegtVon)}<br><span class="small muted">${h(A.angelegtAm)}</span><br>${A.geprueft ? pill('ok', 'vom Büro geprüft'+(A.geprueftVon ? ' ('+A.geprueftVon+')' : '')) : pill('warn','noch nicht geprüft')}</div>` : ''}
    ${(A.verlauf||[]).length ? `<div><span>Verlauf</span>${A.verlauf.map(v => `<span class="small" style="display:block">${h(v)}</span>`).join('')}</div>` : ''}
    <div><span>Kunde</span><span class="code">${h(k.nr)}</span> ${h(k.name)}</div>
    <div><span>Objekt</span>${h(o.adresse)}, ${h(o.ort)}</div>
    ${a.hinweis ? `<div><span>Hinweise</span>${h(a.hinweis)}</div>` : ''}
  </div></section>
  ${A.status==='planung' ? `<section class="panel"><p style="margin:0">Noch nicht freigegeben. Erst nach der Freigabe sehen ${A.techIds.length ? h(techNames(A.techIds)) : 'die Techniker'} den Auftrag in der App.</p>
    ${A.techIds.length ? '' : `<p class="err" style="margin:0">Noch kein Techniker zugeteilt. Beim Freigeben wird der Auftrag dir zugeteilt.</p>`}</section>` : ''}
  ${A.status==='geplant' ? `<section class="panel"><p style="margin:0">Liegt in der App bei <b>${h(techNames(A.techIds))}</b> unter „Meine Aufträge“. Noch nicht begonnen.</p></section>` : ''}
  ${A.status==='laeuft' && !A.techIds.length ? `<section class="panel" style="border-color:var(--bad)"><p class="err" style="margin:0"><b>Kein Techniker eingeteilt.</b> Der Auftrag ist begonnen, aber in keiner App zu sehen. Bitte über „Bearbeiten“ einen Techniker einteilen.</p></section>` : ''}
  ${A.status==='laeuft' ? `<section class="panel"><div class="panel-h"><b>Wird gerade in der App bearbeitet: ${done} von ${ks.length} Komponenten geprüft</b></div><div class="prog"><i style="width:${ks.length ? done/ks.length*100 : 0}%"></i></div></section>` : ''}
  ${A.status==='laeuft' && A.korrektur ? `<section class="panel" style="border-color:var(--warn)"><div class="panel-h"><h2>Bericht wird korrigiert</h2>${pill('warn','Korrektur '+A.korrektur)}</div>
    <p style="margin:0">${A.korrVon ? h(userName(A.korrVon))+' überarbeitet' : 'Der Techniker überarbeitet'} den Bericht. Der bisherige Bericht bleibt gültig, bis die neue Fassung kommt. Störungen und Fälligkeiten bleiben bis dahin unverändert.</p>
    ${A.korrSnap ? `<div class="row"><button class="btn danger" data-act="korrabbruch">Korrektur abbrechen</button></div>` : ''}</section>` : ''}
  ${A.status==='erledigt' ? `<section class="panel"><div class="panel-h"><h2>Korrektur</h2></div><p style="margin:0">${korrekturMoeglich(A)
      ? (A.korrekturFrei ? 'Vom Büro zur Korrektur freigegeben. Der Techniker kann den Bericht in der App überarbeiten.' : `Der Techniker kann den Bericht bis ${fmt(korrekturBis(A))} in der App selbst korrigieren.`)
      : `Die Frist für den Techniker ist am ${fmt(korrekturBis(A))} abgelaufen. Mit „Zur Korrektur freigeben“ kann er den Bericht noch einmal überarbeiten.`}
      Der Bericht wird nie aus der App an Kunden geschickt, nur ans Büro.</p>
    ${S.berichte.filter(b => b.auftragId===A.id).length > 1 ? `<div class="alist">${S.berichte.filter(b => b.auftragId===A.id).sort((x,y) => (y.fassung||0)-(x.fassung||0)).map(pdfItem).join('')}</div>` : ''}</section>` : ''}
  ${ber && (!(isOpen(A) && A.korrektur) || ber.html) ? `<section class="panel"><div class="panel-h"><h2>${ber!==aktBericht(A) ? 'Ältere Fassung' : isOpen(A) ? 'Gültiger Bericht' : 'Bericht eingegangen'}</h2>${ber!==aktBericht(A) ? `<button class="btn sm ghost" data-act="bfassung" data-id="">Zur aktuellen Fassung</button>` : pill('ok','im Kundenordner gespeichert')}</div>
    <div class="facts"><div><span>Datei</span>${h(ber.datei)}</div><div><span>Eingegangen</span>${fmt(ber.erstellt)}${ber.zeit ? ' · '+ber.zeit+' Uhr' : ''}</div>
    <div><span>E-Mail ans Büro</span>${mail ? h(mail.an)+' · '+fmt(mail.am) : '–'}</div></div>
    <div class="row"><button class="btn pri" data-act="pdf">${ico('pdf')} Als PDF speichern / drucken</button></div>
    <p class="muted small" style="margin:0">Im Druckfenster „Als PDF speichern“ wählen. Die E-Mail ans Büro ist im Prototyp nachgestellt.</p></section>${berichtHtml(ber, A)}` : ''}
  ${['planung','geplant'].includes(A.status) ? `<section class="panel"><h2>Geplante Prüfungen</h2>
    <div class="tbl-wrap"><table><thead><tr><th>Nummer</th><th>Typ</th><th>Details</th><th>Fälligkeit</th></tr></thead><tbody>
    ${ks.map(c => { const s = st(c), t = typOf(c); return `<tr class="${kSub(c)}"><td class="mono">${kNr(c)}</td><td>${h(tname(t))}${tcode(t)}</td><td>${h(kText(c))}</td><td>${pill(s.cls,s.label)}</td></tr>`; }).join('')}
    </tbody></table></div></section>` : ''}`;
}

/* ---------- Büro: Berichte ---------- */
function vBerichte(){
  const list = S.berichte.slice().sort((a,b) => (a.erstellt+(a.zeit||'')) < (b.erstellt+(b.zeit||'')) ? 1 : -1);
  const mails = S.mails.slice().sort((a,b) => (a.am+(a.zeit||'')) < (b.am+(b.zeit||'')) ? 1 : -1);
  return `<div><h1>Berichte</h1><p class="sub">Alle aus der App zurückgeschickten Wartungsberichte. Jeder liegt auch im Kundenordner der Anlage.</p></div>
  <div class="grid2 wide-l" style="align-items:start">
    <section class="panel">${list.length ? `<div class="alist">${list.map(pdfItem).join('')}</div>` : `<div class="empty">Noch keine Berichte.</div>`}</section>
    <section class="panel"><h2>E-Mails ans Büro</h2><p class="muted small" style="margin:0">Empfänger einstellbar unter Administration → E-Mail. Im Prototyp nur nachgestellt, es wird nichts verschickt.</p>
      ${mails.length ? `<div class="tbl-wrap"><table><tbody>${mails.map(m => `<tr><td>${h(m.betreff)}<span class="t2">an ${h(m.an)} · ${fmt(m.am)}${m.zeit ? ' '+m.zeit : ''} · Anhang ${h(m.datei)}</span></td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">Noch keine E-Mails.</div>`}</section>
  </div>`;
}
function berichtAblegen(A, mitMail){
  const {o,k} = ctx(A.anlageId);
  const n = A.korrektur || 0, alt = aktBericht(A);
  const b = {id:uid(), auftragId:A.id, fassung:n, datei:`Wartungsbericht_${A.nr}_${(o.nr || o.name || 'Objekt').replace(/[^\w-]+/g,'_').replace(/^_|_$/g,'').slice(0,40)}${n ? '_Korrektur'+n : ''}.pdf`, erstellt: n ? iso(TODAY) : (A.abgeschlossen || A.datum), zeit: mitMail ? nowTime() : ''};
  if(n && alt){ alt.ersetzt = true; alt.ersetztDurch = b.id; b.ersetztBericht = alt.datei; b.ersetztVom = alt.erstellt; }
  // Bericht so festhalten, wie er abgeschickt wurde (Logo als Platzhalter, damit er klein bleibt)
  try{ const lg = (document.querySelector('.brand .logo') || {}).src; let html = vBericht(A); if(lg) html = html.split(lg).join('__LOGO__'); b.html = html; }catch(e){}
  S.berichte.push(b);
  if(mitMail) S.mails.push({id:uid(), berichtId:b.id, an:S.settings.bueroMail, betreff:`${n ? 'Korrektur: ' : ''}Wartungsbericht ${A.nr} · ${o.nr} ${o.name} · ${k.name}${n && alt ? ` (ersetzt Bericht vom ${fmt(alt.erstellt)})` : ''}`, am:b.erstellt, zeit:b.zeit, datei:b.datei});
  return b;
}

/* ---------- Störungen ---------- */
function vStoerungen(){
  const list = S.stoerungen.filter(x => UI.sf==='alle' || x.status===UI.sf);
  return `<div class="head"><div><h1>Störungen</h1><p class="sub">Eine Störung je Komponente: von Hand gemeldet oder beim Abschicken aus allen „n.i.O.“-Punkten zusammengefasst. Bleibt offen, bis sie behoben ist.</p></div>
    <div class="chips">${[['offen','Offen'],['behoben','Behoben'],['alle','Alle']].map(([v,l]) => `<button class="chip ${UI.sf===v?'on':''}" data-act="sf" data-v="${v}">${l}</button>`).join('')}</div></div>
  <section class="panel">${list.length ? `<div class="tbl-wrap"><table>
    <thead><tr><th>Nr.</th><th>Störung</th><th>Objekt</th><th>Einstufung</th><th>Auftrag</th><th></th></tr></thead>
    <tbody>${list.map(x => { const c = by(S.komponenten,x.kompId); if(!c) return ''; const {o} = ctx(c.anlageId); return `<tr>
      <td class="mono">#${x.nr}</td>
      <td class="ktlang"><b style="font-weight:600">${h(x.titel)}</b>${x.text ? `<span class="t2" style="color:var(--ink);white-space:pre-wrap">${h(x.text)}</span>` : ''}<span class="t2">${kNr(c)} ${h(tname(typOf(c)))} · ${fmt(x.datum)}${x.von ? ' · '+h(x.von) : ''}${(x.fotos||[]).length ? ` · ${x.fotos.length} Foto${x.fotos.length>1?'s':''}` : ''}</span>
        <button class="btn ghost sm" data-act="stoeredit" data-id="${x.id}" style="margin-top:4px;padding-inline:0">Bearbeiten</button></td>
      <td><span class="code">${h(o.nr)}</span> ${h(o.name)}</td>
      <td>${schwerePill(x.schwere)}</td>
      <td class="mono">${x.auftragNr}</td>
      <td>${x.status==='offen' ? `<button class="btn sm" data-act="sfix" data-id="${x.id}">Als behoben markieren</button>` : `<button class="btn ghost sm" data-act="sfix" data-id="${x.id}">${pill('ok','Behoben')}</button>`}</td>
    </tr>`; }).join('')}</tbody></table></div>` : `<div class="empty">Keine Störungen in dieser Ansicht.</div>`}</section>`;
}

