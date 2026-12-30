/* ---------- Techniker-App ---------- */
function myJobs(){
  const u = me();
  return S.auftraege.filter(a => a.status!=='planung' && a.techIds.includes(u.id));
}
function appShell(bar, body, foot){
  return `<div class="appwrap">${bar}<div class="appbody">${body}</div>${foot ? `<div class="appact">${foot}</div>` : ''}</div>`;
}
const appBar = (title, sub, back) => `<div class="appbar">${back ? `<button data-act="appback" data-v="${back}" aria-label="Zurück">‹</button>` : ''}<div><b>${title}</b>${sub ? `<small>${sub.replace(/ · $/, '')}</small>` : ''}</div>${speicherHtml()}</div>`;
/* Speicheranzeige in der App: grün gespeichert, gelb ohne Netz (trotzdem auf dem Handy gespeichert), rot bei Fehler */
function speicherHtml(){
  const z = UI.spZ; if(!z) return `<span class="spst" id="spst" role="status" aria-live="polite"></span>`;
  const off = navigator.onLine === false, alt = Date.now() - (UI.spZeit||0) > 3000;
  const [kl, txt] = z==='fehler' ? ['err', '⚠ Nicht gespeichert!'] : off ? ['off', 'Offline · auf dem Handy gespeichert'] : ['ok', '✓ Gespeichert'];
  return `<span class="spst ${kl} ${alt && z!=='fehler' ? 'alt' : ''}" id="spst" role="status" aria-live="polite">${txt}</span>`;
}
function speicherZeigen(){ const el = document.getElementById('spst'); if(el) el.outerHTML = speicherHtml(); clearTimeout(UI.spT); UI.spT = setTimeout(() => { const e2 = document.getElementById('spst'); if(e2) e2.outerHTML = speicherHtml(); }, 3100); }
addEventListener('online', speicherZeigen); addEventListener('offline', speicherZeigen);
/* Route zum Objekt: ein Knopf. Android und PC öffnen Google Maps mit der Route,
   das iPhone die Karten-App. Ziel ist die Adresse, ohne Adresse die gespeicherte Kartenposition. */
