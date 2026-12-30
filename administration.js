/* ---------- Administration ---------- */
/* Administration → Felder: Welche Angaben je Gruppe abgefragt werden, wie sie heißen und was zur Auswahl steht */
function kfSetzen(g, neu){
  const c = S.feldCfg = S.feldCfg || {}; c.gruppen = c.gruppen || {};
  c.gruppen[g] = kfListe(g).includes('letzte') ? [...neu, 'letzte'] : neu;
  save(); render();
}
function vFelder(){
  const gs = alleGruppen().filter(g => g > 0), g = gs.includes(UI.fg) ? UI.fg : gs[0];
  const liste = kfListe(g).filter(k => k!=='letzte'), frei = kAlle().filter(k => k!=='letzte' && !liste.includes(k));
  return `<div class="subwahl" role="group" aria-label="Gruppe auswählen">${gs.map(n => `<button class="subw ${n===g?'on':''}" data-act="kfgruppe" data-v="${n}" aria-pressed="${n===g}">${n} ${gname(n)}</button>`).join('')}</div>
    <section class="panel"><h2>Felder der Gruppe ${g} · ${gname(g)}</h2>
      <p class="muted" style="margin:0">Das sind die Angaben, die beim Anlegen und Bearbeiten einer Komponente dieser Gruppe abgefragt werden. Steht bei „Auswahl“ etwas, wählt man aus der Liste. Ist „Auswahl“ leer, tippt man frei. Der Name und die Auswahl gelten in allen Gruppen, die das Feld nutzen.</p>
      <div class="kfliste">${liste.map((k,i) => `<div class="kfzeile">
        <label class="f" for="kfn_${k}">Name<input id="kfn_${k}" data-kfname="${k}" data-g="${g}" value="${h(kLabel(k,g))}" autocomplete="off"></label>
        ${k==='gehoertZu' ? `<span class="muted small">Auswahl kommt aus den Anlagen im Objekt</span>` : `<label class="f" for="kfo_${k}">Auswahl, mit Komma getrennt<input id="kfo_${k}" data-kfopt="${k}" value="${h(kOptionen(k).join(', '))}" placeholder="leer = freie Eingabe" autocomplete="off"></label>`}
        <div class="row" style="flex-wrap:nowrap;gap:4px"><button class="btn sm" data-act="kfschieb" data-k="${k}" data-g="${g}" data-v="-1" ${i===0?'disabled':''} aria-label="${h(kLabel(k,g))} nach oben">↑</button><button class="btn sm" data-act="kfschieb" data-k="${k}" data-g="${g}" data-v="1" ${i===liste.length-1?'disabled':''} aria-label="${h(kLabel(k,g))} nach unten">↓</button><button class="btn sm danger" data-act="kfweg" data-k="${k}" data-g="${g}">Entfernen</button></div>
      </div>`).join('') || `<div class="empty">Diese Gruppe fragt keine Angaben ab.</div>`}</div>
      <p class="muted small" style="margin:0">Entfernst du ein Feld, bleiben schon eingetragene Angaben erhalten und werden an diesen Komponenten weiter angezeigt.</p>
      <div class="row" style="align-items:end">
        ${frei.length ? `<form data-form="kfplus" class="row" style="align-items:end;flex:1 1 300px"><input type="hidden" name="g" value="${g}"><label class="f" for="kfp" style="flex:1 1 200px">Vorhandenes Feld hinzufügen<select id="kfp" name="k">${frei.map(k => `<option value="${k}">${h(kLabel(k,g))}</option>`).join('')}</select></label><button class="btn" type="submit">Hinzufügen</button></form>` : ''}
        ${(kfCfg().gruppen||{})[g] ? `<button class="btn ghost" data-act="kfreset" data-g="${g}">Gruppe auf Standard zurücksetzen</button>` : ''}
      </div>
      <form data-form="kfneu" class="kfzeile" style="align-items:end"><input type="hidden" name="g" value="${g}">
        <label class="f" for="kfnn">Neues Feld<input id="kfnn" name="name" required placeholder="z. B. Filterklasse" autocomplete="off"></label>
        <label class="f" for="kfna">Auswahl, mit Komma getrennt<input id="kfna" name="auswahl" placeholder="leer = freie Eingabe" autocomplete="off"></label>
        <button class="btn pri" type="submit">${ico('plus')} Feld anlegen</button></form>
    </section>`;
}
const kfWerte = t => [...new Set(String(t||'').split(',').map(x => x.trim()).filter(Boolean))];
function vAdmin(){
  if(me().rolle!=='admin') return `<div class="empty">Nur Administratoren haben Zugriff.</div>`;
  const tabs = [['ideen','Notizen'],['gruppen','Gruppen'],['typen','Komponenten-Typen'],['felder','Felder'],['checklisten','Checklisten'],['benutzer','Benutzer & Rechte'],['mail','E-Mail'],['bericht','Bericht'],['import','Import'],['pruefen',`Standort prüfen${spOffenZahl() ? ' ('+spOffenZahl()+')' : ''}`],['it','IT & Einrichtung']];
  let body = '';
  if(UI.at==='gruppen'){ const liste = alleGruppen();
    body = `<section class="panel"><p class="muted" style="margin:0">Die Nummer ist der erste Teil der Komponentennummer (z. B. 4.2) und bleibt deshalb fest. Der Name lässt sich jederzeit ändern und gilt überall sofort.</p>
    <div class="tbl-wrap"><table><thead><tr><th style="width:80px">Nummer</th><th>Name</th><th style="text-align:right">Komponenten</th><th style="text-align:right">Typen</th><th></th></tr></thead><tbody>
    ${liste.map(g => { const nK = S.komponenten.filter(c => !c.entfernt && c.gruppe===g).length, nT = S.typen.filter(t => t.gruppe===g).length; return `<tr>
      <td class="mono">${g}</td><td><input data-gruppenname="${g}" value="${h(gnameRoh(g))}" aria-label="Name der Gruppe ${g}" autocomplete="off" style="width:100%"></td>
      <td class="mono" style="text-align:right">${nK}</td><td class="mono" style="text-align:right">${nT}</td>
      <td style="text-align:right">${nK || nT ? `<span class="muted small">in Benutzung</span>` : `<button class="btn sm danger" data-act="gruppedel" data-v="${g}">Löschen</button>`}</td></tr>`; }).join('')}
    </tbody></table></div>
    <form data-form="gruppeneu" class="row" style="align-items:end"><label class="f" for="gnn" style="flex:1 1 260px">Neue Gruppe (bekommt Nummer ${Math.max(0, ...liste)+1})<input id="gnn" name="name" required placeholder="z. B. Wärmepumpen" autocomplete="off"></label>
      <button class="btn pri" type="submit">${ico('plus')} Gruppe hinzufügen</button></form>
    <p class="muted small" style="margin:0">Damit neue Komponenten in einer Gruppe landen: beim Komponenten-Typ die Gruppe einstellen oder sie beim Anlegen der Komponente auswählen.</p></section>`; }
  if(UI.at==='typen') body = `<section class="panel"><p class="muted" style="margin:0">Der Typ bestimmt Prüfintervall und Checkliste. Kürzel wie in Foxtag: [V] vierteljährlich, [H] halbjährlich, [J] jährlich, [Z] alle 2 Jahre.</p>
    <div class="tbl-wrap"><table><thead><tr><th>Typ</th><th>Gruppe</th><th>Intervall</th><th>Checkliste</th><th>Austausch</th><th>Anzahl</th></tr></thead><tbody>
    ${S.typen.map(t => `<tr><td>${h(typLabel(t))}</td><td><select data-typgruppe="${t.id}" aria-label="Gruppe von ${h(typLabel(t))}">${gruppenOptionen(t.gruppe)}</select></td><td><select data-typint="${t.id}" aria-label="Intervall von ${h(typLabel(t))}" style="width:auto">${[[3,'3 Monate [V]'],[6,'6 Monate [H]'],[12,'12 Monate [J]'],[24,'24 Monate [Z]']].concat([3,6,12,24].includes(t.intervall) ? [] : [[t.intervall, t.intervall+' Monate']]).map(([v,l]) => `<option value="${v}" ${t.intervall===v?'selected':''}>${l}</option>`).join('')}</select></td><td><select data-typcl="${t.id}" aria-label="Checkliste von ${h(typLabel(t))}" style="width:auto">${S.checklisten.filter(c => !c.auftrag).map(c => `<option value="${c.id}" ${t.checklisteId===c.id?'selected':''}>${h(c.name)}</option>`).join('')}</select></td>
      <td>${t.ersatzJahre ? t.ersatzJahre+' Jahre ab Baujahr' : '–'}</td><td class="mono">${S.komponenten.filter(c => c.typId===t.id).length}</td></tr>`).join('')}
    </tbody></table></div></section>`;
  if(UI.at==='checklisten'){
    const cl = by(S.checklisten, UI.cl) || S.checklisten[0];
    body = `<div class="subwahl" role="group" aria-label="Checkliste auswählen">${S.checklisten.map(c => `<button class="subw ${cl.id===c.id?'on':''}" data-act="clopen" data-id="${c.id}" aria-pressed="${cl.id===c.id}">${h(c.name)}</button>`).join('')}</div>
    <section class="panel">
      <div class="panel-h"><h2>${h(cl.name)}</h2><span class="muted small">${cl.felder.filter(x => x.typ!=='ueberschrift').length} Prüfpunkte · gilt für ${cl.auftrag ? 'Aufträge allgemein (in der App derzeit ausgeblendet)' : S.typen.filter(t => t.checklisteId===cl.id).map(typLabel).join(', ') || '–'}</span></div>
      <div class="tbl-wrap"><table><thead><tr><th>Feldname</th><th>Feldtyp</th><th>Einheit / Grenzwert</th><th></th></tr></thead><tbody>
      ${cl.felder.map((x,i) => `<tr class="${x.typ==='ueberschrift'?'grp':''}"><td>${h(x.label)}</td><td>${FELDTYPEN[x.typ]}</td><td class="mono">${x.typ==='wert' ? h(x.einheit)+(x.max!=null ? ' · ≤ '+x.max : '') : ''}</td>
        <td><div class="row" style="flex-wrap:nowrap"><button class="btn ghost sm" data-act="fmove" data-i="${i}" data-d="-1" aria-label="Nach oben" ${i?'':'disabled'}>↑</button><button class="btn ghost sm" data-act="fmove" data-i="${i}" data-d="1" aria-label="Nach unten" ${i<cl.felder.length-1?'':'disabled'}>↓</button><button class="btn ghost sm danger" data-act="fdel" data-id="${x.id}">Löschen</button></div></td></tr>`).join('')}
      </tbody></table></div>
      <form class="fgrid inset" data-form="fadd">
        <label class="f" for="fl" style="grid-column:1/-1">Neues Feld<input id="fl" name="label" required placeholder="z. B. Revisionsöffnungen dicht verschlossen"></label>
        <label class="f" for="ft">Feldtyp<select id="ft" name="typ">${Object.entries(FELDTYPEN).map(([v,l]) => `<option value="${v}" ${v==='ionv'?'selected':''}>${l}</option>`).join('')}</select></label>
        <label class="f" for="fe">Einheit (Messwert)<input id="fe" name="einheit" placeholder="z. B. Pa"></label>
        <label class="f" for="fm">Grenzwert max. (optional)<input id="fm" name="max" inputmode="decimal"></label>
        <button class="btn pri" type="submit">Feld hinzufügen</button>
      </form>
    </section>`;
  }
  if(UI.at==='benutzer') body = `
    <section class="panel"><h2>Was darf welche Rolle?</h2>
      <div class="tbl-wrap"><table><thead><tr><th>Rolle</th><th>Büro (Web)</th><th>Techniker (App)</th><th>Darf</th></tr></thead><tbody>
        <tr><td><b>Administrator</b></td><td>ja</td><td>ja</td><td>Alles, auch Benutzer, Rechte, Checklisten und Einstellungen</td></tr>
        <tr><td><b>Büro</b></td><td>ja</td><td>nein</td><td>Kunden anlegen, Aufträge planen, Berichte und Störungen bearbeiten</td></tr>
        <tr><td><b>Techniker</b></td><td>nein</td><td>ja</td><td>Zugeteilte Aufträge in der App prüfen und zurückschicken. Mit dem Recht „Aufträge vor Ort“ auch selbst einen Auftrag anlegen, wenn das Büro einen vergessen hat.</td></tr>
      </tbody></table></div>
      <p class="muted small" style="margin:0">Pro Person lässt sich Web- und App-Zugang zusätzlich einzeln ein- oder ausschalten. Anmeldung später mit der Firmen-E-Mail über euren eigenen Server.</p></section>
    <section class="panel"><h2>Benutzer</h2>
      <p class="muted small" style="margin:0">Name und E-Mail direkt im Feld ändern, gespeichert wird beim Verlassen des Felds. Im Prototyp ist jede E-Mail erlaubt, z. B. „test1“.</p>
      <div class="tbl-wrap"><table><thead><tr><th>Name</th><th>E-Mail (Login)</th><th>Rolle</th><th>Web</th><th>App</th><th>Aufträge vor Ort</th><th></th></tr></thead><tbody>
      ${aktiveUser().map(u => `<tr><td><input data-uin="name" data-id="${u.id}" value="${h(u.name)}" aria-label="Name" autocomplete="off" style="min-width:150px"></td><td><input data-uin="email" data-id="${u.id}" value="${h(u.email||'')}" aria-label="E-Mail ${h(u.name)}" autocomplete="off" style="min-width:180px"></td>
        <td><select data-uin="rolle" data-id="${u.id}" aria-label="Rolle ${h(u.name)}" style="width:auto">${Object.entries(ROLLEN).map(([v,l]) => `<option value="${v}" ${u.rolle===v?'selected':''}>${l}</option>`).join('')}</select></td>
        <td><input type="checkbox" data-uin="web" data-id="${u.id}" ${u.web?'checked':''} aria-label="Web-Zugang ${h(u.name)}"></td>
        <td><input type="checkbox" data-uin="app" data-id="${u.id}" ${u.app?'checked':''} aria-label="App-Zugang ${h(u.name)}"></td>
        <td><input type="checkbox" data-uin="eigen" data-id="${u.id}" ${u.eigen?'checked':''} ${u.app?'':'disabled'} aria-label="Darf Aufträge vor Ort anlegen: ${h(u.name)}"></td>
        <td style="text-align:right">${u.id===me().id ? '<span class="muted small">angemeldet</span>' : `<button class="btn sm danger" data-act="udel" data-id="${u.id}">Entfernen</button>`}</td></tr>`).join('')}
      </tbody></table></div>
      <form class="fgrid inset" data-form="uadd">
        <label class="f" for="un">Name<input id="un" name="name" required></label>
        <label class="f" for="ue">E-Mail (im Prototyp beliebig)<input id="ue" name="email" placeholder="z. B. test1 oder vorname.nachname@firma.de" autocomplete="off"></label>
        <label class="f" for="ur">Rolle<select id="ur" name="rolle">${Object.entries(ROLLEN).map(([v,l]) => `<option value="${v}" ${v==='techniker'?'selected':''}>${l}</option>`).join('')}</select></label>
        <button class="btn pri" type="submit">Benutzer anlegen</button>
      </form></section>`;
  if(UI.at==='felder') body = vFelder();
  if(UI.at==='it') body = vInfo(true);
  if(UI.at==='ideen') body = vIdeen();
  if(UI.at==='import') body = vImport();
  if(UI.at==='pruefen') body = vSpKarte() + siPanel();
  if(UI.at==='bericht') body = vBerichtAdmin();
  if(UI.at==='mail') body = `<section class="panel"><h2>Berichte per E-Mail</h2>
    <p class="muted" style="margin:0">Jeder zurückgeschickte Bericht wird als PDF im Kundenordner gespeichert und zusätzlich an diese Adresse geschickt, damit das Büro ihn weiterleiten kann.</p>
    <form class="fgrid inset" data-form="mail"><label class="f" for="bm">Empfänger im Büro<input id="bm" name="an" type="email" value="${h(S.settings.bueroMail)}" required></label><button class="btn pri" type="submit">Speichern</button></form></section>`;
  return `<div><h1>Administration</h1><p class="sub">Einstellungen, Checklisten und Zugänge.</p></div>
  <div class="chips admtabs">${tabs.map(([v,l]) => `<button class="chip ${UI.at===v?'on':''}" data-act="at" data-v="${v}">${l}</button>`).join('')}</div>${body}`;
}

