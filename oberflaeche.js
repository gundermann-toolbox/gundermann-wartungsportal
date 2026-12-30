/* ---------- Symbole (einfache Linien, Farbe vom Text) ---------- */
const ICONS = {
  start:'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10', karte:'M9 4L3 6v14l6-2 6 2 6-2V4l-6 2-6-2zM9 4v14M15 6v14',
  kunden:'M4 21V5l8-2v18M12 21h8V9l-8-2M7.5 8h1M7.5 12h1M7.5 16h1M15.5 12h1M15.5 16h1', auftraege:'M9 3h6v3H9zM7 4.5H5V21h14V4.5h-2M8.5 13l2.5 2.5L16 10',
  berichte:'M7 3h7l5 5v13H7zM14 3v5h5M10 13h6M10 17h6', stoerungen:'M12 3l10 18H2zM12 10v5M12 18h.01',
  admin:'M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M14 4v4M8 10v4M16 16v4', info:'M4 4h16v6H4zM4 14h16v6H4zM8 7h.01M8 17h.01',
  woche:'M4 5h16v16H4zM4 10h16M9 3v4M15 3v4M8 14h2M14 14h2M8 17h2', voll:'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', muell:'M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', plus:'M12 5v14M5 12h14', pdf:'M12 4v11M7 10l5 5 5-5M5 20h14', route:'M3 11l18-8-8 18-2-8z', suche:'M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-5-5',
  auge:'M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12zM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z'
};
const STIFT = `<svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14 7l3 3"/></svg>`;
const ico = n => `<svg class="ico-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="${ICONS[n]}"/></svg>`;