function routeKnoepfe(o){
  const adresse = [o.adresse, o.ort].filter(Boolean).join(', ');
  const g = geo(o);
  const ziel = adresse || (g ? g[0].toFixed(5)+','+g[1].toFixed(5) : '');
  if(!ziel) return '';
  const href = /iPhone|iPad|iPod/i.test(navigator.userAgent)
    ? 'https://maps.apple.com/?dirflg=d&daddr=' + encodeURIComponent(ziel)
    : 'https://www.google.com/maps/dir/?api=1&travelmode=driving&destination=' + encodeURIComponent(ziel);
  return `<a class="btn pri block" href="${h(href)}" target="_blank" rel="noopener">${ico('route')} Route starten</a>`;
}
/* Auftrag vor Ort: Techniker legt selbst einen Auftrag an, wenn das Büro keinen geplant hat */
function appNeuListe(){
  const q = (UI.app.nq || '').trim().toLowerCase();
  if(q.length < 2) return `<div class="empty">Mindestens 2 Zeichen eingeben, z. B. Wartungsnummer, Kunde oder Ort.</div>`;
  const rows = S.anlagen.filter(a => !a.stillgelegt).map(a => ({a, ...ctx(a.id)})).filter(r => r.o && r.k && [r.o.nr, r.o.name, r.o.ort, r.o.adresse, r.k.nr, r.k.name].join(' ').toLowerCase().includes(q)).slice(0, 30);
  if(!rows.length) return `<div class="empty">Keine Anlage gefunden.</div>`;
  return rows.map(({a,o,k}) => { const s = anlSt(a.id), oa = offenerAuftrag(a.id); return `
    <button class="krow" data-act="appneuwahl" data-id="${a.id}"><span><b><span class="code">${h(o.nr)}</span> ${h(o.name)}</b><span class="muted small" style="display:block">${h(kName(k))} · ${h(o.ort)}${oa ? ' · Auftrag '+h(oa.nr)+' offen' : ''}</span></span>${pill(s.cls, s.label)}</button>`; }).join('');
}
function vAppNeu(){
  const u = me();
  if(!UI.app.neuAnlage) return appShell(appBar('Auftrag vor Ort', 'Anlage suchen', 'liste'),
    `<div class="card"><input type="search" id="appneuq" data-in="appneuq" value="${h(UI.app.nq||'')}" placeholder="Wartungsnummer, Kunde oder Ort" aria-label="Anlage suchen" autofocus>
      <span class="small muted">Nur nutzen, wenn das Büro keinen Auftrag geplant hat. Das Büro bekommt einen Hinweis zum Prüfen.</span></div>
     <div id="neulist" style="display:grid;gap:8px">${appNeuListe()}</div>`);
  const {a,o,k} = ctx(UI.app.neuAnlage), oa = offenerAuftrag(a.id), ks = kompsOf(a.id);
  const faellig = ks.filter(c => ['bad','warn'].includes(st(c).cls) || !c.letzte).length;
  const info = `<div class="card"><div><b style="font-size:17px">${h(o.name)}</b><div class="muted small">${h(o.adresse)}, ${h(o.ort)}</div></div>${routeKnoepfe(o)}
    <div class="small"><span class="muted">Kunde:</span> ${h(kName(k))}<br><span class="muted">Objekt:</span> ${h(o.nr)} · ${ks.length} Komponenten</div></div>`;
  if(oa){
    const meins = oa.techIds.includes(u.id);
    return appShell(appBar('Auftrag vor Ort', h(o.nr), 'neu'),
      info + `<div class="card" style="border-color:var(--warn)"><b>Für diese Anlage gibt es schon einen offenen Auftrag</b>
        <div class="small">${h(oa.nr)} · ${aDatum(oa)} · ${statusPill(oa.status)}<br>Techniker: ${h(techNames(oa.techIds))}</div>
        <div class="small muted">Damit nichts doppelt angelegt wird, arbeitest du in diesem Auftrag weiter.</div></div>`,
      `<button class="btn pri block" data-act="appneuvorhanden" data-id="${oa.id}">${meins ? 'Diesen Auftrag öffnen' : 'Mich zuteilen und öffnen'}</button>`);
  }
  return appShell(appBar('Auftrag vor Ort', h(o.nr), 'neu'),
    info + `<div class="card"><b>Was wird geprüft?</b>
      <label class="small" style="display:flex;gap:8px;align-items:center"><input type="radio" name="nUmfang" value="ganz" checked> Ganze Anlage (${ks.length} Komponenten)</label>
      <label class="small" style="display:flex;gap:8px;align-items:center"><input type="radio" name="nUmfang" value="faellig" ${faellig ? '' : 'disabled'}> Nur fällige Komponenten (${faellig})</label></div>`,
    `<button class="btn pri block" data-act="appneuanlegen" ${ks.length ? '' : 'disabled'}>Auftrag anlegen und starten</button>`);
}
function vApp(){
  const u = me(), A = curA(); let sc = UI.app.screen;
  if(sc==='neu') return vAppNeu();
  if(sc==='liste' || !A){
    const jobs = myJobs();
    const T = {heute:a => a.status==='laeuft' || (a.status==='geplant' && a.datum <= iso(TODAY)), bald:a => a.status==='geplant' && a.datum > iso(TODAY), erledigt:a => a.status==='erledigt' && tageSeit(a.erstGesendet || a.abgeschlossen || a.datum) <= ERLEDIGT_TAGE};
    const list = jobs.filter(T[UI.app.tab]).sort((x,y) => (x.datum+x.zeit) < (y.datum+y.zeit) ? -1 : 1);
    if(UI.app.tab==='erledigt') list.reverse();
    const cnt = k => jobs.filter(T[k]).length;
    return appShell(appBar('Meine Aufträge', h(u.name)+' · '+fmt(iso(TODAY))),
      `<div class="chips apptabs">${[['heute','Heute'],['bald','Demnächst'],['erledigt','Erledigt']].map(([v,l]) => `<button class="chip ${UI.app.tab===v?'on':''}" data-act="apptab" data-v="${v}">${l} ${cnt(v)}</button>`).join('')}</div>
      ${u.eigen ? `<button class="btn block" data-act="appneu" style="border-style:dashed;border-width:2px">+ Auftrag vor Ort anlegen</button>` : ''}
      ${list.length ? list.map(a => { const {o} = ctx(a.anlageId); const ks = auftragKomps(a); const done = ks.filter(c => a.pr[c.id] && a.pr[c.id].done).length; return `
        <button class="jcard" data-act="appopen" data-id="${a.id}">
          <span class="top2"><span class="mono">${a.nr} · ${aDatum(a)}</span>${statusPill(a.status)}</span>
          <b>${h(o.name)}</b>
          <span class="muted small">${h(o.adresse)}, ${h(o.ort)}</span>
          <span class="muted small">${ks.length} Komponenten${a.status==='laeuft' ? ` · ${done} geprüft` : ''}${a.techIds.length > 1 ? ' · mit '+h(a.techIds.filter(x => x!==u.id).map(userName).join(', ')) : ''}${(by(S.anlagen,a.anlageId).dateien||[]).length ? ` · ${by(S.anlagen,a.anlageId).dateien.length} Dokumente` : ''}</span>
        </button>`; }).join('') : `<div class="empty">${UI.app.tab==='heute' ? 'Heute keine Aufträge. Neue Aufträge vom Büro erscheinen hier automatisch.' : 'Keine Aufträge.'}</div>`}
      ${UI.app.tab==='erledigt' ? `<div class="small muted" style="text-align:center">Hier stehen die letzten ${ERLEDIGT_TAGE} Tage. Ältere Berichte hat das Büro.</div>` : ''}`);
  }
  const {a,o,k} = ctx(A.anlageId);
  const ks = auftragKomps(A), done = ks.filter(c => A.pr[c.id] && A.pr[c.id].done).length;
  // Prüfen und Abschluss nur, solange der Auftrag läuft (z. B. nicht über Zurück nach dem Abschicken)
  if(A.status==='laeuft' && A.korrektur && A.korrVon && A.korrVon!==u.id) return appShell(appBar(A.nr, h(o.nr)+' '+h(o.name), 'liste'),
    `<div class="card"><b>Wird gerade von ${h(userName(A.korrVon))} korrigiert.</b><div class="small muted">Nur wer die Korrektur gestartet hat, kann darin weiterarbeiten. Das Büro kann sie abbrechen.</div></div>`,
    `<button class="btn pri block" data-act="appback" data-v="liste">Zu meinen Aufträgen</button>`);
  if(A.status==='planung' || !A.techIds.includes(u.id) && u.rolle!=='admin') return appShell(appBar(A.nr, h(o.nr)+' '+h(o.name), 'liste'),
    `<div class="card"><b>Dieser Auftrag liegt nicht mehr bei dir.</b><div class="small muted">${A.status==='planung' ? 'Das Büro hat ihn zurückgezogen.' : 'Du bist nicht mehr eingeteilt.'} Bereits erfasste Prüfungen bleiben erhalten.</div></div>`,
    `<button class="btn pri block" data-act="appback" data-v="liste">Zu meinen Aufträgen</button>`);
  if(A.status!=='laeuft' && (sc==='komp' || sc==='abschluss')){ UI.app.screen = sc = 'auftrag'; UI.navErsetzen = true; UI.umgeleitet = true; }
  if(sc==='auftrag'){
    let lastG = 0;
    const geplant = A.status==='geplant';
    const kopf = `<div class="card"><div><b style="font-size:17px">${h(o.name)}</b><div class="muted small">${h(o.adresse)}, ${h(o.ort)}</div></div>${routeKnoepfe(o)}
      ${geplant ? `<button class="btn pri block" data-act="appstart">Auftrag starten</button>` : ''}
      <div class="small"><span class="muted">Kunde:</span> ${h(k.name)}<br><span class="muted">Termin:</span> ${aDatum(A)}${kontaktText(A) ? `<br><span class="muted">Ansprechpartner:</span> ${kontaktText(A)}` : ''}${a.hinweis ? `<br><span class="muted">Hinweis:</span> ${h(a.hinweis)}` : ''}</div></div>`;
    const extras = ((a.notizen||[]).length ? `<div class="card"><b>Notizen</b>${notizList(a, true)}</div>` : '')
      + ((a.dateien||[]).length ? `<div class="card"><b>Dokumente zur Anlage</b>${dokList(a, true)}</div>` : '');
    const info = kopf + extras;
    // Geplant: „Auftrag starten“ direkt unter „Route starten“, darunter die Komponenten
    if(geplant) return appShell(appBar(A.nr, 'Wartung · '+h(o.nr), 'liste'),
      kopf + `<div class="card"><b>${ks.length} Komponenten zu prüfen</b>${ks.map(c => `<div class="small ${c.sub ? 'ksubk' : ''}">${kNr(c)} ${h(tname(typOf(c)))} · ${h(kText(c))}</div>`).join('')}</div>` + extras);
    if(A.status==='erledigt') return appShell(appBar(A.nr, 'Wartung · '+h(o.nr), 'liste'),
      info + `<div class="card">${pill('ok','Bericht übermittelt')}<div class="small">Am ${fmt(A.erstGesendet || A.abgeschlossen)} ans Büro geschickt${A.korrektur ? `, korrigierte Fassung ${A.korrektur}` : ''}. Das Büro hat den Bericht als PDF.</div>
        ${korrekturMoeglich(A) ? `<div class="small muted">${A.korrekturFrei ? 'Das Büro hat den Bericht zur Korrektur freigegeben.' : `Korrigieren ist noch bis ${fmt(korrekturBis(A))} möglich.`}</div>` : ''}</div>`,
      `<button class="btn block" data-act="appvorschau">${ico('pdf')} Bericht ansehen / als PDF speichern</button>
       ${korrekturMoeglich(A) ? `<button class="btn pri block" data-act="korrektur">Bericht korrigieren</button>` : ''}`);
    return appShell(appBar(A.nr, `${done} von ${ks.length} geprüft · ${h(o.nr)}`, 'liste'),
      info + `<div class="prog"><i style="width:${ks.length ? done/ks.length*100 : 0}%"></i></div>
      <div class="card" style="gap:8px">
        <input type="search" id="appq" data-in="appq" value="${h(UI.app.q||'')}" placeholder="Nummer, Typ, Standort, S/N" aria-label="Komponenten suchen">
        <div class="row"><button class="btn sm" data-act="appgrp" data-v="alle-zu">Alle Gruppen zuklappen</button><button class="btn sm" data-act="appgrp" data-v="alle-auf">Alle aufklappen</button></div>
      </div>
      <div id="klist" style="display:grid;gap:14px">${appKompList(A)}</div>`,
      `<button class="btn pri block" data-act="appabschluss" ${done?'':'disabled'}>${A.korrektur ? 'Korrektur abschließen' : 'Abschließen'} (${done}/${ks.length})</button>
       ${A.korrektur && A.korrSnap ? `<button class="btn ghost block" data-act="korrabbruch">Korrektur abbrechen</button>` : ''}`);
  }
  if(sc==='komp'){
    const c = by(S.komponenten, UI.app.komp), t = typOf(c), p = prOf(A, c.id);
    const kst = stoerOffen(c.id);
    return appShell(appBar(`${kNr(c)} ${h(tname(t))}`, h(kText(c)), 'auftrag'),
      `${(a.dateien||[]).length ? `<details class="card"><summary style="font-weight:600;cursor:pointer">Dokumente zur Anlage (${a.dateien.length})</summary>${dokList(a, true)}</details>` : ''}
      ${c.hinweis ? `<div class="card" style="border-color:var(--warn)"><b style="color:var(--warn)">Hinweis</b><div class="small">${h(c.hinweis)}</div></div>` : ''}
      ${kst.length ? `<div class="card" style="border-color:var(--bad)"><b style="color:var(--bad)">Offene Störungen an dieser Komponente</b>${kst.map(x => `<div class="small"><b>#${x.nr} ${h(x.titel)}</b> · ${h(x.schwere)}${x.text ? `<br><span style="white-space:pre-wrap">${h(x.text)}</span>` : ''}</div>`).join('')}</div>` : ''}
      <div class="card clist">${clFor(A,c).map(x => feldRow(A,c,x)).join('')}</div>
      <div class="card"><b>Fotos</b><div class="fotos">${p.fotos.map((f,i) => `<div class="foto"><img src="${f}" alt="Foto ${i+1}"><button data-act="fotodel" data-c="${c.id}" data-i="${i}" aria-label="Foto entfernen">×</button></div>`).join('')}
        <label class="btn sm upl">Foto aufnehmen<input type="file" accept="image/*" capture="environment" data-foto="${c.id}"></label></div></div>`,
      `<button class="btn pri block" data-act="appkdone" data-c="${c.id}">Prüfung speichern</button>
       ${p.done ? `<button class="btn ghost block" data-act="kundone" data-c="${c.id}">Wieder auf „nicht geprüft“ setzen</button>` : ''}
       <div class="row" style="justify-content:space-between"><button class="btn ghost" data-act="allio" data-c="${c.id}">${(p.allio||[]).length ? 'i.O. wieder zurücknehmen' : 'Offene Punkte i.O. setzen'}</button><button class="btn danger" data-act="stoerneu" data-c="${c.id}" data-nr="${A.nr}">Störung melden</button></div>`);
  }
  if(sc==='abschluss') return appShell(appBar('Abschluss', A.nr+' · '+h(o.nr), 'auftrag'),
    `<div class="card"><b>${done} von ${ks.length} Komponenten geprüft</b>${done < ks.length ? `<div class="small muted">Nicht geprüfte Komponenten erscheinen im Bericht als offen.</div>` : ''}</div>    <div class="card"><label class="f" for="pbem">Bemerkung zum Bericht<textarea id="pbem" data-in="bem" placeholder="z. B. Kunde über Störungen informiert">${h(A.bem)}</textarea></label>
</div>
    ${['cl-vor','cl-nach'].map(id => { const cl = by(S.checklisten, id); if(!cl || !cl.felder.length) return ''; const pc = {id:'_'+id};
      return `<div class="card clist"><b>${h(cl.name)}</b>${zusatzFelder(A, id).map(x => feldRow(A, pc, x)).join('')}</div>`; }).join('')}
    <div class="card"><div class="f">Unterschrift Techniker<canvas class="sig" data-sig="sigTech" aria-label="Unterschriftenfeld Techniker"></canvas>
      <div class="signame">${h(A.sigName || me().name)} · Gundermann GmbH</div>
      <div class="row"><button class="btn sm" data-act="sigvoll">${ico('voll')} Vollbild zum Unterschreiben</button><button class="btn sm sigdel" data-act="sigclear" data-k="sigTech">${ico('muell')} Löschen</button></div></div></div>`,
    `<button class="btn block" data-act="appvorschau">${ico('auge')} Bericht ansehen und als PDF speichern</button>
     <button class="btn pri block" data-act="appsend">${A.korrektur ? 'Korrigierte Fassung ans Büro schicken' : 'Bericht ans Büro schicken'}</button>`);
  if(sc==='vorschau') return appShell(appBar('Berichtsvorschau', A.nr+' · '+h(o.nr), A.status==='laeuft' ? 'abschluss' : 'auftrag'),
    `<div style="overflow-x:auto">${A.status==='laeuft' ? vBericht(A) : berichtHtml(aktBericht(A), A)}</div>`,
    `<button class="btn ${A.status==='laeuft' ? '' : 'pri'} block" data-act="pdf">${ico('pdf')} Als PDF speichern</button>
     ${A.status==='laeuft' ? `<button class="btn pri block" data-act="appsend">${A.korrektur ? 'Korrigierte Fassung ans Büro schicken' : 'Bericht ans Büro schicken'}</button>` : ''}`);
  if(sc==='gesendet'){
    const b = aktBericht(A);
    const n = S.stoerungen.filter(x => x.auftragNr===A.nr).length;
    return appShell(appBar('Bericht verschickt', A.nr),
      `<div class="okbig"><div class="tick">✓</div><b style="font-size:18px">${A.korrektur ? 'Danke, die korrigierte Fassung ist beim Büro.' : 'Danke, der Bericht ist beim Büro.'}</b>
       <div class="small muted">${h(b ? b.datei : '')}<br>im Kundenordner gespeichert und per E-Mail an ${h(S.settings.bueroMail)}${n ? `<br>${n} Störung${n>1?'en':''} erfasst` : ''}<br>Korrigieren ist bis ${fmt(korrekturBis(A))} möglich.</div></div>`,
      `<button class="btn block" data-act="appvorschau">${ico('pdf')} Bericht als PDF speichern</button>
       <button class="btn pri block" data-act="appback" data-v="liste">Zurück zu meinen Aufträgen</button>`);
  }
  return '';
}
function appKompList(A){
  const q = (UI.app.q||'').trim().toLowerCase();
  const zu = (UI.app.zu = UI.app.zu || {})[A.id] = UI.app.zu[A.id] || {};
  const ks = auftragKomps(A).filter(c => !q || [kNr(c), tname(typOf(c)), typLabel(typOf(c)), gname(c.gruppe), c.standort, kText(c), c.sn, c.baujahr].join(' ').toLowerCase().includes(q));
  if(!ks.length) return `<div class="empty">Keine Komponente passt zu „${h(UI.app.q)}“.</div>`;
  const gruppen = [...new Set(ks.map(c => c.gruppe))];
  return gruppen.map(g => {
    const gk = ks.filter(c => c.gruppe===g), gd = gk.filter(c => A.pr[c.id] && A.pr[c.id].done).length;
    const offen = q || !zu[g];
    const plus = A.status==='laeuft' && !A.korrektur, stift = A.status==='laeuft';
    return `<section class="gblock"><div class="gkopf"><button class="gtoggle" data-act="appgrp" data-v="${g}" aria-expanded="${!!offen}">
        <span>${offen ? '▾' : '▸'} Gruppe ${g} · ${gname(g)}</span><span class="small">${gd}/${gk.length} geprüft</span></button>
        ${plus ? `<button class="gplus" data-act="appkneu" data-g="${g}" aria-label="Komponente in Gruppe ${g} hinzufügen" title="Komponente hinzufügen">+</button>` : ''}</div>
      ${offen ? `<div class="glist">` + gk.map(c => { const t = typOf(c); return `<div class="kzeile ${c.sub ? 'ksubk' : ''}"><button class="krow" data-act="appkomp" data-c="${c.id}"><span><b><span class="mono">${kNr(c)}</span> ${h(tname(t))}${tcode(t)}${A.nachtrag && A.nachtrag[c.id] ? ' <span class="pill warn">neu</span>' : ''}</b><span class="muted small" style="display:block">${h(kText(c))}${c.sn ? ' · S/N '+h(c.sn) : ''}</span>${c.hinweis ? `<span class="small" style="display:block;color:var(--warn);font-weight:600">Hinweis: ${h(c.hinweis)}</span>` : ''}</span>${kompState(A,c)}</button>${stift ? `<button class="kedit-mini" data-act="appkedit" data-c="${c.id}" aria-label="Angaben von ${kNr(c)} bearbeiten" title="Angaben bearbeiten"><svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 20h4L19 9a2.1 2.1 0 0 0-3-3L5 17z"/><path d="M14 7l3 3"/></svg></button>` : ''}</div>`; }).join('') + `</div>` : ''}</section>`;
  }).join('');
}
function kompState(A,c){
  const p = A.pr[c.id];
  const ka = korrAlt(A), st = stoerOffen(c.id).some(x => x.auftragNr===A.nr && !(ka.has(x.id) && !ka.get(x.id)));
  if(p && p.done) return st || kompErgebnis(A,c)==='mangel' ? pill('bad', st ? 'Störung' : 'Mangel') : pill('ok','OK');
  if(st) return pill('bad','Störung, noch prüfen');
  const n = p ? Object.values(p.f).filter(x => x.v!=null && x.v!=='' && x.v!==false).length : 0;
  return n ? pill('acc','in Arbeit') : pill('','offen');
}
/* Letzter Messwert derselben Komponente aus einem früheren, abgeschlossenen Auftrag */
function letzterWert(A, c, fid){
  const frueher = S.auftraege.filter(x => x.id!==A.id && x.status==='erledigt' && x.pr && x.pr[c.id] && x.pr[c.id].f && x.pr[c.id].f[fid]
      && String(x.pr[c.id].f[fid].v||'').trim() && (x.abgeschlossen||x.datum) <= (A.status==='laeuft' ? iso(TODAY) : (A.abgeschlossen||A.datum)))
    .sort((x,y) => (x.abgeschlossen||x.datum) < (y.abgeschlossen||y.datum) ? 1 : -1)[0];
  return frueher ? {v:frueher.pr[c.id].f[fid].v, datum:frueher.abgeschlossen||frueher.datum, nr:frueher.nr} : null;
}
const vglText = (vg, x) => `Letztes Mal: ${h(vg.l.v)} ${h(x.einheit)} (${fmt(vg.l.datum)})`
  + (vg.abw!=null && vg.abw!==0 ? ` · ${vg.abw > 0 ? '+' : ''}${vg.abw} %${vg.auffaellig ? ' – bitte prüfen' : ''}` : '');