/* ---------- Administration: Bericht ---------- */
/* Erfundener Beispielauftrag für die Vorschau, wenn es noch keinen geprüften Auftrag gibt. Wird nicht gespeichert. */
function bBeispiel(){
  if(UI.bBsp && by(S.anlagen, UI.bBsp.anlageId)) return UI.bBsp;
  const kandidaten = S.anlagen.filter(a => !a.stillgelegt && kompsOf(a.id).length >= 3);
  const a = kandidaten.find(a => new Set(kompsOf(a.id).map(c => c.gruppe)).size >= 2) || kandidaten[0] || S.anlagen.find(a => kompsOf(a.id).length); if(!a) return null;
  const ks = kompsOf(a.id).slice(0, 8), A = {id:'_bsp', nr:'A-Beispiel', anlageId:a.id, datum:iso(TODAY), zeit:'08:00', techIds:[me().id], status:'erledigt', umfang:'ganz', kompIds:ks.map(c => c.id), pr:{}, bem:'', kunde:'', sigTech:null, sigKunde:null};
  let mangel = null;
  ks.forEach((c, i) => { const f = {};
    clFor(A, c).forEach(x => {
      if(x.typ==='ion' || x.typ==='ionv') f[x.id] = {v:'io'};
      else if(x.typ==='checkbox') f[x.id] = {v:true};
      else if(x.typ==='janein' || x.typ==='janeinnv') f[x.id] = {v:'ja'};
      else if(x.typ==='wert') f[x.id] = {v:String(x.max ? Math.round(x.max*0.8) : 1250)}; });
    if(i===1){ const x = clFor(A, c).find(x => x.typ==='ion' || x.typ==='ionv'); if(x){ f[x.id] = {v:'nio', m:'Keilriemen verschlissen'}; mangel = {nr:1283, kompId:c.id, titel:'Keilriemen verschlissen', text:'Keilriemen rissig, Austausch angeboten.', schwere:'Mangel'}; } }
    A.pr[c.id] = {f, fotos:[], done:true}; });
  A._st = mangel ? [mangel] : [];
  return (UI.bBsp = A);
}
function vBerichtAdmin(){
  const b = (S.settings.bericht = S.settings.bericht || {}), v = bVorlage(b.vorlage), B = bCfg(), eigen = Object.keys(b.eigen||{}).length, aus = S.settings.berichtAus || [];
  const beispiele = S.auftraege.filter(A => Object.values(A.pr||{}).some(p => p && p.done)).sort((x,y) => String(y.datum).localeCompare(String(x.datum)));
  if(UI.bA!=='_bsp' && !by(beispiele, UI.bA)) UI.bA = (beispiele[0] || {id:'_bsp'}).id;
  const A = UI.bA==='_bsp' ? bBeispiel() : by(S.auftraege, UI.bA);
  const sel = (k, label, opts) => `<label class="f" for="bo_${k}">${label}<select id="bo_${k}" data-bopt="${k}">${opts.map(([w,l]) => `<option value="${w}" ${String(B[k])===w?'selected':''}>${l}</option>`).join('')}</select></label>`;
  const chk = (k, label) => `<label><input type="checkbox" data-bopt="${k}" ${B[k]?'checked':''}>${label}</label>`;
  const txt = (k, label, ph, lang) => `<label class="f" for="bo_${k}">${label}${lang ? `<textarea id="bo_${k}" data-bopt="${k}" placeholder="${ph}" style="min-height:64px">${h(B[k]||'')}</textarea>` : `<input id="bo_${k}" data-bopt="${k}" value="${h(B[k]||'')}" placeholder="${ph}" autocomplete="off">`}</label>`;
  return `<section class="panel"><div class="panel-h"><h2>Berichtsvorlage</h2>${eigen ? pill('warn','angepasst') : ''}</div>
      <p class="muted" style="margin:0">So sieht der Wartungsbericht aus, den das Büro als PDF bekommt. Die Auswahl gilt für alle ab jetzt abgeschickten Berichte. Schon abgeschickte bleiben so, wie sie verschickt wurden.</p>
      <div class="bvgrid">${B_VORLAGEN.filter(x => !aus.includes(x.id)).map(x => `<div class="bvwrap"><button class="bvkarte ${x.id===v.id?'on':''}" data-act="bvorlage" data-v="${x.id}" aria-pressed="${x.id===v.id}"><b>${h(x.name)}</b><span>${h(x.text)}</span></button>${x.id===v.id ? '' : `<button class="bvx" data-act="bvaus" data-v="${x.id}" aria-label="Vorlage ${h(x.name)} entfernen" title="Vorlage entfernen">×</button>`}</div>`).join('')}</div>
      ${aus.length ? `<div class="row"><span class="muted small">${aus.length} ${aus.length===1 ? 'Vorlage' : 'Vorlagen'} entfernt</span><button class="btn sm ghost" data-act="bvein">Wieder einblenden</button></div>` : ''}
    </section>
    <section class="panel"><div class="panel-h"><h2>Anpassen</h2>${eigen ? `<button class="btn sm ghost" data-act="bzurueck">Auf „${h(v.name)}“ zurücksetzen</button>` : ''}</div>
      <div class="fgrid">
        ${txt('titel','Titel','Wartungsbericht')}
        ${txt('kompTitel','Überschrift über den Komponenten','Geprüfte Komponenten')}
        ${sel('kopf','Kopfdaten',[['karten','Nebeneinander (Kunde, Objekt, Techniker)'],['tabelle','Tabelle wie Foxtag'],['leiste','Dunkelblaue Leiste']])}
        ${sel('komp','Komponenten',[['karten','Als Karten'],['tabelle','Als Tabelle (Nr., Typ, Details, Ergebnis)']])}
        ${sel('detail','Prüfpunkte',[['kompakt','Kompakt: unauffällige als Fließtext'],['voll','Ausführlich: jeder Punkt eine Zeile'],['befund','Nur Befunde: Mängel, Messwerte, Bemerkungen'],['liste','Keine: eine Zeile je Komponente']])}
        ${sel('maengel','Mängel / Störungen',[['unten','Am Ende'],['oben','Vorne, vor den Komponenten']])}
      </div>
      <div class="checks">${chk('ergebnis','Ergebnissatz (z. B. „Alle Komponenten ohne Mängel“)')}${chk('kennzahlen','Kennzahlen als Kacheln')}${chk('uebersicht','Übersicht nach Typ')}${chk('gruppenKopf','Gruppenüberschriften')}${chk('fotos','Fotos')}${chk('fusszeile','Fußzeile mit Firmenangaben und Bankverbindung')}</div>
      <div class="fgrid">${txt('einleitung','Text unter den Kopfdaten','z. B. Die Wartung erfolgte nach VDMA 24186.', true)}${txt('schluss','Text vor der Unterschrift','z. B. Nächste Wartung in 6 Monaten.', true)}</div>
    </section>
    <section class="panel"><div class="panel-h"><h2>Vorschau</h2>
      ${A ? `<div class="row"><select data-bbeispiel aria-label="Beispielauftrag">${beispiele.slice(0,40).map(x => { const o = ctx(x.anlageId).o; return `<option value="${x.id}" ${x.id===UI.bA?'selected':''}>${h(x.nr)} · ${h(o ? o.nr+' '+o.name : '')}</option>`; }).join('')}<option value="_bsp" ${UI.bA==='_bsp'?'selected':''}>Beispiel mit erfundenen Werten</option></select><button class="btn pri" data-act="bpdf">${ico('pdf')} Als PDF testen</button></div>` : ''}</div>
      ${A ? `<div style="overflow-x:auto;display:grid;justify-items:center">${vBericht(A)}</div>` : `<div class="empty">Für die Vorschau braucht es einen Auftrag mit mindestens einer geprüften Komponente.</div>`}
    </section>`;
}
function bSetzen(k, w){
  const b = (S.settings.bericht = S.settings.bericht || {}), basis = {...B_STANDARD, ...bVorlage(b.vorlage).o};
  b.eigen = b.eigen || {};
  if(basis[k]===w) delete b.eigen[k]; else b.eigen[k] = w;
  save(); const y = window.scrollY; render(); window.scrollTo(0, y);
}
document.addEventListener('change', e => {
  const t = e.target;
  if(t.id==='kng' && t.closest('form[data-form="kneu"]')){ UI.kNeuG = +t.value; komponenteNeuModal(); return; }
  if(t.matches && t.matches('[data-bopt]')){ bSetzen(t.dataset.bopt, t.type==='checkbox' ? t.checked : t.value); }
  if(t.matches && t.matches('[data-bbeispiel]')){ UI.bA = t.value; const y = window.scrollY; render(); window.scrollTo(0, y); }
});