/* ---------- GAG: Ansicht „Annette“. Zum Entfernen: diesen Block, ANNETTE_CSS und die Stellen mit „annette“ löschen ---------- */
const AN_TAG = ['Sonntag','Montag','Dienstag','Mittwoch','Donnerstag','Freitag','Samstag'];
const anTag = isoS => `${AN_TAG[new Date(isoS+'T00:00:00').getDay()]}, ${fmt(isoS)}`;
function anListe(q){
  q = (q||'').trim().toLowerCase();
  const rows = S.anlagen.filter(a => !a.stillgelegt).map(a => ({a, ...ctx(a.id)})).filter(r => r.o && r.k);
  if(!q) return '';
  const treffer = rows.filter(r => [r.o.nr, r.o.name, r.o.ort, r.o.adresse, r.k.nr, r.k.name].join(' ').toLowerCase().includes(q));
  if(!treffer.length) return `<p class="an-klein">Dazu habe ich leider nichts gefunden. Vielleicht anders geschrieben? 🌸</p>`;
  return treffer.slice(0,6).map(r => `<button class="an-wahl" data-act="anwahl" data-v="${r.a.id}"><b>${h(r.o.name)}</b><span>${h(r.o.ort)}${kName(r.k)!==r.o.name ? ' · '+h(kName(r.k)) : ''}</span></button>`).join('');
}
function vAnnette(){
  const n = UI.an || (UI.an = {schritt:0, q:'', gross:false});
  const zurueck = `<button class="an-zurueck" data-act="anzurueck">← Einen Schritt zurück</button>`;
  const fuss = `<div class="an-fuss">
    <button class="an-mini" data-act="anbrille">👓 ${n.gross ? 'Lesebrille absetzen' : 'Lesebrille aufsetzen'}</button>
    <button class="an-mini" data-act="ankaffee">☕ Kaffeepause</button>
    <button class="an-mini" data-act="anhilfe">🆘 Hilfe, der Marcel soll kommen!</button></div>`;
  const rahmen = inhalt => `<div class="an ${n.gross ? 'gross' : ''}">${inhalt}${fuss}</div>`;
  if(n.schritt===0) return rahmen(`<div class="an-karte an-mitte">
      <div class="an-blume" aria-hidden="true">🌸</div>
      <h1>Guten Tag, liebe Annette!</h1>
      <p>Hier gibt es nur einen einzigen Knopf. Versprochen.</p>
      <button class="an-riesig" data-act="anstart">Auftrag planen</button>
      <p class="an-klein">Keine Sorge: Hier kann nichts kaputtgehen.</p></div>`);
  if(n.schritt===1) return rahmen(`<div class="an-karte"><div class="an-schritt">Schritt 1 von 3</div><h1>Wo soll gewartet werden?</h1>
      <input id="anq" class="an-eingabe" type="search" value="${h(n.q)}" placeholder="Name oder Wartungsnummer eingeben" aria-label="Name oder Wartungsnummer" autocomplete="off" autofocus>
      <div id="anlist" class="an-liste">${anListe(n.q)}</div>${zurueck}</div>`);
  if(n.schritt===2){ const heute = iso(TODAY);
    return rahmen(`<div class="an-karte"><div class="an-schritt">Schritt 2 von 3</div><h1>Wann soll es sein?</h1>
      <div class="an-liste">${[['Heute',heute],['Morgen',plusTage(heute,1)],['Übermorgen',plusTage(heute,2)],['Nächsten Montag',plusTage(iso(montag(TODAY)),7)]].map(([l,d]) =>
        `<button class="an-wahl" data-act="antag" data-v="${d}"><b>${l}</b><span>${anTag(d)}</span></button>`).join('')}</div>
      <label class="an-klein" for="andat">Oder einen anderen Tag aussuchen:</label>
      <input id="andat" class="an-eingabe" type="date" min="${heute}" aria-label="Anderer Tag">${zurueck}</div>`); }
  if(n.schritt===3) return rahmen(`<div class="an-karte"><div class="an-schritt">Schritt 3 von 3</div><h1>Wer fährt hin?</h1>
      <div class="an-liste">${appUsers().map(t => `<button class="an-wahl" data-act="antech" data-v="${t.id}"><b>${h(t.name)}</b></button>`).join('')}
        <button class="an-wahl" data-act="antech" data-v=""><b>Weiß ich noch nicht</b><span>Das ist auch völlig in Ordnung.</span></button></div>${zurueck}</div>`);
  if(n.schritt===4){ const {o} = ctx(n.anlage);
    return rahmen(`<div class="an-karte an-mitte"><h1>Stimmt das so?</h1>
      <p class="an-satz"><b>${anTag(n.datum)}</b><br>${h(o.name)}, ${h(o.ort)}<br>${n.tech ? `Es fährt: <b>${h(userName(n.tech))}</b>` : 'Der Techniker wird später festgelegt.'}</p>
      <button class="an-riesig" data-act="anok">Ja, genau so!</button>${zurueck}</div>`); }
  return rahmen(`<div class="an-karte an-mitte">${[...Array(14)].map((_,i) => `<span class="an-regen" style="left:${(i*7.3+3)%100}%;animation-delay:${(i%7)*.25}s" aria-hidden="true">🌸</span>`).join('')}
      <div class="an-blume" aria-hidden="true">🎉</div><h1>Das haben Sie wunderbar gemacht!</h1>
      <p class="an-satz">Auftrag <b>${h(n.nr)}</b> ist angelegt.<br>Mehr müssen Sie nicht tun.</p>
      <button class="an-riesig" data-act="anneu">Noch einen planen</button></div>`);
}
const AN_ACT = {
  anstart: () => { UI.an.schritt = 1; UI.an.q = ''; render(); window.scrollTo(0,0); },
  anzurueck: () => { UI.an.schritt = Math.max(0, UI.an.schritt-1); render(); window.scrollTo(0,0); },
  anwahl: d => { UI.an.anlage = d.v; UI.an.schritt = 2; render(); window.scrollTo(0,0); },
  antag: d => { UI.an.datum = d.v; UI.an.schritt = 3; render(); window.scrollTo(0,0); },
  antech: d => { UI.an.tech = d.v; UI.an.schritt = 4; render(); window.scrollTo(0,0); },
  anok: () => { const n = UI.an, a = by(S.anlagen, n.anlage); if(!a) return; const kt = a.kontakt || {};
    const A = auftragNeu({aid:a.id, datum:n.datum, zeit:'', techs:n.tech ? [n.tech] : [], frei:true, umfang:'ganz', ansp:kt.name||'', tel:kt.tel||''});
    n.nr = A.nr; n.schritt = 5; save(); render(); window.scrollTo(0,0); },
  anneu: () => { UI.an.schritt = 1; UI.an.q = ''; render(); window.scrollTo(0,0); },
  anbrille: () => { UI.an.gross = !UI.an.gross; render(); },
  ankaffee: () => openModal(`<h2>☕ Kaffeepause!</h2><p style="margin:0">Die Aufträge warten so lange. Ganz bestimmt.</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-close>Pause beendet</button></div>`),
  anhilfe: () => openModal(`<h2>Keine Sorge, Annette!</h2><p style="margin:0">Der Marcel weiß Bescheid und kommt gleich rüber. Am besten schon mal Kekse hinstellen. 🍪</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-close>Alles klar</button></div>`)
};
document.addEventListener('input', e => { if(e.target.id!=='anq') return; UI.an.q = e.target.value; document.getElementById('anlist').innerHTML = anListe(e.target.value); });
document.addEventListener('change', e => { if(e.target.id==='andat' && e.target.value) AN_ACT.antag({v:e.target.value}); });
/* ---------- Ende GAG Annette ---------- */