function wertVergleich(A, c, x, jetzt){
  const l = letzterWert(A, c, x.id); if(!l) return null;
  const a = messNum(l.v), n = messNum(jetzt);
  let abw = null;
  if(!isNaN(a) && !isNaN(n) && String(jetzt||'').trim()){ abw = a===0 ? (n===0 ? 0 : null) : Math.round((n-a)/Math.abs(a)*100); }
  return {l, abw, auffaellig: abw!=null && Math.abs(abw) >= 25};
}
const grenzText = (x, over) => (x.ab ? `Tausch ab ${x.max} ${h(x.einheit)}` : `Grenzwert ≤ ${x.max} ${h(x.einheit)}`) + (over ? (x.ab ? ' erreicht, Melder tauschen (wird als Störung erfasst)' : ' überschritten, wird als Störung erfasst') : '');
function feldRow(A,c,x){
  if(x.typ==='ueberschrift') return `<div class="fh">${h(x.label)}</div>`;
  const d = prOf(A,c.id).f[x.id] || {};
  const attrs = `data-c="${c.id}" data-f="${x.id}"`;
  let ctl = '';
  const seg = opts => `<div class="seg">${opts.map(([v,l]) => `<button data-act="setf" ${attrs} data-v="${v}" class="${d.v===v?v:''}" aria-pressed="${d.v===v}">${l}</button>`).join('')}</div>`;
  if(x.typ==='ionv') ctl = seg([['io','i.O.'],['nio','n.i.O.'],['nv','n.v.']]);
  if(x.typ==='ion') ctl = seg([['io','i.O.'],['nio','n.i.O.']]);
  if(x.typ==='janein') ctl = seg([['ja','Ja'],['nein','Nein']]);
  if(x.typ==='janeinnv') ctl = seg([['ja','Ja'],['nein','Nein'],['nv','n.v.']]);
  if(x.typ==='checkbox') ctl = `<button class="cbx ${d.v?'on':''}" data-act="setf" ${attrs} data-v="toggle" aria-pressed="${!!d.v}">${d.v ? '✓ Erledigt' : 'Erledigt?'}</button>`;
  if(x.typ==='wert'){ const vg = wertVergleich(A, c, x, d.v);
    ctl = `<span class="val"><input inputmode="decimal" data-in="fv" ${attrs} value="${h(d.v||'')}" aria-label="${h(x.label)}"><span>${h(x.einheit)}</span></span>`
      + (vg ? `<div class="mvgl ${vg.auffaellig?'abw':''}" data-vgl="${c.id}-${x.id}">${vglText(vg, x)}</div>` : ''); }
  if(x.typ==='text') return `<div class="pp"><label class="f" for="t-${c.id}-${x.id}">${h(x.label)}<textarea id="t-${c.id}-${x.id}" data-in="fv" ${attrs} style="min-height:44px">${h(d.v||'')}</textarea></label></div>`;
  return `<div class="pp">
    <div>${h(x.label)}${x.max!=null ? `<div class="hint" ${d.over ? 'style="color:var(--bad);font-weight:600"' : ''}>${grenzText(x, d.over)}</div>` : ''}</div>
    <div class="ctl">${ctl}</div>
    ${d.v==='nio' ? `<div class="mng">
      <textarea data-in="fm" ${attrs} placeholder="Bemerkung, z. B. was zu tun ist (optional)" aria-label="Bemerkung zu diesem Punkt" style="min-height:44px">${h(d.m||'')}</textarea>
      <span class="small">Wird beim Abschicken in <b>einer</b> Störung für diese Komponente zusammengefasst.</span>
    </div>` : ''}
  </div>`;
}
function stoerPunkte(A, c){
  const punkte = []; let abschnitt = '';
  const p = A.pr[c.id]; if(!p) return punkte;
  clFor(A,c).forEach(x => {
    if(x.typ==='ueberschrift'){ abschnitt = x.label; return; }
    const d = p.f[x.id]; if(!d) return;
    const wo = abschnitt ? `${abschnitt}: ${x.label}` : x.label;
    if(d.v==='nio') punkte.push(`• ${wo}${d.m ? ' – '+d.m.trim() : ''}`);
    if(d.over) punkte.push(`• ${wo}: ${d.v} ${x.einheit} (${x.ab ? `Tausch ab ${x.max} ${x.einheit} erforderlich` : `Grenzwert ${x.max} ${x.einheit} überschritten`})`);
  });
  return punkte;
}
const stoerTitel = punkte => punkte.length===1 ? punkte[0].replace(/^• /,'').split(' – ')[0] : `${punkte.length} Prüfpunkte nicht in Ordnung`;
function korrekturAbbrechen(A){
  const sn = JSON.parse(A.korrSnap); A.pr = sn.pr; A.bem = sn.bem; A.sigTech = sn.sigTech; A.sigName = sn.sigName; A.korrekturFrei = sn.korrekturFrei;
  if(sn.kompIds) A.kompIds = sn.kompIds;
  if(sn.stIds){ const bleibt = new Set(sn.stIds); S.stoerungen = S.stoerungen.filter(x => x.auftragNr!==A.nr || bleibt.has(x.id)); } // in der Korrektur gemeldete Störungen wieder weg
  delete A.korrSnap; delete A.korrVon; A.korrektur = Math.max(0, (A.korrektur||1) - 1); A.status = 'erledigt';
  A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${me().name} hat die Korrektur abgebrochen`);
}
/* Beim Abschicken einer Korrektur: Folgen der letzten Fassung zurücknehmen. Was das Büro an einer Störung schon bearbeitet hat, bleibt. */
function korrekturFolgenZuruecknehmen(A){
  const alt = new Map();
  (A.autoSt||[]).forEach(x => { const st = by(S.stoerungen, x.id); if(st) alt.set(st.kompId, {st, zusatz:x.zusatz||null}); });
  A.autoSt = [];
  Object.entries(A.letzteVorher||{}).forEach(([cid, v]) => { const c = by(S.komponenten, cid); if(c && c.letzte===A.abgeschlossen) c.letzte = v; });
  return alt;
}
// Automatische Folge der letzten Fassung entfernen, wenn die Komponente jetzt in Ordnung ist. Vom Büro Bearbeitetes bleibt.
function korrAltWeg(e){
  const st = e.st;
  if(e.zusatz){ st.text = st.text.replace('\n\n'+e.zusatz, '').replace(e.zusatz, '').trim(); return; }
  if(st.status==='offen' && !st.bearbeitet) S.stoerungen = S.stoerungen.filter(y => y.id!==st.id);
}
// Ids der automatischen Störungen der letzten Fassung, solange eine Korrektur läuft (zählen in der Vorschau nicht)
function korrAlt(A){ return (A.status==='laeuft' && A.korrektur) ? new Map((A.autoSt||[]).map(x => [x.id, x.zusatz||null])) : new Map(); }
function berichtSenden(A){
  clFesthalten(A);
  const ks = auftragKomps(A).filter(c => A.pr[c.id] && A.pr[c.id].done);
  if(!ks.length) return false;
  const alt = A.korrSnap ? korrekturFolgenZuruecknehmen(A) : new Map(); delete A.korrSnap; delete A.korrVon;
  const neuSt = (c, punkte) => { const x = {id:uid(), nr:S.nextStoerung++, auftragNr:A.nr, kompId:c.id, titel:stoerTitel(punkte), text:`Bei der Prüfung nicht in Ordnung:\n${punkte.join('\n')}`, schwere:'Mangel', status:'offen', datum:iso(TODAY), von:me().name}; S.stoerungen.unshift(x); return x; };
  const pruefTag = A.korrektur ? (A.abgeschlossen || iso(TODAY)) : iso(TODAY);
  A.letzteVorher = A.letzteVorher || {}; auftragKomps(A).forEach(c => { if(!(c.id in A.letzteVorher)) A.letzteVorher[c.id] = c.letzte || null; });
  A.autoSt = [];
  ks.forEach(c => {
    // Alle n.i.O.-Punkte und überschrittenen Grenzwerte einer Komponente werden zu EINER Störung zusammengefasst
    const punkte = stoerPunkte(A, c), ea = alt.get(c.id); if(ea) alt.delete(c.id);
    if(punkte.length){
      const liste = `Bei der Prüfung nicht in Ordnung:\n${punkte.join('\n')}`;
      if(ea && ea.zusatz){ const st = ea.st; // an eine Hand-Störung angehängt
        if(st.text.includes(ea.zusatz)){ st.text = st.text.replace(ea.zusatz, liste); A.autoSt.push({id:st.id, zusatz:liste}); }
        else { const neu = punkte.filter(x => !st.text.includes(x)); if(neu.length){ const z = `Bei der Korrektur zusätzlich nicht in Ordnung:\n${neu.join('\n')}`; st.text = [st.text, z].filter(Boolean).join('\n\n'); A.autoSt.push({id:st.id, zusatz:z}); } }
      } else if(ea){ const st = ea.st; // eigene automatische Störung der letzten Fassung: Nummer bleibt
        if(st.status==='offen' && !st.bearbeitet){ st.text = liste; st.titel = stoerTitel(punkte); A.autoSt.push({id:st.id}); }
        else { const neu = punkte.filter(x => !st.text.includes(x)); if(neu.length){ const n = neuSt(c, neu); A.autoSt.push({id:n.id}); } }
      } else {
        const da = S.stoerungen.find(x => x.kompId===c.id && x.auftragNr===A.nr && x.status==='offen');
        if(da){ da.text = [da.text, liste].filter(Boolean).join('\n\n'); A.autoSt.push({id:da.id, zusatz:liste}); }
        else { const n = neuSt(c, punkte); A.autoSt.push({id:n.id}); }
      }
    } else if(ea) korrAltWeg(ea);
    if(!c.letzte || c.letzte <= pruefTag) c.letzte = pruefTag; // ein neueres Prüfdatum aus einem späteren Auftrag bleibt
  });
  alt.forEach(korrAltWeg); // Komponenten, die jetzt nicht mehr geprüft oder in Ordnung sind
  A.status = 'erledigt'; A.abgeschlossen = pruefTag; A.erstGesendet = A.erstGesendet || iso(TODAY); A.korrekturFrei = false;
  if(A.korrektur) A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${me().name} hat die korrigierte Fassung ${A.korrektur} abgeschickt`);
  berichtAblegen(A, true);
  save(); return true;
}

/* Korrektur: Auftrag wieder öffnen, automatische Folgen des letzten Abschickens zurücknehmen */
function korrekturStarten(A){
  // Stand merken, damit die Korrektur abgebrochen werden kann. Störungen und Fälligkeiten bleiben, bis neu abgeschickt wird.
  A.korrSnap = JSON.stringify({pr:A.pr, bem:A.bem||'', sigTech:A.sigTech||null, sigName:A.sigName||'', korrekturFrei:!!A.korrekturFrei, kompIds:A.kompIds, stIds:S.stoerungen.filter(x => x.auftragNr===A.nr).map(x => x.id)});
  A.korrVon = me().id; // nur wer die Korrektur gestartet hat, arbeitet darin weiter
  A.korrektur = (A.korrektur||0) + 1; A.status = 'laeuft'; A.korrekturFrei = false;
  A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${me().name} hat den Bericht zur Korrektur geöffnet`);
  save();
}

