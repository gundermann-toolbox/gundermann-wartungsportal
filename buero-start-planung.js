/* ---------- Büro: Start ---------- */
function auftragTable(list, compact){
  if(!list.length) return `<div class="empty">Keine Aufträge in dieser Ansicht.</div>`;
  return `<div class="tbl-wrap"><table><thead><tr><th>Auftrag</th><th>Termin</th><th>Objekt</th>${compact?'':'<th>Techniker</th>'}<th>Status</th></tr></thead>
    <tbody>${list.map(a => { const {o} = ctx(a.anlageId); const n = S.stoerungen.filter(x => x.auftragNr===a.nr).length; return `<tr class="click" data-act="auftrag" data-id="${a.id}">
      <td class="mono">${a.nr}</td><td class="mono">${aDatum(a)}</td>
      <td><span class="code">${h(o.nr)}</span> ${h(o.name)}<span class="t2">${h(o.adresse)}, ${h(o.ort)}</span></td>
      ${compact ? '' : `<td>${h(techNames(a.techIds))}</td>`}
      <td>${statusPill(a.status)}${a.status==='laeuft' && !a.techIds.length ? ' <span class="pill bad">kein Techniker</span>' : ''}${a.vorOrt && !a.geprueft ? ' <span class="pill warn">vor Ort angelegt</span>' : ''}${n ? ` <span class="pill bad">${n} Störung${n>1?'en':''}</span>` : ''}${compact ? `<span class="t2">${h(techNames(a.techIds))}</span>` : ''}</td></tr>`; }).join('')}</tbody></table></div>`;
}
/* Startseite aus Bausteinen: je Konto ein- und ausblendbar, Reihenfolge und Breite einstellbar */
const START_BAUSTEINE = [
  {id:'kpis', name:'Kennzahlen', an:true, breit:true},
  {id:'vorort', name:'Vor Ort angelegte Aufträge (nur wenn vorhanden)', an:true, breit:true},
  {id:'offen', name:'Offene Aufträge', an:true, breit:false},
  {id:'karte', name:'Karte', an:true, breit:false},
  {id:'ohneauf', name:'Fällig, aber noch kein Auftrag', an:true, breit:false},
  {id:'berichte', name:'Zuletzt eingegangene Berichte', an:true, breit:false},
  {id:'woche', name:'Aufträge diese Woche', an:false, breit:false},
  {id:'stoer', name:'Offene Störungen', an:false, breit:false},
  {id:'rm', name:'Rauchmeldertausch', an:false, breit:true},
  {id:'luecken', name:'Bitte ergänzen (fehlende Angaben)', an:false, breit:true}
];
function startCfg(u){
  const eigene = (u && u.start) || [];
  const liste = eigene.filter(x => START_BAUSTEINE.some(b => b.id===x.id)).map(x => ({...x}));
  START_BAUSTEINE.forEach(b => { if(!liste.some(x => x.id===b.id)) liste.push({id:b.id, an:b.an, breit:b.breit}); });
  return liste;
}
function startBaustein(id){
  if(id==='kpis'){
    const all = S.komponenten.filter(c => !c.entfernt).map(st), offen = S.auftraege.filter(isOpen);
    return `<div class="kpis">
    <button class="kpi acc" data-act="kpi" data-v="offen"><div class="n">${offen.length}</div><div class="l">Aufträge offen</div></button>
    <button class="kpi bad" data-act="kpi" data-v="bad"><div class="n">${all.filter(x => x.cls==='bad').length}</div><div class="l">Komponenten überfällig</div></button>
    <button class="kpi warn" data-act="kpi" data-v="warn"><div class="n">${all.filter(x => x.cls==='warn').length}</div><div class="l">fällig in 30 Tagen</div></button>
    <button class="kpi" data-act="kpi" data-v="stoer"><div class="n">${offeneSt().length}</div><div class="l">offene Störungen</div></button>
  </div>`;
  }
  if(id==='vorort'){ const vo = S.auftraege.filter(a => a.vorOrt && !a.geprueft); return vo.length ? `<section class="panel" style="border-color:var(--warn)">
    <div class="panel-h"><h2>Vom Techniker vor Ort angelegt – bitte prüfen</h2><span class="pill warn">${vo.length}</span></div>
    <p class="muted small" style="margin:0">Diese Aufträge hat kein Büro geplant. Bitte Anlage und Umfang kontrollieren und als geprüft markieren.</p>
    ${auftragTable(vo, true)}</section>` : ''; }
  if(id==='offen'){ const offen = S.auftraege.filter(isOpen).sort((x,y) => (x.datum+x.zeit) < (y.datum+y.zeit) ? -1 : 1);
    return `<section class="panel"><div class="panel-h"><h2>Offene Aufträge</h2><button class="btn ghost sm" data-act="go" data-v="auftraege">Alle Aufträge</button></div>${auftragTable(offen, true)}</section>`; }
  if(id==='karte'){ const pts = mapPoints(UI.miniF || 'alle');
    return `<section class="panel"><div class="panel-h"><h2>Karte</h2><div class="row">
        <div class="chips">${[['alle','Alle'],['faellig','Fällig & überfällig']].map(([v,l]) => `<button class="chip ${(UI.miniF||'alle')===v?'on':''}" data-act="minif" data-v="${v}">${l}</button>`).join('')}</div>
        <button class="btn ghost sm" data-act="go" data-v="karte">Große Karte</button></div></div>
      ${pts.length ? `<div class="mapbox lmap mini" data-lmap="mini"></div>${legend()}` : `<div class="empty">${(UI.miniF||'alle')==='alle' ? 'Keine Objekte mit Kartenposition.' : 'Nichts fällig.'}</div>`}</section>`; }
  if(id==='ohneauf'){ const ohneAuftrag = S.anlagen.filter(a => !a.stillgelegt && ['bad','warn'].includes(anlSt(a.id).cls) && kompsOf(a.id).some(c => ['bad','warn'].includes(st(c).cls) && !imOffenenAuftrag(c)));
    return `<section class="panel"><div class="panel-h"><h2>Fällig, aber noch kein Auftrag</h2>${ohneAuftrag.length ? `<span class="muted small">${ohneAuftrag.length} Anlagen</span>` : ''}</div>
      ${ohneAuftrag.length ? `<div class="tbl-wrap"><table><tbody>${(UI.ohneAuf ? ohneAuftrag : ohneAuftrag.slice(0,3)).map(a => { const {o,k} = ctx(a.id); const s = anlSt(a.id); return `
        <tr class="click" data-act="anlage" data-id="${a.id}"><td><span class="code">${h(o.nr)}</span> ${h(o.name)}<span class="t2">${h(k.name)} · ${h(o.ort)}</span></td>
        <td>${pill(s.cls,s.label)}</td><td><button class="btn sm" data-act="planen" data-a="${a.id}">Planen</button></td></tr>`; }).join('')}</tbody></table></div>
        ${ohneAuftrag.length > 3 ? `<button class="btn ghost sm" data-act="ohneauf" style="justify-self:start">${UI.ohneAuf ? 'Weniger anzeigen ▴' : `Alle ${ohneAuftrag.length} anzeigen ▾`}</button>` : ''}`
        : `<div class="empty">Für alle fälligen Anlagen gibt es einen Auftrag.</div>`}</section>`; }
  if(id==='berichte'){ const neu = S.berichte.filter(b => !b.ersetzt).sort((a,b) => a.erstellt < b.erstellt ? 1 : -1).slice(0,4);
    return `<section class="panel"><div class="panel-h"><h2>Zuletzt eingegangene Berichte</h2><button class="btn ghost sm" data-act="go" data-v="berichte">Alle Berichte</button></div>
      ${neu.length ? `<div class="alist">${neu.map(pdfItem).join('')}</div>` : `<div class="empty">Noch keine Berichte.</div>`}</section>`; }
  if(id==='woche'){ const mo = iso(montag(TODAY)), fr = plusTage(mo, 6);
    const js = S.auftraege.filter(a => a.datum >= mo && a.datum <= fr).sort((x,y) => (x.datum+(x.zeit||'')) < (y.datum+(y.zeit||'')) ? -1 : 1);
    return `<section class="panel"><div class="panel-h"><h2>Aufträge diese Woche</h2><button class="btn ghost sm" data-act="go" data-v="woche">Wochenplanung</button></div>
      ${js.length ? `<div class="tbl-wrap"><table><tbody>${js.map(a => { const {o} = ctx(a.anlageId); return `<tr class="click" data-act="auftrag" data-id="${a.id}">
        <td class="mono" style="white-space:nowrap">${TAGE[(new Date(a.datum+'T00:00:00').getDay()+6)%7]} ${fmt(a.datum).slice(0,6)}${a.zeit ? ' '+h(a.zeit) : ''}</td><td>${h(o.name)}<span class="t2">${h(techNames(a.techIds))}</span></td><td>${statusPill(a.status)}</td></tr>`; }).join('')}</tbody></table></div>`
      : `<div class="empty">Diese Woche ist nichts geplant.</div>`}</section>`; }
  if(id==='stoer'){ const l = offeneSt().slice().sort((a,b) => a.datum < b.datum ? 1 : -1);
    return `<section class="panel"><div class="panel-h"><h2>Offene Störungen</h2><button class="btn ghost sm" data-act="go" data-v="stoerungen">Alle Störungen</button></div>
      ${l.length ? `<div class="tbl-wrap"><table><tbody>${l.slice(0,5).map(x => { const c = by(S.komponenten, x.kompId); if(!c) return ''; const {o} = ctx(c.anlageId); return `<tr class="click" data-act="anlage" data-id="${c.anlageId}">
        <td class="mono">#${x.nr}</td><td><b style="font-weight:600">${h(x.titel)}</b><span class="t2">${h(o.name)} · ${kNr(c)} · ${fmt(x.datum)}</span></td></tr>`; }).join('')}</tbody></table></div>
        ${l.length > 5 ? `<span class="muted small">und ${l.length-5} weitere</span>` : ''}` : `<div class="empty">Keine offenen Störungen.</div>`}</section>`; }
  if(id==='rm') return rmStartPanel();
  if(id==='luecken') return lueckenPanel() || `<section class="panel"><div class="panel-h"><h2>Bitte ergänzen</h2></div><div class="empty">Es fehlen keine Angaben.</div></section>`;
  return '';
}
function vStart(){
  const cfg = startCfg(me()).filter(x => x.an);
  const teile = cfg.map(x => { const html = startBaustein(x.id); return html ? `<div class="sb ${x.breit ? 'sb-breit' : ''}" data-sb="${x.id}">${html}</div>` : ''; }).join('');
  return `
  <div class="head"><div><h1>Start</h1><p class="sub">Heute ${fmt(iso(TODAY))} · ${h(me().name)}</p></div>
    <div class="row"><button class="btn" data-act="startanpassen">${ico('admin')} Startseite anpassen</button><button class="btn pri" data-act="planen">${ico('plus')} Auftrag planen</button></div></div>
  <div class="startgrid">${teile || `<div class="empty sb-breit">Alle Bereiche sind ausgeblendet. Über „Startseite anpassen“ kannst du sie wieder einblenden.</div>`}</div>`;
}
function startModal(nurAktualisieren){
  const cfg = startCfg(me());
  const html = (`<h2>Startseite anpassen</h2>
    <p class="muted small" style="margin:0">Gilt nur für dein Konto (${h(me().name)}). Mit den Pfeilen änderst du die Reihenfolge.</p>
    <div class="sbliste">${cfg.map((x,i) => { const b = START_BAUSTEINE.find(y => y.id===x.id); return `<div class="sbrow ${x.an ? '' : 'aus'}">
      <label class="sbname"><input type="checkbox" data-act="sbtoggle" data-v="${x.id}" ${x.an ? 'checked' : ''}> ${h(b.name)}</label>
      <button class="btn sm ${x.breit ? 'on' : ''}" data-act="sbbreit" data-v="${x.id}" title="Breite umschalten">${x.breit ? 'Ganze Breite' : 'Halbe Breite'}</button>
      <button class="btn sm" data-act="sbmove" data-v="${x.id}" data-d="-1" ${i===0 ? 'disabled' : ''} aria-label="Nach oben">▲</button>
      <button class="btn sm" data-act="sbmove" data-v="${x.id}" data-d="1" ${i===cfg.length-1 ? 'disabled' : ''} aria-label="Nach unten">▼</button></div>`; }).join('')}</div>
    <div class="row" style="justify-content:space-between"><button class="btn ghost" data-act="sbreset">Standard wiederherstellen</button><button class="btn pri" data-close>Fertig</button></div>`);
  const box = modal.querySelector('.mbox');
  if(nurAktualisieren && !modal.hidden && box) box.innerHTML = html; else openModal(html);
}
function startAendern(fn){
  const u = me(), cfg = startCfg(u); fn(cfg); u.start = cfg; save(); render(); startModal(true);
}
function rmStartPanel(){
  const bis = TODAY.getFullYear() + 1;
  const rows = S.anlagen.map(a => ({a, r:rmTausch(a.id)})).filter(x => x.r && x.r.jahr!=null && x.r.jahr <= bis).sort((x,y) => x.r.jahr - y.r.jahr);
  return `<section class="panel"><div class="panel-h"><h2>Rauchmeldertausch bis Ende ${bis}</h2><span class="muted small">für Angebote an die Kunden</span></div>
    ${rows.length ? `<div class="tbl-wrap"><table><thead><tr><th>Objekt</th><th>Kunde</th><th style="text-align:right">Rauchmelder</th><th>Tausch</th></tr></thead><tbody>
    ${rows.map(({a,r}) => { const {o,k} = ctx(a.id); return `<tr class="click" data-act="anlage" data-id="${a.id}">
      <td><span class="code">${h(o.nr)}</span> ${h(o.name)}<span class="t2">${h(o.ort)}</span></td><td>${h(kName(k))}</td>
      <td class="mono" style="text-align:right">${r.imJahr} von ${r.anzahl}</td><td><b>${r.jahr}</b> ${rmPill(r.jahr)}</td></tr>`; }).join('')}
    </tbody></table></div>` : `<div class="empty">Bis Ende ${bis} ist kein Rauchmeldertausch fällig.</div>`}</section>`;
}