/* ---------- Kopfzeile & Navigation ---------- */
const NAV = [['start','Start'],['karte','Karte'],['kunden','Kunden & Anlagen'],['auftraege','Aufträge'],['woche','Wochenplanung'],['berichte','Berichte'],['stoerungen','Störungen'],['admin','Administration']];
function renderChrome(){
  const u = me();
  if(S.mode==='app' && !u.app) S.mode = 'web';
  if(S.mode==='web' && !u.web) S.mode = 'app';
  if(S.mode==='annette' && !u.web) S.mode = 'app';
  document.getElementById('modes').innerHTML = [['web','Büro (Web)'],['app','Techniker (App)'],['annette','🌸 Annette']].map(([m,l]) =>
    `<button data-act="mode" data-v="${m}" class="${S.mode===m?'on':''}" ${(m==='app'?u.app:u.web)?'':'disabled'} aria-pressed="${S.mode===m}">${l}</button>`).join('');
  document.getElementById('who').innerHTML = aktiveUser().map(x => `<option value="${x.id}" ${x.id===u.id?'selected':''}>${h(x.name)} · ${ROLLEN[x.rolle]}</option>`).join('');
  document.getElementById('shell').classList.toggle('appmode', S.mode==='app');
  const cur = {anlage:'kunden', kunde:'kunden', auftrag:'auftraege', faellig:'start', luecken:'start'}[UI.view] || UI.view;
  const band = document.querySelector('.band'), mb = document.getElementById('menubtn');
  band.classList.toggle('appmode-band', S.mode!=='web');
  document.body.classList.toggle('annette-body', S.mode==='annette');
  document.body.classList.toggle('appmode-body', S.mode==='app');
  const lupe = document.querySelector('.top-in .gsuche .lupe'); if(lupe && !lupe.innerHTML) lupe.innerHTML = ico('suche');
  // Am Handy stehen Suche, Ansicht und Benutzer im aufklappbaren Menü
  const extra = `<div class="navextra">
    ${S.mode!=='web' ? '' : `<div class="gsuche"><span class="lupe" aria-hidden="true">${ico('suche')}</span><input type="search" data-gq placeholder="Kunde, Objekt, Auftrag" aria-label="Suchen" autocomplete="off"><div class="gres" hidden></div></div>`}
    <div class="modes" role="group" aria-label="Ansicht">${document.getElementById('modes').innerHTML}</div>
    <label>Angemeldet als<select data-whosel>${document.getElementById('who').innerHTML}</select></label>
    <span class="demo" style="justify-self:start;color:#fff;border-color:rgba(255,255,255,.6)">Prototyp</span></div>`;
  band.classList.toggle('open', !!UI.menu);
  if(S.mode==='app'){
    mb.innerHTML = `<span>Techniker-App · ${h(u.name)}</span><span class="ico" aria-hidden="true">${UI.menu ? '✕' : '☰'}</span>`;
    document.getElementById('nav').innerHTML = `<span class="bandlabel">Techniker-App · ${h(u.name)}</span>` + extra; return;
  }
  if(S.mode==='annette'){
    mb.innerHTML = `<span>🌸 Annette</span><span class="ico" aria-hidden="true">${UI.menu ? '✕' : '☰'}</span>`;
    document.getElementById('nav').innerHTML = `<span class="bandlabel">Annettes Ansicht</span>` + extra; return;
  }
  const aktuell = (NAV.find(([v]) => v===({anlage:'kunden', kunde:'kunden', auftrag:'auftraege', faellig:'start', luecken:'start'}[UI.view] || UI.view)) || NAV[0])[1];
  mb.innerHTML = `<span>${UI.menu ? 'Menü' : h(aktuell)}</span><span class="ico" aria-hidden="true">${UI.menu ? '✕' : '☰'}</span>`;
  mb.setAttribute('aria-expanded', !!UI.menu);
  mb.setAttribute('aria-label', UI.menu ? 'Menü schließen' : 'Menü öffnen');
  document.getElementById('nav').innerHTML = NAV.filter(([v]) => v!=='admin' || u.rolle==='admin').map(([v,l]) => {
    let extra = '';
    if(v==='stoerungen'){ const c = offeneSt().length; if(c) extra = `<span class="cnt">${c}</span>`; }
    if(v==='auftraege'){ const c = S.auftraege.filter(a => a.status==='laeuft').length; if(c) extra = `<span class="cnt live" title="laufende Aufträge">${c}</span>`; }
    return `<button data-act="go" data-v="${v}" class="${cur===v?'on':''}" ${cur===v?'aria-current="page"':''}>${ico(v)}${l}${extra}</button>`;
  }).join('') + extra;
}