/* ---------- Büro: Wochenplanung ---------- */
const montag = d => { const x = new Date(d); x.setHours(0,0,0,0); x.setDate(x.getDate() - (x.getDay()+6)%7); return x; };
const plusTage = (isoS, n) => { const x = new Date(isoS+'T00:00:00'); x.setDate(x.getDate()+n); return iso(x); };
const kw = isoS => { const d = new Date(isoS+'T00:00:00'); d.setDate(d.getDate() + 3 - (d.getDay()+6)%7); const j = new Date(d.getFullYear(),0,4); return 1 + Math.round(((d-j)/864e5 - 3 + (j.getDay()+6)%7)/7); };
const TAGE = ['Mo','Di','Mi','Do','Fr','Sa','So'];
function vWoche(){
  const mo = UI.wo || iso(montag(TODAY)), mo2 = plusTage(mo, 7), ende = plusTage(mo, 13), heute = iso(TODAY);
  const imZeitraum = S.auftraege.filter(a => a.datum >= mo && a.datum <= ende);
  // Mo bis Sa, Sonntag nur wenn dort etwas geplant ist
  const wochen = [mo, mo2].map(m => ({m, tage:[0,1,2,3,4,5,6].map(i => plusTage(m, i)).filter((t,i) => i<6 || imZeitraum.some(a => a.datum===t))}));
  const tage = wochen.flatMap(w => w.tage);
  const istWE = t => { const d = new Date(t+'T00:00:00').getDay(); return d===0 || d===6; };
  const belegt = t => imZeitraum.some(a => a.datum===t);
  const techs = appUsers(), zeilen = techs.map((u,i) => ({id:u.id, name:u.name, f:i%5})).concat([{id:'', name:'Nicht zugeteilt', f:''}]);
  const sortiert = l => l.slice().sort((x,y) => (x.zeit||'99') < (y.zeit||'99') ? -1 : 1);
  const inZelle = (tid, tag) => sortiert(imZeitraum.filter(a => a.datum===tag && (tid ? (a.techIds||[]).includes(tid) : !(a.techIds||[]).length)));
  const fuer = a => { const i = techs.findIndex(u => (a.techIds||[]).includes(u.id)); return i<0 ? '' : i%5; };
  const karte = (a, tid, f) => { const {o} = ctx(a.anlageId), zieh = ['planung','geplant'].includes(a.status);
    return `<button class="wjob tf${f} st-${a.status}" data-act="auftrag" data-id="${a.id}" ${zieh ? `draggable="true" data-drag="${a.id}" data-von="${tid}"` : ''} title="${h(a.nr)} · ${h(o.name)} · ${h(o.ort)}${a.zeit ? ' · '+h(a.zeit)+' Uhr' : ''} · ${h(statusLabel(a.status))}">
      <span class="wo">${a.status==='erledigt' ? '✓ ' : ''}${a.zeit ? h(a.zeit)+' ' : ''}${h(o.name)}</span></button>`; };
  // Fällig bis Ende der Tafel und noch kein Auftrag
  const offen = S.anlagen.filter(a => !a.stillgelegt).map(a => ({a, ks:kompsOf(a.id).filter(c => { const d = nextDue(c); return d && d <= ende && !imOffenenAuftrag(c); })})).filter(x => x.ks.length)
    .sort((x,y) => cmpDe(ctx(x.a.id).o.nr, ctx(y.a.id).o.nr));
  const zellKl = (t,w) => [t===heute ? 'heute' : '', istWE(t) && !belegt(t) ? 'we' : '', w>0 && t===wochen[1].tage[0] ? 'wstart' : ''].join(' ');
  return `<div class="head"><div><h1>Wochenplanung</h1><p class="sub">KW ${kw(mo)} und ${kw(mo2)} · ${fmt(mo)} bis ${fmt(ende)} · ${imZeitraum.length} Aufträge</p></div>
    <div class="row"><button class="btn" data-act="woche" data-v="-7" aria-label="Eine Woche zurück">‹ Woche</button><button class="btn" data-act="woche" data-v="0">Heute</button><button class="btn" data-act="woche" data-v="7" aria-label="Eine Woche vor">Woche ›</button><button class="btn pri" data-act="planen">${ico('plus')} Auftrag planen</button></div></div>
  <section class="panel">
    <div class="wgrid-wrap"><table class="wgrid"><colgroup><col class="wc-name">${tage.map(t => `<col class="${istWE(t) && !belegt(t) ? 'wc-we' : ''}">`).join('')}</colgroup>
      <thead><tr><th rowspan="2"></th>${wochen.map((w,i) => `<th colspan="${w.tage.length}" class="wkw ${i ? 'wstart' : ''}">KW ${kw(w.m)}</th>`).join('')}</tr>
      <tr>${wochen.flatMap((w,i) => w.tage.map(t => { const d = new Date(t+'T00:00:00'); return `<th class="${zellKl(t,i)}">${['So','Mo','Di','Mi','Do','Fr','Sa'][d.getDay()]}${istWE(t) && !belegt(t) ? '' : ' '+d.getDate()+'.'}</th>`; })).join('')}</tr></thead>
      <tbody>${zeilen.map(z => `<tr><th scope="row"><span class="wdot tf${z.f}"></span>${h(z.name)}</th>${wochen.flatMap((w,i) => w.tage.map(t => `<td class="${zellKl(t,i)}" data-drop="${t}" data-tech="${z.id}">
        ${inZelle(z.id, t).map(a => karte(a, z.id, z.f)).join('')}
        <button class="wplus" data-act="wplanen" data-d="${t}" data-t="${z.id}" aria-label="Auftrag am ${fmt(t)} planen">+</button></td>`)).join('')}</tr>`).join('')}
      </tbody></table></div>
    <div class="wlist">${tage.map(t => { const js = sortiert(imZeitraum.filter(a => a.datum===t)), d = new Date(t+'T00:00:00');
      return `<div class="wtag ${t===heute ? 'heute' : ''} ${js.length ? '' : 'leer'}"><div class="row" style="justify-content:space-between"><b>${['So','Mo','Di','Mi','Do','Fr','Sa'][d.getDay()]} ${fmt(t)}</b><button class="btn sm" data-act="wplanen" data-d="${t}" data-t="">+ Planen</button></div>
        ${js.map(a => `<div>${karte(a,'',fuer(a))}<span class="small muted">${h(techNames(a.techIds))}</span></div>`).join('')}</div>`; }).join('')}</div>
    <p class="muted small wtipp" style="margin:0">Aufträge lassen sich mit der Maus auf einen anderen Tag oder Techniker ziehen. Mit + planst du direkt an diesem Tag. Eine gestrichelte Karte ist noch nicht freigegeben.</p>
  </section>
  <section class="panel"><div class="panel-h"><h2>Fällig bis ${fmt(ende)}, noch ohne Auftrag</h2><span class="muted small">${offen.length} Anlagen</span></div>
    ${offen.length ? `<div class="tbl-wrap"><table><thead><tr><th>Objekt</th><th>Kunde</th><th>Komponenten</th><th>Fällig seit / am</th><th></th></tr></thead><tbody>
    ${offen.map(({a,ks}) => { const {o,k} = ctx(a.id), d = ks.map(nextDue).sort()[0]; return `<tr><td><span class="code">${h(o.nr)}</span> ${h(o.name)}<span class="t2">${h(o.ort)}</span></td><td>${h(kName(k))}</td>
      <td class="mono">${ks.length}</td><td>${fmt(d)} ${d < heute ? pill('bad','überfällig') : ''}</td><td style="text-align:right"><button class="btn sm pri" data-act="planen" data-a="${a.id}">Planen</button></td></tr>`; }).join('')}
    </tbody></table></div>` : `<div class="empty">Alles Fällige ist schon eingeplant.</div>`}</section>`;
}
document.addEventListener('dragstart', e => { const k = e.target.closest && e.target.closest('[data-drag]'); if(!k) return;
  e.dataTransfer.setData('text/plain', k.dataset.drag + '|' + k.dataset.von); e.dataTransfer.effectAllowed = 'move'; });
document.addEventListener('dragover', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if(!z) return; e.preventDefault(); z.classList.add('ziel'); });
document.addEventListener('dragleave', e => { const z = e.target.closest && e.target.closest('[data-drop]'); if(z) z.classList.remove('ziel'); });
document.addEventListener('drop', e => {
  const z = e.target.closest && e.target.closest('[data-drop]'); if(!z) return; e.preventDefault();
  const [id, von] = (e.dataTransfer.getData('text/plain')||'').split('|'), A = by(S.auftraege, id); if(!A) return;
  const nach = z.dataset.tech; let ids = (A.techIds||[]).filter(x => x!==von);
  ids = nach ? [...new Set(ids.concat(nach))] : (von ? ids : []);
  if(!nach && ids.length){ toast('Erst alle Techniker entfernen, dann ist der Auftrag nicht zugeteilt'); render(); return; }
  const alt = `${fmt(A.datum)} ${techNames(A.techIds)}`;
  A.datum = z.dataset.drop; A.techIds = ids;
  if(!ids.length && A.status==='geplant') A.status = 'planung';
  A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${me().name} hat umgeplant (vorher ${alt})`);
  save(); render(); toast(`${A.nr} auf ${fmt(A.datum)} · ${techNames(A.techIds)}`);
});

/* ---------- Büro: Bitte ergänzen (fehlende Angaben) ---------- */
function luecken(){
  const nrListe = cs => cs.slice(0,8).map(kNr).join(', ') + (cs.length > 8 ? ` und ${cs.length-8} weitere` : '');
  const proAnlage = (fn) => S.anlagen.filter(a => !a.stillgelegt).map(a => ({a, ...fn(a)})).filter(x => x.n);
  return [
    {id:'rm', titel:'Rauchmelder ohne Baujahr', warum:'Ohne Baujahr lässt sich der Tausch nach 8 Jahren nicht berechnen und nicht anbieten.',
      rows:proAnlage(a => { const cs = kompsOf(a.id).filter(c => typOf(c).ersatzJahre && !/^\d{4}$/.test(String(c.baujahr||'').trim())); return {n:cs.length, was:cs.length+' Rauchmelder: '+nrListe(cs)}; })},
    {id:'letzte', titel:'Komponenten ohne letzte Prüfung', warum:'Ohne Datum der letzten Prüfung ist die Fälligkeit unbekannt. Diese Komponenten fehlen in „überfällig“ und auf der Karte.',
      rows:proAnlage(a => { const cs = kompsOf(a.id).filter(c => !c.letzte); return {n:cs.length, was:cs.length+' Komponenten: '+nrListe(cs)}; })},
    {id:'adresse', titel:'Objekte ohne Adresse oder Kartenposition', warum:'Ohne Adresse fehlt das Objekt auf der Karte, und der Techniker kann keine Route starten.',
      rows:proAnlage(a => { const {o} = ctx(a.id); const fehlt = [!String(o.adresse||'').trim() && 'Straße', !String(o.ort||'').trim() && 'PLZ/Ort', String(o.ort||'').trim() && !geo(o) && 'Ort nicht auf der Karte gefunden'].filter(Boolean); return {n:fehlt.length, was:fehlt.join(', ')}; })},
    {id:'kontakt', titel:'Anlagen ohne Ansprechpartner vor Ort', warum:'Der Techniker sieht in der App, wen er vor Ort anrufen kann. Wird beim Planen automatisch vorgeschlagen.',
      rows:proAnlage(a => { const kt = a.kontakt || {}; const fehlt = [!kt.name && 'Name', !kt.tel && 'Telefon'].filter(Boolean); return {n:fehlt.length, was:fehlt.join(' und ')+' fehlt'}; })}
  ];
}
function lueckenPanel(){
  const L = luecken().filter(x => x.rows.length);
  if(!L.length) return '';
  return `<section class="panel"><div class="panel-h"><h2>Bitte ergänzen</h2><span class="muted small">fehlende Angaben in den Stammdaten</span></div>
    <div class="luecken">${L.map(x => `<button class="lueck" data-act="luecken" data-v="${x.id}"><span class="n">${x.rows.length}</span><span><b>${x.titel}</b><span class="t2">${x.rows.length===1 ? '1 Anlage' : x.rows.length+' Anlagen'}</span></span><span class="muted" aria-hidden="true">›</span></button>`).join('')}</div></section>`;
}
function vLuecken(){
  const L = luecken(), x = L.find(y => y.id===UI.lf) || L.find(y => y.rows.length) || L[0];
  const rows = x.rows.slice().sort((p,q) => cmpDe(ctx(p.a.id).o.nr, ctx(q.a.id).o.nr));
  return `<button class="back" data-act="go" data-v="start">← Start</button>
  <div class="head"><div><h1>Bitte ergänzen</h1><p class="sub">${h(x.warum)}</p></div></div>
  <div class="chips">${L.map(y => `<button class="chip ${y.id===x.id?'on':''}" data-act="luecken" data-v="${y.id}">${h(y.titel)} ${y.rows.length}</button>`).join('')}</div>
  <section class="panel">${rows.length ? `<div class="tbl-wrap"><table><thead><tr><th>Objekt</th><th>Kunde</th><th>Was fehlt</th><th></th></tr></thead><tbody>
    ${rows.map(r => { const {o,k} = ctx(r.a.id); return `<tr>
      <td><span class="code">${h(o.nr)}</span> ${h(o.name)}<span class="t2">${h(o.ort)}</span></td><td>${h(kName(k))}</td><td>${h(r.was)}</td>
      <td style="text-align:right">${x.id==='kontakt' ? `<button class="btn sm pri" data-act="kontaktedit" data-a="${r.a.id}">Eintragen</button>` : `<button class="btn sm" data-act="anlage" data-id="${r.a.id}">Anlage öffnen</button>`}</td></tr>`; }).join('')}
  </tbody></table></div>` : `<div class="empty">Hier fehlt nichts mehr.</div>`}</section>`;
}
function kontaktModal(aid){
  const {a,o} = ctx(aid), kt = a.kontakt || {};
  UI.ktEdit = aid;
  openModal(`<h2>Ansprechpartner vor Ort</h2><p class="muted" style="margin:0">${h(o.nr)} ${h(o.name)}</p>
    <form data-form="kontakt" style="display:grid;gap:12px">${kontaktFelder(kt.name, kt.tel, aid)}
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Speichern</button></div></form>`);
}

/* ---------- Büro: fällige Komponenten (aus den Kennzahlen) ---------- */
function vFaellig(){
  const art = UI.ff || 'bad';
  const gruppen = S.anlagen.map(a => ({a, ks:kompsOf(a.id).filter(c => st(c).cls===art)})).filter(x => x.ks.length)
    .sort((x,y) => cmpDe(nextDue(x.ks.slice().sort((p,q) => nextDue(p) < nextDue(q) ? -1 : 1)[0]), nextDue(y.ks.slice().sort((p,q) => nextDue(p) < nextDue(q) ? -1 : 1)[0])));
  const n = gruppen.reduce((s,x) => s + x.ks.length, 0);
  return `<button class="back" data-act="go" data-v="start">← Start</button>
  <div class="head"><div><h1>${art==='bad' ? 'Überfällige Komponenten' : 'Fällig in den nächsten 30 Tagen'}</h1><p class="sub">${n} Komponenten in ${gruppen.length} Anlagen</p></div>
    <div class="chips">${[['bad','Überfällig'],['warn','Fällig in 30 Tagen']].map(([v,l]) => `<button class="chip ${art===v?'on':''}" data-act="kpi" data-v="${v}">${l}</button>`).join('')}</div></div>
  <section class="panel">${gruppen.length ? `<div class="tbl-wrap"><table><thead><tr><th>Nummer</th><th>Komponente</th><th>Details</th><th>Fällig</th></tr></thead><tbody>
    ${gruppen.map(({a,ks}) => { const {o,k} = ctx(a.id), oa = offenerAuftrag(a.id); return `<tr class="grp"><td colspan="4"><div class="row" style="justify-content:space-between">
        <span><span class="code">${h(o.nr)}</span> <a href="#" data-act="anlage" data-id="${a.id}" style="font-weight:600">${h(o.name)}</a> <span class="muted small" style="font-weight:400">· ${h(kName(k))} · ${h(o.ort)}</span></span>
        ${oa ? `<button class="btn sm" data-act="auftrag" data-id="${oa.id}">Auftrag ${oa.nr}</button>` : `<button class="btn sm pri" data-act="planen" data-a="${a.id}">Planen</button>`}</div></td></tr>`
      + ks.map(c => { const s = st(c), t = typOf(c); return `<tr class="${kSub(c)}"><td class="mono">${kNr(c)}</td><td>${h(tname(t))}${tcode(t)}</td><td>${h(kText(c))}</td><td>${pill(s.cls, s.label)}<span class="t2">${fmt(nextDue(c))} · ${dueText(s)}</span></td></tr>`; }).join(''); }).join('')}
  </tbody></table></div>` : `<div class="empty">Keine Komponenten in dieser Ansicht.</div>`}</section>`;
}

/* ---------- Büro: Karte ---------- */
function vKarte(){
  const pts = mapPoints(UI.mapF);
  const aktive = S.objekte.filter(objAktiv), total = aktive.length, ohne = aktive.filter(o => !geo(o)).length;
  const sel = UI.mapSel && by(S.objekte, UI.mapSel);
  let side;
  if(sel){
    const g = geo(sel), k = by(S.kunden, sel.kundeId), s = objSt(sel.id);
    const anl = S.anlagen.filter(a => a.objektId===sel.id);
    const near = mapPoints('alle').filter(p => p.o.id!==sel.id).map(p => ({...p, d:km(g,[p.lat,p.lng])})).filter(p => p.d <= 20).sort((a,b) => a.d-b.d);
    side = `<section class="panel">
      <div class="panel-h"><div><div class="eyebrow">${h(k ? k.name : '')}</div><h2><span class="code">${h(sel.nr)}</span> ${h(sel.name)}</h2><div class="muted small">${h(sel.adresse)}, ${h(sel.ort)}</div></div>${pill(s.cls,s.label)}</div>
      <div class="row">${anl.map(a => { const oa = offenerAuftrag(a.id); return `<button class="btn sm" data-act="anlage" data-id="${a.id}">Anlage öffnen</button>` +
        (oa ? `<button class="btn sm" data-act="auftrag" data-id="${oa.id}">Auftrag ${oa.nr}</button>` : `<button class="btn sm pri" data-act="planen" data-a="${a.id}">Auftrag planen</button>`); }).join('')}</div>
      <h2 style="font-size:17px">In der Nähe (20 km)</h2>
      ${near.length ? `<div class="tbl-wrap"><table><tbody>${near.map(p => `<tr class="click" data-act="mapsel" data-id="${p.o.id}"><td><span class="code">${h(p.o.nr)}</span> ${h(p.o.name)}<span class="t2">${h(p.o.ort)}</span></td><td class="mono">${p.d.toFixed(1).replace('.',',')} km</td><td>${pill(p.cls==='none'?'':p.cls, p.label)}</td></tr>`).join('')}</tbody></table></div>`
        : `<div class="empty">Keine weiteren Objekte im Umkreis von 20 km.</div>`}
      <button class="btn ghost sm" data-act="mapsel" data-id="" style="justify-self:start">Auswahl aufheben</button>
    </section>`;
  } else {
    const due = mapPoints('faellig').sort((a,b) => (a.cls==='bad'?0:1)-(b.cls==='bad'?0:1));
    side = `<section class="panel"><h2>Fällige und überfällige Objekte</h2><p class="muted small" style="margin:0">Punkt anklicken, um Umgebung und Auftragsplanung zu sehen.</p>
      ${due.length ? `<div class="tbl-wrap"><table><tbody>${due.map(p => `<tr class="click" data-act="mapsel" data-id="${p.o.id}"><td><span class="code">${h(p.o.nr)}</span> ${h(p.o.name)}<span class="t2">${h(p.o.ort)}</span></td><td>${pill(p.cls,p.label)}</td></tr>`).join('')}</tbody></table></div>` : `<div class="empty">Nichts fällig.</div>`}</section>`;
  }
  return `<div class="head"><div><h1>Karte</h1><p class="sub">${pts.length} von ${total} Objekten angezeigt${ohne ? ` · ${ohne} ohne Kartenposition` : ''}</p></div>
    <div class="chips">${[['alle','Alle'],['faellig','Fällig & überfällig'],['bad','Überfällig'],['auftrag','Mit offenem Auftrag']].map(([v,l]) => `<button class="chip ${UI.mapF===v?'on':''}" data-act="mapf" data-v="${v}">${l}</button>`).join('')}</div></div>
  <div class="grid2 wide-l" style="align-items:start">
    <div style="display:grid;gap:8px">${pts.length ? `<div class="mapbox lmap" data-lmap="full"></div>` : `<div class="empty">Keine Objekte für diesen Filter.</div>`}${legend()}
      <p class="muted small" style="margin:0">Mit Mausrad zoomen, Punkt anklicken für Umgebung und Planung. Bei importierten Foxtag-Daten genaue Adresse, sonst ungefähr nach Ort.</p></div>
    ${side}
  </div>`;
}

