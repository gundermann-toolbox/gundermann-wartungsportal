/* ---------- Ereignisse ---------- */
const ACT = {
  ...AN_ACT,
  mode: d => { S.mode = d.v; save(); render(); window.scrollTo(0,0); },
  go: d => { UI.view = d.v; UI.err = ''; UI.addK = false; UI.menu = false; render(); window.scrollTo(0,0); },
  menu: () => { UI.menu = !UI.menu; renderChrome(); },
  kpi: d => { UI.menu = false;
    if(d.v==='offen'){ UI.view = 'auftraege'; UI.af = 'offen'; }
    else if(d.v==='stoer'){ UI.view = 'stoerungen'; UI.sf = 'offen'; }
    else { UI.view = 'faellig'; UI.ff = d.v; }
    render(); window.scrollTo(0,0); },
  woche: d => { const n = +d.v; UI.wo = n ? plusTage(UI.wo || iso(montag(TODAY)), n) : iso(montag(TODAY)); render(); },
  wplanen: d => planenModal(null, d.d, d.t),
  luecken: d => { UI.view = 'luecken'; UI.lf = d.v; UI.menu = false; render(); window.scrollTo(0,0); },
  kontaktedit: d => kontaktModal(d.a),
  ohneauf: () => { UI.ohneAuf = !UI.ohneAuf; render(); },
  startanpassen: () => startModal(),
  sbtoggle: d => startAendern(cfg => { const x = cfg.find(y => y.id===d.v); x.an = !x.an; }),
  sbbreit: d => startAendern(cfg => { const x = cfg.find(y => y.id===d.v); x.breit = !x.breit; }),
  sbmove: d => startAendern(cfg => { const i = cfg.findIndex(y => y.id===d.v), j = i + (+d.d); if(j < 0 || j >= cfg.length) return; [cfg[i], cfg[j]] = [cfg[j], cfg[i]]; }),
  sbreset: () => { delete me().start; save(); render(); startModal(true); toast('Startseite auf Standard zurückgesetzt'); },
  korrektur: () => { const A = curA(); if(!A || !korrekturMoeglich(A)) return;
    openModal(`<h2>Bericht ${A.nr} korrigieren?</h2>
      <p style="margin:0">Der Auftrag wird wieder geöffnet. Du kannst alle Prüfpunkte ändern und schickst danach eine korrigierte Fassung ans Büro. Der bisherige Bericht bleibt beim Büro, bis die neue Fassung kommt, und wird dann als „ersetzt“ markiert. Abbrechen ist jederzeit möglich.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="korrekturok">Korrigieren</button></div>`); },
  korrekturok: () => { const A = curA(); if(!A || !korrekturMoeglich(A)) return closeModal(); korrekturStarten(A); closeModal(); UI.app.screen = 'auftrag'; render(); window.scrollTo(0,0); toast('Bericht zur Korrektur geöffnet'); },
  korrfrei: () => { const A = curA(); if(!A) return; A.korrekturFrei = true;
    A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${me().name} hat den Bericht zur Korrektur freigegeben`); save(); render(); toast(`${A.nr}: Techniker kann den Bericht jetzt korrigieren`); },
  appvorschau: () => { UI.app.screen = 'vorschau'; render(); window.scrollTo(0,0); },
  pdf: () => pdfSpeichern(curA()),
  bfassung: d => { const b = by(S.berichte, d.id); UI.bFassung = b ? b.id : null; if(b){ UI.view = 'auftrag'; UI.auftrag = b.auftragId; S.mode = 'web'; } render(); window.scrollTo(0,0); },
  bvorlage: d => { const b = S.settings.bericht || {}, eigen = Object.keys(b.eigen||{}).length;
    if(eigen && !d.ok){ UI.bvNeu = d.v;
      openModal(`<h2>Eigene Anpassungen behalten?</h2><p style="margin:0">Du hast ${eigen} ${eigen===1 ? 'Einstellung' : 'Einstellungen'} angepasst, z. B. Titel oder Texte.</p>
        <div class="row" style="justify-content:flex-end"><button class="btn" data-act="bvorlageok" data-v="neu">Verwerfen</button><button class="btn pri" data-act="bvorlageok" data-v="behalten">Behalten</button></div>`); return; }
    S.settings.bericht = {vorlage:d.v, ...(d.ok==='behalten' && b.eigen ? {eigen:b.eigen} : {})}; save(); const y = window.scrollY; render(); window.scrollTo(0, y); toast(`Vorlage „${bVorlage(d.v).name}“ gewählt`); },
  bvaus: d => { const aus = (S.settings.berichtAus = S.settings.berichtAus || []); if(!aus.includes(d.v)) aus.push(d.v); save(); const y = window.scrollY; render(); window.scrollTo(0, y); toast(`Vorlage „${bVorlage(d.v).name}“ entfernt`); },
  bvein: () => { S.settings.berichtAus = []; save(); const y = window.scrollY; render(); window.scrollTo(0, y); },
  bvorlageok: d => { closeModal(); ACT.bvorlage({v:UI.bvNeu, ok:d.v}); },
  bzurueck: () => { (S.settings.bericht = S.settings.bericht || {}).eigen = {}; save(); const y = window.scrollY; render(); window.scrollTo(0, y); },
  bpdf: () => pdfSpeichern(UI.bA==='_bsp' ? bBeispiel() : by(S.auftraege, UI.bA)),
  gstoer: () => { UI.view = 'stoerungen'; UI.sf = 'alle'; UI.menu = false; render(); window.scrollTo(0,0); },
  itcopy: () => {
    const el = document.getElementById('itguide'); if(!el) return;
    const text = el.innerText;
    const auswaehlen = () => { const r = document.createRange(); r.selectNodeContents(el); const sel = getSelection(); sel.removeAllRanges(); sel.addRange(r); toast('Text ist markiert, bitte mit Strg+C kopieren'); };
    try{ navigator.clipboard.writeText(text).then(() => toast('Anleitung kopiert, z. B. in eine E-Mail an die IT einfügen'), auswaehlen); }catch(e){ auswaehlen(); }
  },
  install: async () => {
    if(!installHinweis) return;
    installHinweis.prompt();
    const r = await installHinweis.userChoice.catch(() => null);
    installHinweis = null; document.getElementById('installBtn').hidden = true;
    if(r && r.outcome==='accepted') toast('App wird installiert');
  },
  anlage: (d,t,e) => { e.stopPropagation(); UI.view = 'anlage'; UI.anlage = d.id; UI.addK = false; render(); window.scrollTo(0,0); },
  auftrag: (d,t,e) => { e.stopPropagation(); UI.view = 'auftrag'; UI.auftrag = d.id; UI.err = ''; render(); window.scrollTo(0,0); },
  planen: (d,t,e) => { e.stopPropagation(); planenModal(d.a); },
  neuobjekt: d => { UI.neuK = d.k || null; neuObjektModal(d.k); },
  siexport: () => siSpeichern(),
  siimport: () => siModal(),
  neukunde: () => neuKundeModal(),
  kundeedit: d => { const k = by(S.kunden, d.id); if(k) kundeModal(k); },
  kundedel: d => loeschModal('kunde', d.id),
  udel: d => { const u = by(S.users, d.id); if(!u) return;
    if(u.id===me().id){ toast('Du kannst dich nicht selbst entfernen'); return; }
    if(u.rolle==='admin' && !aktiveUser().some(x => x!==u && x.rolle==='admin' && x.web)){ toast('Mindestens ein Administrator mit Web-Zugang muss bleiben'); return; }
    const offen = S.auftraege.filter(A => isOpen(A) && A.techIds.includes(u.id)), allein = offen.filter(A => A.techIds.length===1 && A.status!=='laeuft'), begonnen = offen.filter(A => A.techIds.length===1 && A.status==='laeuft');
    UI.uDel = u.id;
    openModal(`<h2>Benutzer entfernen?</h2><p style="margin:0"><b>${h(u.name)}</b> kann sich danach nicht mehr anmelden und steht nicht mehr zur Auswahl.</p>
      ${offen.length ? `<p style="margin:0">Aus ${offen.length} offenen ${offen.length===1 ? 'Auftrag' : 'Aufträgen'} wird ${h(u.name)} herausgenommen${allein.length ? `. ${allein.length===1 ? 'Ein Auftrag hat' : allein.length+' Aufträge haben'} dann keinen Techniker mehr und ${allein.length===1 ? 'geht' : 'gehen'} zurück auf „In Planung“` : ''}.</p>` : ''}
      ${begonnen.length ? `<p style="margin:0;color:var(--warn);font-weight:600">${begonnen.map(A => A.nr).join(', ')} ${begonnen.length===1 ? 'ist' : 'sind'} schon begonnen. Der Fortschritt bleibt; bitte danach einen anderen Techniker einteilen.</p>` : ''}
      <p class="muted small" style="margin:0">In erledigten Aufträgen und Berichten bleibt der Name stehen.</p>
      <form data-form="udel" class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit" style="background:var(--bad);border-color:var(--bad)">Entfernen</button></form>`); },
  objektdel: d => loeschModal('objekt', d.id),
  objektedit: d => { const o = by(S.objekte, d.id); if(o) objektModal(o); },
  impwahl: d => { UI.impA = d.id; UI.impQ = ''; UI.kw = null; UI.xi = null; render(); },
  impweg: () => { UI.impA = null; UI.kw = null; UI.xi = null; render(); setTimeout(() => document.getElementById('impq')?.focus(), 0); },
  spmehr: () => { UI.spN = (UI.spN||40) + 100; render(); },
  spalle: () => { const gr = UI.spG || '', l = spListe().sicher.filter(x => gr==='' || x.c.gruppe===+gr); l.forEach(x => spAnwenden(x.c, x.v)); save(); UI.spN = 40; render(); toast(`${l.length} Komponenten eingeordnet`); },
  spok: d => { const c = by(S.komponenten, d.id), tr = document.querySelector(`[data-spc="${d.id}"]`); if(!c || !tr) return; const v = {}; let n = 0;
    tr.querySelectorAll('[data-spf]').forEach(i => { const w = i.value.trim(); if(w){ v[i.dataset.spf] = w; n++; } });
    if(!n){ toast('Bitte mindestens ein Feld ausfüllen'); return; }
    if(c.spPruefen){ SP_SPALTEN.forEach(([k]) => delete c[k]); Object.assign(c, v); delete c.spPruefen; delete c.spAuto; save(); render(); spNeu(); toast(`${kNr(c)} gespeichert`); return; }
    const L = spLernen(S.komponenten.filter(x => !x.entfernt)), vs = spTeilen(c, L).v; if('sn' in vs) v.sn = vs.sn; if(vs.baujahr) v.baujahr = vs.baujahr;
    spAnwenden(c, v); save(); render(); spNeu(); toast(`${kNr(c)} gespeichert`); },
  spspaeter: d => { const gr = UI.spG || '', n = spListe().pruefen.filter(x => gr==='' || x.c.gruppe===+gr).length; if(n){ UI.spI = ((UI.spI||0) + (+d.v) + n) % n; render(); spNeu(); } },
  spweg: d => { const c = by(S.komponenten, d.id); if(c){ if(c.spPruefen) spEinzelnZurueck(c); c.spWeg = true; save(); render(); spNeu(); toast(`${kNr(c)} bleibt beim Foxtag-Text`); } },
  spwegauf: () => { S.komponenten.forEach(c => delete c.spWeg); save(); render(); },
  spzurueck: () => { const n = S.komponenten.filter(c => c.spAus).length; if(!n) return toast('Nichts zurückzunehmen');
    openModal(`<h2>Einordnung zurücknehmen?</h2><p style="margin:0">Bei ${n} automatisch eingeordneten Komponenten werden Hersteller, Typ, Zu-/Abluft, Luftmenge, Leistung, Ort, Bezeichnung und Nummer wieder geleert. Von Hand geänderte Komponenten bleiben unverändert.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="spzurueckok" style="background:var(--bad);border-color:var(--bad)">Zurücknehmen</button></div>`); },
  spzurueckok: () => { let n = 0; S.komponenten.forEach(c => { if(c.spAus){ spEinzelnZurueck(c); n++; } }); closeModal(); save(); render(); toast(`Einordnung bei ${n} Komponenten zurückgenommen`); },
  kwweg: () => { UI.kw = null; render(); },
  kwalle: () => { const x = UI.kw; if(!x) return; const an = !x.zeilen.every(z => z.an); x.zeilen.forEach(z => z.an = an); render(); },
  kwstart: () => { const x = UI.kw; if(!x) return; const offen = x.zeilen.filter(z => z.g==='').length, vor = S.komponenten.length;
    if(offen){ toast(`Bei ${offen} Zeilen fehlt noch die Gruppe. Oder „Nicht übernehmen“ wählen.`); return; }
    let summe = 0;
    x.zeilen.filter(z => z.g!=='x').forEach(z => { const g = +z.g, w = kwFelder(z.w); let nr = Math.max(0, ...S.komponenten.filter(c => c.anlageId===x.aid && c.gruppe===g).map(c => c.nr));
      for(let i=0; i<z.n; i++){ nr++; summe++; S.komponenten.push({id:'c'+uid(), anlageId:x.aid, gruppe:g, nr, sub:0, typId:z.t, standort:'', sn:'', baujahr:'', letzte:null, ...w}); } });
    const zus = nachtragen(S.komponenten.slice(vor));
    UI.kw = null; UI.kOpen = true; save(); render(); toast(`${summe} Komponenten angelegt${zus}. Jetzt kann die Brandschutz-Liste folgen.`); },
  imweg: () => { UI.kw = null; UI.xi = null; render(); },
  imkopf: d => { const x = UI.kw || UI.xi; if(!x) return; x.kopf = +d.z; x.aus = {}; if(x===UI.kw) kwErkennen(x); else xiErkennen(x); render(); },
  xiweg: () => { UI.xi = null; render(); },
  xistart: () => { const x = UI.xi; if(!x) return; const plan = xiPlan(x), vor = S.komponenten.length; let nr = 0;
    plan.upd.forEach(p => { Object.assign(p.c, p.w); delete p.c.spAus; });
    plan.neu.forEach(p => { nr = nr || Math.max(0, ...S.komponenten.filter(c => c.anlageId===x.anlage && c.gruppe===x.gruppe).map(c => c.nr)); nr++;
      S.komponenten.push({id:'c'+uid(), anlageId:x.anlage, gruppe:x.gruppe, nr, sub:0, typId:x.typ, standort:'', sn:'', baujahr:'', letzte:null, ...p.w}); });
    const zus = nachtragen(S.komponenten.slice(vor));
    const aid = x.anlage; UI.xi = null; save(); UI.view = 'anlage'; UI.anlage = aid; UI.kOpen = true; render(); window.scrollTo(0,0);
    toast(`${plan.upd.length} ergänzt, ${plan.neu.length} neu angelegt${zus}`); },
  kfgruppe: d => { UI.fg = +d.v; render(); },
  kfschieb: d => { const g = +d.g, l = kfListe(g).filter(k => k!=='letzte'), i = l.indexOf(d.k), j = i + +d.v; if(i<0 || j<0 || j>=l.length) return; [l[i], l[j]] = [l[j], l[i]]; kfSetzen(g, l); },
  kfweg: d => { const g = +d.g, name = kLabel(d.k, g); const cfg = S.feldCfg = S.feldCfg || {};
    kfSetzen(g, kfListe(g).filter(k => k!=='letzte' && k!==d.k));
    // Eigenes Feld, das nirgends mehr genutzt wird und keine Angaben hat, ganz entfernen
    if(kfEigene().some(f => f.k===d.k) && !Object.values(cfg.gruppen).some(l => l.includes(d.k)) && !S.komponenten.some(c => String(c[d.k]||'').trim())){
      cfg.eigene = cfg.eigene.filter(f => f.k!==d.k); if(cfg.optionen) delete cfg.optionen[d.k]; if(cfg.namen) delete cfg.namen[d.k]; save(); render(); }
    toast(`${name} aus Gruppe ${g} entfernt`); },
  kfreset: d => { const g = +d.g; if(S.feldCfg && S.feldCfg.gruppen) delete S.feldCfg.gruppen[g]; save(); render(); toast(`Gruppe ${g} nutzt wieder die Standard-Felder`); },
  gruppedel: d => { const g = +d.v;
    if(S.komponenten.some(c => !c.entfernt && c.gruppe===g) || S.typen.some(t => t.gruppe===g)){ toast('Die Gruppe ist noch in Benutzung'); return; }
    if(S.gruppen) delete S.gruppen[g];
    if(S.feldCfg && S.feldCfg.gruppen) delete S.feldCfg.gruppen[g]; // Feldeinstellung nicht an eine spätere Gruppe mit derselben Nummer vererben
    if(GRUPPEN[g]) S.gruppenWeg = [...new Set([...(S.gruppenWeg||[]), g])];
    save(); render(); toast('Gruppe gelöscht'); },
  stilllegen: d => { const oa = offenerAuftrag(d.a);
    if(oa){ openModal(`<h2>Noch nicht möglich</h2><p style="margin:0">Für diese Anlage ist Auftrag ${h(oa.nr)} noch offen. Bitte zuerst abschließen oder löschen.</p><div class="row" style="justify-content:flex-end"><button class="btn pri" data-close>Verstanden</button></div>`); return; }
    UI.stillA = d.a;
    openModal(`<h2>Wartungsvertrag stilllegen?</h2><p style="margin:0">Die Anlage zählt dann nicht mehr bei Fälligkeiten, erscheint nicht auf der Karte und kann nicht geplant werden. Alle Daten und Berichte bleiben erhalten, und du kannst sie jederzeit wieder aktivieren.</p>
      <form data-form="still" style="display:grid;gap:12px"><div class="fgrid"><label class="f" for="stam">Gekündigt zum<input id="stam" name="am" type="date" value="${iso(TODAY)}" required></label>
      <label class="f" for="stgr">Grund (optional)<input id="stgr" name="grund" placeholder="z. B. Kündigung durch Kunde" autocomplete="off"></label></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit" style="background:var(--bad);border-color:var(--bad)">Stilllegen</button></div></form>`); },
  stillauf: d => { const a = by(S.anlagen, d.a); if(!a) return; delete a.stillgelegt; save(); render(); toast('Wartungsvertrag wieder aktiv'); },
  importieren: () => importModal(),
  ksubneu: d => { const c = by(S.komponenten, d.c); if(!c) return; UI.kSubVon = c.id;
    const nr = `${kNr(c)}.${Math.max(0, ...kSubsVon(c).map(x => x.sub)) + 1}`, cl = by(S.checklisten, kMsrTyp(c.gruppe).checklisteId);
    openModal(`<h2>Unterkomponente ${nr} hinzufügen</h2>
      <p class="muted" style="margin:0">Zu ${kNr(c)} ${h(kText(c) || tname(typOf(c)))}. Typ ${h(tname(kMsrTyp(c.gruppe)))}, geprüft mit der Checkliste ${h((cl||{}).name||'')}. Sie bleibt ein eigener Prüfpunkt.</p>
      <form data-form="ksub" style="display:grid;gap:12px">${kFormFelder(null, c.gruppe, c.anlageId, 'ks_')}
        <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Unterkomponente anlegen</button></div></form>`); },
  kadd: d => { const g = +d.g; if(UI.addK && UI.addG===g) UI.addK = false; else { UI.addK = true; UI.addG = g; UI.kOpen = true; } render(); },
  af: d => { UI.af = d.v; render(); },
  sf: d => { UI.sf = d.v; render(); },
  at: d => { UI.at = d.v; render(); },
  ideedel: d => { ideenSchreiben(ideenLesen().filter(x => x.id!==d.id)); render(); toast('Notiz gelöscht'); },
  ideencopy: () => {
    const text = ideenLesen().map(x => `- ${fmt(x.am)}: ${x.text}`).join(String.fromCharCode(10));
    try{ navigator.clipboard.writeText(text).then(() => toast('Notizen kopiert'), () => toast('Kopieren nicht möglich, bitte Text markieren')); }catch(e){ toast('Kopieren nicht möglich, bitte Text markieren'); }
  },
  mapf: d => { UI.mapF = d.v; render(); },
  minif: d => { UI.miniF = d.v; render(); },
  ksort: d => { UI.ks = d.v; render(); },
  kmodus: d => { UI.km = d.v; UI.ks = null; render(); },
  kunde: (d,t,e) => { e.stopPropagation(); UI.view = 'kunde'; UI.kunde = d.id; UI.menu = false; render(); window.scrollTo(0,0); },
  kbuch: d => { UI.kb = d.v; render(); },
  mapsel: (d,t,e) => { e.stopPropagation(); UI.mapSel = d.id || null; UI.mapFocus = !!d.id; if(UI.view!=='karte'){ UI.view = 'karte'; window.scrollTo(0,0); } render(); },
  clopen: d => { UI.at = 'checklisten'; UI.cl = d.id; render(); },
  setstatus: d => { const A = curA();
    if(d.v==='geplant' && !A.techIds.length){ if(!me().app || me().entfernt){ toast('Bitte zuerst über „Bearbeiten“ einen Techniker einteilen'); editModal(A); return; } A.techIds = [me().id]; }
    A.status = d.v; save(); render(); toast(d.v==='geplant' ? `Freigegeben: liegt jetzt in der App bei ${techNames(A.techIds)}` : `Status: ${statusLabel(d.v)}`); },
  notizdel: d => { const a = by(S.anlagen, d.a); a.notizen = (a.notizen||[]).filter(n => n.id!==d.id); save(); render(); toast('Notiz gelöscht'); },
  dokopen: (d,t,e) => { e.stopPropagation(); dokOeffnen(d.a, d.id); },
  dokdel: d => {
    const doc = (by(S.anlagen, d.a).dateien||[]).find(x => x.id===d.id); if(!doc) return;
    UI.dokDel = {a:d.a, id:d.id};
    openModal(`<h2>Datei löschen?</h2><p style="margin:0">„${h(doc.name)}“ wird endgültig gelöscht.</p>
      <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="dokdelok" style="background:var(--bad);border-color:var(--bad)">Löschen</button></div>`);
  },
  dokdelok: async () => {
    const {a:aid, id} = UI.dokDel || {}; const a = by(S.anlagen, aid); if(!a) return closeModal();
    a.dateien = (a.dateien||[]).filter(x => x.id!==id);
    try{ await IDB.del(id, 'files'); }catch(e){}
    save(); closeModal(); render(); toast('Datei gelöscht');
  },
  kedit: d => kompEditModal(by(S.komponenten, d.c)),
  stoerneu: (d,t,e) => { e.stopPropagation(); stoerModal(null, by(S.komponenten, d.c), d.nr || ''); },
  stoeredit: (d,t,e) => { e.stopPropagation(); const x = by(S.stoerungen, d.id); if(x) stoerModal(x, by(S.komponenten, x.kompId), x.auftragNr); },
  kdel: () => {
    const c = by(S.komponenten, UI.kEdit); if(!c) return;
    const offen = S.auftraege.filter(a => isOpen(a) && a.kompIds.includes(c.id));
    openModal(`<h2>Komponente ${kNr(c)} entfernen?</h2>
      <p style="margin:0">${h(typLabel(typOf(c)))} · ${h(kText(c))}</p>
      <p style="margin:0">Sie verschwindet aus der Anlage und aus künftigen Prüfungen. Alte Wartungsberichte bleiben unverändert.</p>
      ${kSubsVon(c).length ? `<p class="err" style="margin:0">Auch ${kSubsVon(c).length===1 ? 'die Unterkomponente' : 'die '+kSubsVon(c).length+' Unterkomponenten'} ${kSubsVon(c).map(kNr).join(', ')} ${kSubsVon(c).length===1 ? 'wird' : 'werden'} entfernt.</p>` : ''}
      ${offen.length ? `<p class="err" style="margin:0">Sie wird auch aus ${offen.length===1 ? 'dem offenen Auftrag' : offen.length+' offenen Aufträgen'} ${offen.map(a => a.nr).join(', ')} genommen.</p>` : ''}
      <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="kdelok" style="background:var(--bad);border-color:var(--bad)">Entfernen</button></div>`);
  },
  kdelok: () => {
    const c = by(S.komponenten, UI.kEdit); if(!c) return closeModal();
    const weg = [c, ...kSubsVon(c)];
    weg.forEach(x => { x.entfernt = true; S.auftraege.filter(a => isOpen(a) && !a.korrektur).forEach(a => { a.kompIds = a.kompIds.filter(id => id!==x.id); delete a.pr[x.id]; });
      S.stoerungen.filter(y => y.kompId===x.id && y.status==='offen').forEach(y => { y.status = 'behoben'; y.text = [y.text, `Komponente am ${fmt(iso(TODAY))} entfernt.`].filter(Boolean).join('\n'); }); });
    save(); closeModal(); render(); toast(`Komponente ${kNr(c)} entfernt`);
  },
  aedit: () => editModal(curA()),
  ageprueft: () => { const A = curA(); A.geprueft = true; A.geprueftVon = me().name; save(); render(); toast(`Auftrag ${A.nr} als geprüft markiert`); },
  azurueck: () => {
    const A = curA(), lauf = A.status==='laeuft';
    if(A.korrektur && lauf){ toast('Während einer Korrektur nicht möglich. Der Techniker kann die Korrektur in der App abbrechen.'); return; }
    openModal(`<h2>Auftrag ${A.nr} zurückziehen?</h2>
      <p style="margin:0">Der Auftrag verschwindet aus der App von ${h(techNames(A.techIds))} und steht wieder auf „In Planung“. Termin und Zuteilung bleiben gespeichert, du kannst ihn danach neu freigeben.</p>
      ${lauf ? `<p class="err" style="margin:0">Der Techniker hat schon angefangen. Bereits erfasste Prüfungen bleiben erhalten.</p>` : ''}
      <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="azurueckok">Zurückziehen</button></div>`);
  },
  azurueckok: () => { const A = curA(); A.status = 'planung'; save(); closeModal(); render(); toast(`Auftrag ${A.nr} aus der App zurückgezogen`); },
  adel: () => {
    const A = curA(), done = Object.values(A.pr).filter(p => p.done).length;
    openModal(`<h2>Auftrag ${A.nr} löschen?</h2>
      <p style="margin:0">Der Auftrag wird endgültig gelöscht und verschwindet auch aus der App. Die Anlage und ihre Komponenten bleiben unverändert.</p>
      ${done ? `<p class="err" style="margin:0">Achtung: ${done} bereits geprüfte Komponente${done>1?'n':''} gehen dabei verloren.</p>` : ''}
      <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="adelok" style="background:var(--bad);border-color:var(--bad)">Endgültig löschen</button></div>`);
  },
  adelok: () => { const A = curA(); S.auftraege = S.auftraege.filter(x => x.id!==A.id);
    S.stoerungen.forEach(y => { if(y.auftragNr===A.nr) y.auftragNr = ''; }); /* Störungen bleiben an der Komponente */ save(); closeModal(); UI.view = 'auftraege'; UI.auftrag = null; render(); window.scrollTo(0,0); toast(`Auftrag ${A.nr} gelöscht`); },
  inapp: d => { S.mode = 'app'; UI.auftrag = d.id; UI.app.screen = 'auftrag'; save(); render(); window.scrollTo(0,0); },
  apptab: d => { UI.app.tab = d.v; render(); },
  appopen: d => { UI.auftrag = d.id; UI.app.screen = 'auftrag'; UI.app.q = ''; render(); window.scrollTo(0,0); },
  appneu: () => { if(!me().eigen) return; UI.app.screen = 'neu'; UI.app.neuAnlage = null; UI.app.nq = ''; render(); window.scrollTo(0,0); },
  appneuwahl: d => { UI.app.neuAnlage = d.id; render(); window.scrollTo(0,0); },
  appneuvorhanden: d => {
    const A = by(S.auftraege, d.id), u = me(); if(!A) return;
    if(A.korrektur && A.status==='laeuft'){ toast('Dieser Auftrag wird gerade korrigiert.'); return; }
    if(!A.techIds.includes(u.id)){ A.techIds.push(u.id); A.verlauf = (A.verlauf||[]).concat(`${fmt(iso(TODAY))} ${nowTime()}: ${u.name} hat sich vor Ort selbst zugeteilt`); }
    if(A.status==='planung') A.status = 'geplant';
    save(); UI.auftrag = A.id; UI.app.screen = 'auftrag'; UI.app.neuAnlage = null; render(); window.scrollTo(0,0);
  },
  appneuanlegen: () => {
    const aid = UI.app.neuAnlage, u = me(); if(!aid || !u.eigen || offenerAuftrag(aid)) return render();
    const umfang = (document.querySelector('input[name=nUmfang]:checked') || {}).value || 'ganz';
    const ks = kompsOf(aid).filter(c => umfang==='ganz' || ['bad','warn'].includes(st(c).cls) || !c.letzte);
    if(!ks.length){ toast('Keine Komponente im gewählten Umfang'); return; }
    const A = {id:uid(), nr:'A-'+(S.nextAuftrag++), anlageId:aid, datum:iso(TODAY), zeit:nowTime(), techIds:[u.id], status:'laeuft', umfang, kompIds:ks.map(c => c.id), pr:{},
      bem:'', kunde:'', sigTech:null, sigKunde:null, vorOrt:true, angelegtVon:u.name, angelegtAm:`${fmt(iso(TODAY))} ${nowTime()}`, geprueft:false};
    const kt = (by(S.anlagen, aid)||{}).kontakt; if(kt){ A.ansp = kt.name; A.tel = kt.tel; }
    S.auftraege.push(A); clFesthalten(A); save();
    UI.auftrag = A.id; UI.app.screen = 'auftrag'; UI.app.neuAnlage = null; render(); window.scrollTo(0,0);
    toast(`Auftrag ${A.nr} angelegt. Das Büro sieht ihn zum Prüfen.`);
  },
  appgrp: d => {
    const A = curA(); const zu = (UI.app.zu = UI.app.zu || {})[A.id] = UI.app.zu[A.id] || {};
    const gruppen = [...new Set(auftragKomps(A).map(c => c.gruppe))];
    if(d.v==='alle-zu') gruppen.forEach(g => zu[g] = true);
    else if(d.v==='alle-auf') gruppen.forEach(g => zu[g] = false);
    else zu[d.v] = !zu[d.v];
    document.getElementById('klist').innerHTML = appKompList(A);
  },
  appback: d => { if(d.v==='neu') UI.app.neuAnlage = null; UI.app.screen = d.v; render(); window.scrollTo(0,0); },
  appstart: () => { const A = curA(); clFesthalten(A); A.status = 'laeuft'; save(); render(); },
  appkomp: d => { UI.app.komp = d.c; UI.app.screen = 'komp'; render(); window.scrollTo(0,0); },
  appkdone: d => { const A = curA(); if(!appBearbeitbar(A)) return;
    const c = by(S.komponenten, d.c), p = prOf(A, d.c);
    const leer = c ? clFor(A, c).filter(x => ['ion','ionv','checkbox'].includes(x.typ) && (!p.f[x.id] || p.f[x.id].v==null || p.f[x.id].v==='')).length : 0;
    if(leer && !d.trotzdem){ UI.kdone = d.c;
      openModal(`<h2>Noch ${leer} ${leer===1 ? 'Prüfpunkt' : 'Prüfpunkte'} offen</h2><p style="margin:0">Trotzdem speichern? Die Komponente gilt dann als geprüft, offene Punkte stehen im Bericht als „–“.</p>
        <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Weiter prüfen</button><button class="btn pri" data-act="kdoneok">Trotzdem speichern</button></div>`); return; }
    closeModal(); p.done = true; p.allio = []; save(); UI.app.screen = 'auftrag'; render(); window.scrollTo(0,0); toast('Prüfung gespeichert'); },
  stdel: () => { const x = by(S.stoerungen, (UI.stoer||{}).id); if(!x) return; UI.stDel = x.id;
    openModal(`<h2>Störung #${x.nr} löschen?</h2><p style="margin:0">Für falsch oder doppelt angelegte Störungen. Sie verschwindet auch aus dem Bericht, sobald er neu abgeschickt wird. Das lässt sich nicht rückgängig machen.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="stdelok" style="background:var(--bad);border-color:var(--bad)">Löschen</button></div>`); },
  stdelok: () => { const x = by(S.stoerungen, UI.stDel); closeModal(); if(!x) return; S.stoerungen = S.stoerungen.filter(y => y.id!==x.id);
    S.auftraege.forEach(A => { if(A.autoSt) A.autoSt = A.autoSt.filter(y => y.id!==x.id); }); save(); render(); toast(`Störung #${x.nr} gelöscht`); },
  appkneu: d => { const A = curA(); if(!appBearbeitbar(A)) return; if(A.korrektur){ toast('Während einer Korrektur können keine Komponenten dazukommen'); return; }
    const ks = auftragKomps(A); UI.kNeuG = +(d && d.g) || (ks[0] || {}).gruppe || 1; komponenteNeuModal(); },
  appkedit: d => { const A = curA(); if(!appBearbeitbar(A)) return; const c = by(S.komponenten, d.c); if(c) kompEditModal(c); },
  kdoneok: () => ACT.appkdone({c: UI.kdone, trotzdem: true}),
  kundone: d => { const A = curA(); if(!appBearbeitbar(A)) return; prOf(A, d.c).done = false; save(); render(); toast('Komponente gilt wieder als nicht geprüft'); },
  appabschluss: () => { UI.app.screen = 'abschluss'; render(); window.scrollTo(0,0); },
  appsend: d => { const A = curA(); if(!A || A.status!=='laeuft'){ toast('Der Bericht ist schon beim Büro'); UI.app.screen = 'auftrag'; render(); return; }
    if(!A.sigTech && !(d && d.ok)){ openModal(`<h2>Ohne Unterschrift abschicken?</h2><p style="margin:0">Der Bericht hat noch keine Techniker-Unterschrift.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Unterschreiben</button><button class="btn pri" data-act="appsendok">Trotzdem abschicken</button></div>`); return; }
    closeModal();
    if(!berichtSenden(A)){ toast('Keine geprüfte Komponente, der Bericht wurde nicht verschickt'); UI.app.screen = 'auftrag'; render(); return; }
    UI.app.screen = 'gesendet'; render(); window.scrollTo(0,0); },
  appsendok: () => ACT.appsend({ok:true}),
  korrabbruch: () => openModal(`<h2>Korrektur abbrechen?</h2><p style="margin:0">Alle Änderungen seit „Korrigieren“ werden verworfen. Der bisherige Bericht bleibt unverändert gültig.</p>
    <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Weiter korrigieren</button><button class="btn pri" data-act="korrabbruchok" style="background:var(--bad);border-color:var(--bad)">Korrektur abbrechen</button></div>`),
  korrabbruchok: () => { const A = curA(); closeModal(); if(!A || !A.korrSnap) return; korrekturAbbrechen(A);
    save(); if(S.mode==='app') UI.app.screen = 'auftrag'; render(); toast('Korrektur abgebrochen, der bisherige Bericht gilt'); },
  setf: d => {
    const A = curA(); if(!appBearbeitbar(A)) return; const p = prOf(A,d.c), cur = (p.f[d.f]||{}).v;
    p.f[d.f] = Object.assign({}, p.f[d.f], {v: d.v==='toggle' ? !cur : (cur===d.v ? null : d.v)});
    save(); render();
  },
  allio: d => {
    const A = curA(); if(!appBearbeitbar(A)) return; const p = prOf(A,d.c), c = by(S.komponenten,d.c);
    // Zweiter Druck nimmt genau die automatisch gesetzten Punkte wieder zurück (falls inzwischen nicht von Hand geändert)
    if((p.allio||[]).length){
      p.allio.forEach(id => { const x = clFor(A,c).find(y => y.id===id), cur = p.f[id]; if(!x || !cur) return;
        if(cur.v!==(x.typ==='checkbox' ? true : 'io')) return;
        if(Object.keys(cur).length===1) delete p.f[id]; else p.f[id] = Object.assign({}, cur, {v:null}); });
      p.allio = []; save(); render(); toast('i.O. zurückgenommen'); return;
    }
    const gesetzt = [];
    clFor(A,c).forEach(x => { const cur = p.f[x.id]; if(cur && cur.v!=null && cur.v!=='') return;
      if(x.typ==='ionv' || x.typ==='ion'){ p.f[x.id] = {v:'io'}; gesetzt.push(x.id); } if(x.typ==='checkbox'){ p.f[x.id] = {v:true}; gesetzt.push(x.id); } });
    p.allio = gesetzt;
    save(); render();
  },
  fotodel: d => { if(!appBearbeitbar(curA())) return; UI.fotoDel = d;
    openModal(`<h2>Foto löschen?</h2><div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Behalten</button><button class="btn pri" data-act="fotodelok" style="background:var(--bad);border-color:var(--bad)">Löschen</button></div>`); },
  fotodelok: () => { const d = UI.fotoDel; closeModal(); if(d && appBearbeitbar(curA())){ prOf(curA(),d.c).fotos.splice(+d.i,1); save(); render(); } },
  sigclear: d => { curA()[d.k] = null; save(); render(); },
  sigvoll: () => sigVollbild(),
  sfix: d => { const x = by(S.stoerungen,d.id); x.status = x.status==='offen' ? 'behoben' : 'offen'; save(); render(); toast(x.status==='behoben' ? `Störung #${x.nr} behoben` : `Störung #${x.nr} wieder offen`); },
  fdel: d => { const cl = by(S.checklisten,UI.cl), x = cl && cl.felder.find(y => y.id===d.id); if(!x) return; UI.fDel = d.id;
    openModal(`<h2>Prüfpunkt löschen?</h2><p style="margin:0">„${h(x.label)}“ wird aus der Checkliste „${h(cl.name)}“ entfernt. Laufende und erledigte Aufträge behalten ihre Prüfpunkte.</p>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="fdelok" style="background:var(--bad);border-color:var(--bad)">Löschen</button></div>`); },
  fdelok: () => { const cl = by(S.checklisten,UI.cl); if(cl) cl.felder = cl.felder.filter(x => x.id!==UI.fDel); closeModal(); save(); render(); toast('Prüfpunkt gelöscht'); },
  fmove: d => { const cl = by(S.checklisten,UI.cl), i = +d.i, j = i + +d.d; [cl.felder[i], cl.felder[j]] = [cl.felder[j], cl.felder[i]]; save(); render(); },
  qr: d => { const c = by(S.komponenten,d.c); openModal(`<h2>QR-Etikett</h2>${labelHtml(c)}<p class="muted" style="margin:0">Am Gerät anbringen. In der App öffnet der Scan direkt die Checkliste dieser Komponente.</p><div class="row" style="justify-content:flex-end"><button class="btn" data-close>Schließen</button></div>`, () => drawQr(modal)); },
  labels: d => { openModal(`<h2>QR-Etiketten ${h(ctx(d.a).o.nr)}</h2><div style="display:grid;gap:10px">${kompsOf(d.a).map(labelHtml).join('')}</div><div class="row" style="justify-content:flex-end"><button class="btn" data-close>Schließen</button></div>`, () => drawQr(modal)); },
  reset: () => openModal(`<h2>Beispieldaten zurücksetzen?</h2><p style="margin:0">Alle Änderungen, importierten Daten, Aufträge und Berichte in diesem Browser werden gelöscht.</p>
    <div class="row" style="justify-content:flex-end"><button class="btn ghost" data-close>Abbrechen</button><button class="btn pri" data-act="resetok">Zurücksetzen</button></div>`),
  resetok: () => { S = seed(); migrate(); save(); dateienAufraeumen(); closeModal(); UI.view = 'start'; UI.app.screen = 'liste'; render(); toast('Beispieldaten wiederhergestellt'); }
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if(!t || !ACT[t.dataset.act] || t.disabled) return;
  if(t.closest('#modal') && !['resetok','adelok','azurueckok','dokdelok','kdel','kdelok','korrekturok','sbtoggle','sbbreit','sbmove','sbreset','kdoneok','fotodelok','korrabbruchok','fdelok','bvorlageok','spzurueckok','appsendok','stdel','stdelok'].includes(t.dataset.act)) return;
  if(t.closest('.gres')){ document.querySelectorAll('[data-gq]').forEach(i => i.value = ''); document.querySelectorAll('.gres').forEach(g => g.hidden = true); UI.menu = false; e.preventDefault(); }
  ACT[t.dataset.act](t.dataset, t, e);
});
const app = document.getElementById('app');
app.addEventListener('input', e => {
  const t = e.target, k = t.dataset.in;
  if(t.hasAttribute('data-calc')) return calc();
  if(!k) return;
  if(k==='q'){ UI.q = t.value; document.getElementById('alist').innerHTML = kundenList(); tabellenBeschriften(); return; }
  if(k==='ksort'){ UI.ks = t.value; document.getElementById('alist').innerHTML = kundenList(); tabellenBeschriften(); return; }
  if(k==='appq'){ UI.app.q = t.value; document.getElementById('klist').innerHTML = appKompList(curA()); return; }
  if(k==='appneuq'){ UI.app.nq = t.value; document.getElementById('neulist').innerHTML = appNeuListe(); return; }
  const A = curA(); if(!A) return;
  if(S.mode==='app' && A.status!=='laeuft') return;
  if(k==='bem' || k==='kunde'){ A[k] = t.value; return save(); }
  const p = prOf(A, t.dataset.c);
  const key = {fv:'v', fm:'m', fsw:'sw'}[k];
  p.f[t.dataset.f] = Object.assign({}, p.f[t.dataset.f], {[key]: t.value});
  if(k==='fv' && t.tagName==='INPUT'){ const c = by(S.komponenten, t.dataset.c), x = c && clFor(A, c).find(y => y.id===t.dataset.f);
    if(x && x.max!=null) p.f[x.id].over = !!t.value.trim() && (x.ab ? messNum(t.value) >= x.max : messNum(t.value) > x.max); }
  save();
});
app.addEventListener('change', e => {
  const t = e.target;
  if(t.dataset.uin){
    const u = by(S.users, t.dataset.id), f = t.dataset.uin;
    if(f==='name' || f==='email'){ const w = t.value.trim();
      if(f==='name' && !w){ toast('Der Name darf nicht leer sein'); render(); return; }
      u[f] = w; save(); toast(f==='name' ? 'Name geändert' : 'E-Mail geändert'); return; }
    const vorher = {rolle:u.rolle, web:u.web, app:u.app};
    if(f==='rolle'){ u.rolle = t.value; u.web = t.value!=='techniker'; u.app = t.value!=='buero'; }
    else u[f] = t.checked;
    // Ungültige Änderung zurücknehmen statt still einen anderen Zugang einzuschalten
    if(!aktiveUser().some(x => x.rolle==='admin' && x.web)){ Object.assign(u, vorher); save(); render(); toast('Mindestens ein Administrator mit Web-Zugang muss bleiben'); return; }
    if(!u.web && !u.app){ Object.assign(u, vorher); save(); render(); toast('Jeder Benutzer braucht mindestens einen Zugang. Zum Sperren bitte „Entfernen“.'); return; }
    if(!u.app && vorher.app){ const n = technikerAustragen(u.id); if(n) setTimeout(() => toast(`${u.name} hat keinen App-Zugang mehr und wurde aus ${n} offenen ${n===1 ? 'Auftrag' : 'Aufträgen'} genommen`), 50); }
    save(); render(); return;
  }
  if(t.dataset.foto && t.files[0]){ if(!appBearbeitbar(curA())) return; return addFoto(t.files[0], t.dataset.foto); }
  if(t.dataset.dupload && t.files.length) return dateienHochladen(t.dataset.dupload, [...t.files]);
  if(t.dataset.kimport && t.files[0]){
    const aid = t.dataset.kimport;
    readTable(t.files[0]).then(async rows => { const n = importKomponenten(aid, rows); spAlleEinordnen(); const ok = await saveNow(); render(); toast(`${n.neu} Komponenten neu angelegt, ${n.ergaenzt} vorhandene ergänzt` + (n.andererTyp ? `. ${n.andererTyp} haben in Foxtag einen anderen Typ und wurden nicht übernommen (bitte prüfen)` : '') + (n.ohneNr ? `. ${n.ohneNr} Zeilen ohne Nummer übersprungen` : '') + (n.fehlen ? `. ${n.fehlen} stehen nicht mehr in der Datei und bleiben erhalten` : '') + (ok ? '' : '. Achtung: konnte nicht dauerhaft gespeichert werden')); })
      .catch(ex => toast(ex.message || 'Die Datei konnte nicht gelesen werden.'));
    return;
  }
  if(t.dataset.in==='fv' && t.tagName==='INPUT'){
    const c = by(S.komponenten,t.dataset.c); if(!c) return; const x = clFor(curA(),c).find(y => y.id===t.dataset.f); if(!x) return;
    if(x.max==null) return;
    const over = !!t.value.trim() && (x.ab ? messNum(t.value) >= x.max : messNum(t.value) > x.max);
    const p = prOf(curA(), c.id), war = !!(p.f[x.id]||{}).over; p.f[x.id] = Object.assign({}, p.f[x.id], {v:t.value, over});
    save();
    if(war!==over){ const hint = t.closest('.pp') && t.closest('.pp').querySelector('.hint'); if(hint){ hint.style.color = over ? 'var(--bad)' : ''; hint.style.fontWeight = over ? '600' : ''; hint.innerHTML = grenzText(x, over); } }
    if(over) toast(x.ab ? `Ab ${x.max} ${x.einheit} muss getauscht werden` : `Grenzwert ${x.max} ${x.einheit} überschritten`);
  }
});
app.addEventListener('submit', e => {
  e.preventDefault(); const f = new FormData(e.target), kind = e.target.dataset.form;
  if(kind==='idee'){ const text = String(f.get('text')||'').trim(); if(!text) return;
    ideenSchreiben(ideenLesen().concat({id:uid(), text, am:iso(TODAY), zeit:nowTime()})); render(); toast('Notiz gespeichert'); return; }
  if(kind==='login'){ anmelden(String(f.get('user')||''), String(f.get('pw')||'')); return; }
  if(kind==='notiz'){
    const a = by(S.anlagen, e.target.dataset.a), text = String(f.get('text')||'').trim(); if(!text) return;
    (a.notizen = a.notizen || []).push({id:uid(), text, am:new Date().toISOString(), von:me().name});
    save(); render(); toast('Notiz gespeichert');
  }
  if(kind==='kfplus'){ const g = +f.get('g'), k = f.get('k'); kfSetzen(g, [...kfListe(g).filter(x => x!=='letzte'), k]); toast(`${kLabel(k,g)} zu Gruppe ${g} hinzugefügt`); }
  if(kind==='kfneu'){ const g = +f.get('g'), name = String(f.get('name')||'').trim(); if(!name) return;
    if(kAlle().some(k => String(kLabel(k,g)).toLowerCase()===name.toLowerCase())){ toast(`Das Feld „${name}“ gibt es schon. Du kannst es oben hinzufügen.`); return; }
    const cfg = S.feldCfg = S.feldCfg || {}, k = 'f'+uid(), w = kfWerte(f.get('auswahl'));
    cfg.eigene = [...(cfg.eigene||[]), {k, label:name}];
    if(w.length){ cfg.optionen = cfg.optionen || {}; cfg.optionen[k] = w; }
    kfSetzen(g, [...kfListe(g).filter(x => x!=='letzte'), k]); toast(`Feld ${name} angelegt`); }
  if(kind==='gruppeneu'){
    const name = String(f.get('name')||'').trim(); if(!name) return;
    if(alleGruppen().some(g => gnameRoh(g).toLowerCase()===name.toLowerCase())){ toast(`Die Gruppe „${name}“ gibt es schon`); return; }
    const nr = Math.max(0, ...alleGruppen()) + 1;
    S.gruppen = S.gruppen || {}; S.gruppen[nr] = name; S.gruppenWeg = (S.gruppenWeg||[]).filter(x => x!==nr);
    save(); render(); toast(`Gruppe ${nr} ${name} angelegt`);
  }
  if(kind==='addk'){
    const typId = f.get('typ'), t = by(S.typen,typId);
    const gr = parseInt(f.get('gruppe'),10) || t.gruppe;
    const nr = Math.max(0, ...S.komponenten.filter(c => c.anlageId===UI.anlage && c.gruppe===gr).map(c => c.nr)) + 1;
    const c = {id:'c'+uid(), anlageId:UI.anlage, gruppe:gr, nr, typId, standort:'', sn:'', baujahr:'', letzte:null, ...kFelderLesen(f)};
    S.komponenten.push(c); const zus = nachtragen([c]); save(); render(); toast(`Komponente ${kNr(c)} angelegt${zus}`);
  }
  if(kind==='fadd'){
    const typ = f.get('typ'), max = String(f.get('max')||'').trim();
    by(S.checklisten,UI.cl).felder.push({id:uid(), typ, label:f.get('label'), einheit: typ==='wert' ? (f.get('einheit')||'') : '', max: typ==='wert' && max ? messNum(max) : null});
    save(); render(); toast('Feld hinzugefügt');
  }
  if(kind==='uadd'){
    const rolle = f.get('rolle');
    S.users.push({id:'u'+uid(), name:String(f.get('name')).trim(), email:String(f.get('email')||'').trim(), rolle, web:rolle!=='techniker', app:rolle!=='buero', eigen:rolle!=='buero'});
    save(); render(); toast('Benutzer angelegt');
  }
  if(kind==='mail'){ S.settings.bueroMail = f.get('an'); save(); render(); toast('E-Mail-Empfänger gespeichert'); }
});
document.addEventListener('change', e => {
  if(!e.target.matches('[data-whosel]')) return;
  const w = document.getElementById('who'); w.value = e.target.value; w.dispatchEvent(new Event('change'));
});
document.getElementById('who').addEventListener('change', e => {
  S.currentUser = e.target.value; UI.app.screen = 'liste'; UI.menu = false;
  if(me().rolle!=='admin' && UI.view==='admin') UI.view = 'start';
  save(); render(); toast('Angemeldet als '+me().name);
});

function addFoto(file, cid){
  const fr = new FileReader();
  fr.onload = () => { const img = new Image(); img.onload = () => {
    const sc = Math.min(1, 900/Math.max(img.width,img.height)); const cv = document.createElement('canvas');
    cv.width = Math.round(img.width*sc); cv.height = Math.round(img.height*sc); cv.getContext('2d').drawImage(img,0,0,cv.width,cv.height);
    prOf(curA(),cid).fotos.push(cv.toDataURL('image/jpeg',.72)); save(); render();
  }; img.src = fr.result; };
  fr.readAsDataURL(file);
}
function initSig(cv){
  const A = curA(); if(!A) return;
  const key = cv.dataset.sig, r = cv.getBoundingClientRect(), dpr = window.devicePixelRatio || 1;
  if(!r.width) return;
  cv.width = r.width*dpr; cv.height = r.height*dpr;
  const c = cv.getContext('2d'); c.scale(dpr,dpr);
  const lw = cv.closest('#sigvoll') ? 4.2 : 3.4; // kräftiger Strich, im Vollbild etwas dicker
  c.lineWidth = lw; c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = c.fillStyle = getComputedStyle(document.documentElement).getPropertyValue('--paper-ink').trim() || '#1a1f24';
  if(A[key]){ const img = new Image(); img.onload = () => {
    // Unterschrift unverzerrt einpassen (z. B. nach Vollbild im Querformat)
    const w = img.width, hh = img.height, f = Math.min(r.width*dpr/w, r.height*dpr/hh) / dpr;
    c.drawImage(img, 0, 0, w*f, hh*f); }; img.src = A[key]; }
  let down = false, last = null;
  const pt = e => { const b = cv.getBoundingClientRect(); return [e.clientX-b.left, e.clientY-b.top]; };
  cv.onpointerdown = e => { down = true; last = pt(e); cv.setPointerCapture(e.pointerId); c.beginPath(); c.arc(last[0],last[1],lw/2,0,7); c.fill(); };
  cv.onpointermove = e => { if(!down) return; const p = pt(e); c.beginPath(); c.moveTo(last[0],last[1]); c.lineTo(p[0],p[1]); c.stroke(); last = p; };
  cv.onpointerup = cv.onpointercancel = () => { if(!down) return; down = false; A[key] = cv.toDataURL('image/png'); if(key==='sigTech') A.sigName = me().name; save(); };
}
/* Unterschrift im Vollbild, am Handy möglichst im Querformat */
function sigVollbild(){
  const A = curA(); if(!A) return;
  const el = document.createElement('div');
  el.id = 'sigvoll';
  el.innerHTML = `<div class="sv-kopf"><b>Unterschrift Techniker</b><span class="sv-dreh">Handy quer halten für mehr Platz</span></div>
    <canvas class="sig" data-sig="sigTech" aria-label="Unterschriftenfeld Techniker im Vollbild"></canvas>
    <div class="signame">${h(me().name)} · Gundermann GmbH</div>
    <div class="row sv-fuss"><button class="btn sigdel" data-sv="loeschen">${ico('muell')} Löschen</button><button class="btn pri" data-sv="fertig">Fertig</button></div>`;
  document.body.appendChild(el);
  const cv = el.querySelector('canvas');
  const neu = () => setTimeout(() => initSig(cv), 120);
  const zu = () => {
    removeEventListener('resize', neu); document.removeEventListener('fullscreenchange', beiVollbild);
    try{ screen.orientation && screen.orientation.unlock && screen.orientation.unlock(); }catch(e){}
    if(document.fullscreenElement) document.exitFullscreen().catch(() => {});
    el.remove(); render();
  };
  const beiVollbild = () => { if(!document.fullscreenElement && document.getElementById('sigvoll')) zu(); };
  el.addEventListener('click', e => { const b = e.target.closest('[data-sv]'); if(!b) return;
    if(b.dataset.sv==='loeschen'){ A.sigTech = null; save(); initSig(cv); } else zu(); });
  addEventListener('resize', neu);
  const start = el.requestFullscreen ? el.requestFullscreen({navigationUI:'hide'}) : Promise.reject();
  start.then(() => { document.addEventListener('fullscreenchange', beiVollbild);
      return screen.orientation && screen.orientation.lock ? screen.orientation.lock('landscape') : null; })
    .catch(() => {}).finally(neu);
  neu();
}
let toastT;
function toast(msg){ const t = document.getElementById('toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 3000); }

app.addEventListener('toggle', e => { if(e.target.id==='kdetails') UI.kOpen = e.target.open; }, true);
/* Suche im Kopf: Kunden, Objekte, Aufträge, Störungen */
function gSuche(q){
  q = q.trim().toLowerCase();
  if(q.length < 2) return '';
  const treffer = [];
  S.kunden.filter(k => [k.nr, k.name, k.ort].join(' ').toLowerCase().includes(q)).slice(0,5)
    .forEach(k => treffer.push(`<button class="gitem" data-act="kunde" data-id="${k.id}"><span class="art">Kunde</span><b>${h(kName(k))}</b><small>${h(k.nr)} · ${h(k.ort)}</small></button>`));
  S.objekte.filter(o => [o.nr, o.name, o.adresse, o.ort].join(' ').toLowerCase().includes(q)).slice(0,6).forEach(o => {
    const a = S.anlagen.find(x => x.objektId===o.id); if(!a) return;
    treffer.push(`<button class="gitem" data-act="anlage" data-id="${a.id}"><span class="art">Objekt</span><b>${h(o.nr)} ${h(o.name)}</b><small>${h(o.adresse)}, ${h(o.ort)}</small></button>`); });
  S.auftraege.filter(a => a.nr.toLowerCase().includes(q)).slice(0,4).forEach(a => { const {o} = ctx(a.anlageId);
    treffer.push(`<button class="gitem" data-act="auftrag" data-id="${a.id}"><span class="art">Auftrag</span><b>${h(a.nr)} · ${h(statusLabel(a.status))}</b><small>${h(o.name)} · ${aDatum(a)}</small></button>`); });
  S.stoerungen.filter(x => ('#'+x.nr+' '+x.titel).toLowerCase().includes(q)).slice(0,3).forEach(x =>
    treffer.push(`<button class="gitem" data-act="gstoer"><span class="art">Störung</span><b>#${x.nr} ${h(x.titel)}</b><small>${h(x.status)}</small></button>`));
  return treffer.length ? treffer.join('') : `<div class="muted small" style="padding:8px">Nichts gefunden.</div>`;
}
document.addEventListener('input', e => {
  if(!e.target.matches('[data-gq]')) return;
  const box = e.target.parentElement.querySelector('.gres'), html = gSuche(e.target.value);
  box.innerHTML = html; box.hidden = !html;
});
// Messwertvergleich beim Tippen nachführen
document.addEventListener('input', e => {
  const t = e.target; if(!t.matches || !t.matches('input[data-in="fv"]')) return;
  const box = document.querySelector(`[data-vgl="${t.dataset.c}-${t.dataset.f}"]`), A = curA(), c = by(S.komponenten, t.dataset.c); if(!box || !A || !c) return;
  const x = clFor(A,c).find(y => y.id===t.dataset.f), vg = x && wertVergleich(A, c, x, t.value); if(!vg) return;
  box.innerHTML = vglText(vg, x); box.classList.toggle('abw', vg.auffaellig);
});
document.addEventListener('keydown', e => { if(e.key==='Escape') document.querySelectorAll('.gres').forEach(g => g.hidden = true); });
document.addEventListener('click', e => { if(!e.target.closest('.gsuche')) document.querySelectorAll('.gres').forEach(g => g.hidden = true); });

/* Kunde oder Objekt endgültig löschen, mit allem, was daran hängt */
function loeschUmfang(objektIds){
  const anlagen = S.anlagen.filter(a => objektIds.includes(a.objektId)), aIds = new Set(anlagen.map(a => a.id));
  const komps = S.komponenten.filter(c => aIds.has(c.anlageId)), kIds = new Set(komps.map(c => c.id));
  const auftraege = S.auftraege.filter(a => aIds.has(a.anlageId)), auIds = new Set(auftraege.map(a => a.id)), auNr = new Set(auftraege.map(a => a.nr));
  const berichte = S.berichte.filter(b => auIds.has(b.auftragId)), bIds = new Set(berichte.map(b => b.id));
  const stoerungen = S.stoerungen.filter(x => kIds.has(x.kompId) || auNr.has(x.auftragNr));
  return {anlagen, aIds, komps:komps.filter(c => !c.entfernt), kIds, auftraege, auIds, berichte, bIds, stoerungen, dateien:anlagen.flatMap(a => a.dateien||[])};
}
function loeschModal(art, id){
  const k = art==='kunde' ? by(S.kunden, id) : null, o = art==='objekt' ? by(S.objekte, id) : null; if(!k && !o) return;
  const objekte = k ? S.objekte.filter(x => x.kundeId===k.id) : [o], u = loeschUmfang(objekte.map(x => x.id));
  const anz = (n, e, m) => n ? `${n} ${n===1 ? e : m}` : '';
  const liste = [k && anz(objekte.length,'Objekt','Objekte'), anz(u.komps.length,'Komponente','Komponenten'), anz(u.dateien.length,'Dokument','Dokumente'), anz(u.auftraege.length,'Auftrag','Aufträge'), anz(u.berichte.length,'Bericht','Berichte'), anz(u.stoerungen.length,'Störung','Störungen')].filter(Boolean);
  const wichtig = [anz(u.auftraege.length,'Auftrag','Aufträge'), anz(u.berichte.length,'Bericht','Berichte')].filter(Boolean);
  UI.loesch = {art, id};
  openModal(`<h2>${k ? 'Kunde' : 'Objekt'} wirklich löschen?</h2>
    <p style="margin:0"><b>${h(k ? kName(k) : [o.nr, o.name].filter(Boolean).join(' '))}</b> wird endgültig gelöscht. Das lässt sich nicht rückgängig machen.</p>
    ${liste.length ? `<p style="margin:0">Dabei werden auch gelöscht: ${liste.join(', ')}.</p>` : ''}
    <form data-form="loeschen" style="display:grid;gap:12px">
      ${wichtig.length ? `<div class="imwarn"><div class="checks"><label><input type="checkbox" name="sicher" required><b>Ja, auch ${wichtig.join(' und ')} löschen</b></label></div></div>` : ''}
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit" style="background:var(--bad);border-color:var(--bad)">Endgültig löschen</button></div>
    </form>`);
}
function loeschAusfuehren(){
  const {art, id} = UI.loesch || {}, k = art==='kunde' ? by(S.kunden, id) : null, o = art==='objekt' ? by(S.objekte, id) : null; if(!k && !o) return;
  const objekte = k ? S.objekte.filter(x => x.kundeId===k.id) : [o], oIds = objekte.map(x => x.id), u = loeschUmfang(oIds), zurueck = o && o.kundeId;
  u.dateien.forEach(d => { IDB.del(d.id, 'files').catch(() => {}); });
  const stWeg = new Set(u.stoerungen.map(x => x.id));
  S.mails = S.mails.filter(m => !u.bIds.has(m.berichtId));
  S.berichte = S.berichte.filter(b => !u.bIds.has(b.id));
  S.stoerungen = S.stoerungen.filter(x => !stWeg.has(x.id));
  S.auftraege = S.auftraege.filter(a => !u.auIds.has(a.id));
  S.komponenten = S.komponenten.filter(c => !u.kIds.has(c.id));
  S.anlagen = S.anlagen.filter(a => !u.aIds.has(a.id));
  S.objekte = S.objekte.filter(x => !oIds.includes(x.id));
  if(k) S.kunden = S.kunden.filter(x => x.id!==k.id);
  if(UI.kw && u.aIds.has(UI.kw.aid)) UI.kw = null;
  if(UI.xi && u.aIds.has(UI.xi.anlage)) UI.xi = null;
  if(u.aIds.has(UI.impA)) UI.impA = null;
  if(oIds.includes(UI.mapSel)) UI.mapSel = null;
  UI.anlage = null; UI.auftrag = null; UI.loesch = null;
  save(); closeModal();
  if(k){ UI.kunde = null; UI.view = 'kunden'; } else { UI.kunde = zurueck; UI.view = 'kunde'; }
  render(); window.scrollTo(0,0); toast(k ? 'Kunde gelöscht' : 'Objekt gelöscht');
}
/* Der Bericht wird für den Druck in einzelne Tabellenzeilen zerlegt. Nur zwischen Zeilen brechen alle Browser sauber um,
   und nur dort wiederholen sie den Platz für Briefkopf und Fuß. Kurze Komponenten bleiben am Stück, lange werden zwischen den Prüfgruppen getrennt. */
function druckZeilen(doc, tb){
  const kopie = doc.cloneNode(true), hoehen = [...doc.querySelectorAll('.kblock')].map(x => x.getBoundingClientRect().height);
  const zeile = (nodes, luft = true) => { const tr = document.createElement('tr'), td = document.createElement('td'), box = document.createElement('div');
    box.className = 'doc dz' + (luft ? ' dzl' : ''); nodes.forEach(n => box.appendChild(n)); td.appendChild(box); tr.appendChild(td); tb.appendChild(tr); };
  let vor = [], nKb = 0;
  [...kopie.children].forEach(n => {
    if(n.matches('.doc-fuss')) return;
    if(n.matches('h3.doc-h')){ vor = [n]; return; }
    if(n.matches('.kblock')){ const hoch = hoehen[nKb++] > 220, teile = [...n.children], kopfAb = Math.max(0, teile.findIndex(x => x.matches('.khead,.ftrow'))) + 2;
      if(!hoch || teile.length <= kopfAb){ zeile([...vor, n]); vor = []; return; }
      // Kopf der Komponente mit der ersten Prüfgruppe zusammen, danach jede Prüfgruppe einzeln: so füllt der Browser jede Seite bis unten
      const stuecke = [teile.slice(0, kopfAb), ...teile.slice(kopfAb).map(x => [x])];
      stuecke.forEach((st, i) => { const sec = document.createElement('section'), ende = i===stuecke.length-1;
        sec.className = n.className + ' kteil' + (i===0 ? ' oben' : '') + (ende ? ' unten' : ''); st.forEach(x => sec.appendChild(x));
        zeile(i===0 ? [...vor, sec] : [sec], ende); });
      vor = []; return; }
    const reihen = n.matches('section') && !n.querySelector('.sumtbl') ? [...n.querySelectorAll('table > tbody > tr')] : [];
    if(reihen.length > 1){ const tbl = n.querySelector('table');
      tbl.classList.add('druck-st'); reihen.slice(1).forEach(r => r.remove());
      const leer = tbl.cloneNode(true); leer.querySelector('thead')?.remove(); leer.querySelector('tbody').innerHTML = '';
      zeile([...vor, n], false); vor = [];
      reihen.slice(1).forEach((r, i) => { const t = leer.cloneNode(true); t.querySelector('tbody').appendChild(r); zeile([t], i===reihen.length-2); });
      return; }
    zeile([...vor, n]); vor = [];
  });
}
/* Bericht als PDF: Druckfenster nur mit dem Bericht, Dateiname aus Auftrag und Objekt */
async function pdfSpeichern(A){
  const doc = document.querySelector('.doc'); if(!A || !doc) return;
  const {o} = ctx(A.anlageId), titel = document.title;
  document.getElementById('druck')?.remove();
  const d = document.createElement('div'); d.id = 'druck';
  if(!bCfg().fusszeile) d.className = 'ohnefuss';
  d.innerHTML = `<img class="druck-bg" src="briefbogen.jpg" alt=""><table class="druck-tb"><thead><tr><td><div class="druck-kopf"></div></td></tr></thead><tbody></tbody><tfoot><tr><td><div class="druck-fuss"></div></td></tr></tfoot></table>`;
  druckZeilen(doc, d.querySelector('tbody'));
  document.body.appendChild(d);
  try{ await d.querySelector('img').decode(); }catch(e){}
  const fb = UI.bFassung && by(S.berichte, UI.bFassung), ab = fb && fb.auftragId===A.id ? fb : (A.status==='erledigt' || A.korrektur) && aktBericht(A);
  document.title = ab && ab.datei ? ab.datei.replace(/\.pdf$/i,'') : `Wartungsbericht_${A.nr}_${(o.nr || o.name || 'Objekt').replace(/[^\w-]+/g,'_').replace(/^_|_$/g,'').slice(0,40)}`;
  document.body.classList.add('printing');
  const fertig = () => { document.body.classList.remove('printing'); document.title = titel; d.remove(); removeEventListener('afterprint', fertig); };
  addEventListener('afterprint', fertig);
  try{ window.print(); }catch(e){ fertig(); toast('Drucken ist hier nicht möglich. Bitte die Seite im Browser öffnen.'); }
}

/* Tabellen am Handy als Karten: jede Zelle bekommt die Spaltenüberschrift als Beschriftung */
function tabellenBeschriften(root){
  (root || app).querySelectorAll('table').forEach(t => {
    if(t.closest('.doc') || t.classList.contains('wgrid') || t.classList.contains('imraster')) return;
    const kopf = [...t.querySelectorAll('thead th')].map(x => x.textContent.replace(/\s+/g, ' ').trim()); // textContent: erzwingt keine Layout-Berechnung
    if(!kopf.length) return;
    t.classList.add('kt');
    t.querySelectorAll('tbody tr').forEach(tr => [...tr.children].forEach((td,i) => { if(td.hasAttribute('colspan') || !kopf[i]) return; td.dataset.l = kopf[i];
      // Mehrere Teile einer Zelle zusammenhalten, sonst setzt die Handy-Karte sie als eigene Spalten nebeneinander
      if([...td.childNodes].filter(n => n.nodeType===1 || n.textContent.trim()).length > 1){ const w = document.createElement('div'); w.className = 'kt-wert'; w.append(...td.childNodes); td.append(w); } }));
  });
}

const bFassungPruefen = () => { if(UI.bFassung){ const b = by(S.berichte, UI.bFassung); if(!b || UI.view!=='auftrag' || b.auftragId!==UI.auftrag) UI.bFassung = null; } };
const VIEWS = {woche:vWoche, luecken:vLuecken, faellig:vFaellig, start:vStart, karte:vKarte, kunden:vKunden, kunde:vKunde, anlage:vAnlage, auftraege:vAuftraege, auftrag:vAuftrag, berichte:vBerichte, stoerungen:vStoerungen, admin:vAdmin, info:vInfo};
/* Browser-Verlauf: Jeder Seitenwechsel im Portal wird eingetragen, damit Zurück und Vor im Browser und an der Maus innerhalb des Portals bleiben */
let navLetzt = null;
function navZustand(){
  const z = {mode:S.mode, view:UI.view};
  if(S.mode==='app'){ z.app = UI.app ? {screen:UI.app.screen, komp:UI.app.komp} : null; z.auftrag = UI.auftrag; return z; }
  if(UI.view==='kunde') z.kunde = UI.kunde;
  if(UI.view==='anlage') z.anlage = UI.anlage;
  if(UI.view==='auftrag') z.auftrag = UI.auftrag;
  if(UI.view==='admin') z.at = UI.at;
  return z;
}
function navMerken(){
  const z = navZustand(), key = JSON.stringify(z);
  if(key===navLetzt) return;
  try{
    if(navLetzt===null || UI.navErsetzen) history.replaceState({nav:z, y:0}, ''); // umgeleitete Seite ersetzt den Eintrag, sonst Zurück-Schleife
    else { history.replaceState({...(history.state||{}), y:window.scrollY}, ''); history.pushState({nav:z, y:0}, ''); }
  }catch(e){}
  navLetzt = key; UI.navErsetzen = false;
}
try{ history.scrollRestoration = 'manual'; }catch(e){}
window.addEventListener('popstate', e => {
  const z = e.state && e.state.nav; if(!z) return;
  // Zurück bei offenem Fenster mit Eingaben: Fenster bleibt, Seite bleibt
  if(UI.popZurueck){ UI.popZurueck = false; return; }
  const sicht = () => [S.mode, S.mode==='app' ? UI.app.screen : UI.view, UI.auftrag].join('|'), sichtVor = sicht(); UI.umgeleitet = false;
  if(!modal.hidden){ const text = modalHatText(); if(!text) closeModal(); UI.popZurueck = true; try{ history.forward(); }catch(err){} if(text) toast('Erst speichern oder „Abbrechen“ drücken'); return; }
  closeModal();
  if(z.mode!==S.mode){ S.mode = z.mode; save(); }
  UI.view = z.view; if('kunde' in z) UI.kunde = z.kunde; if('anlage' in z) UI.anlage = z.anlage; if('auftrag' in z) UI.auftrag = z.auftrag; if('at' in z) UI.at = z.at;
  if(z.app && UI.app) Object.assign(UI.app, z.app);
  // Inzwischen gelöschtes bleibt nicht als kaputte Seite stehen
  if(UI.view==='anlage' && !by(S.anlagen, UI.anlage)) UI.view = 'kunden';
  navLetzt = JSON.stringify(navZustand());
  render(); window.scrollTo(0, e.state.y || 0);
  // Umgeleitet auf dieselbe Seite wie vorher (z. B. alte Prüfseiten eines abgeschickten Auftrags): gleich weiter zurück
  const fertig = S.mode==='app' && UI.app.screen==='auftrag' && (by(S.auftraege, UI.auftrag)||{}).status==='erledigt';
  if((UI.umgeleitet || fertig) && sicht()===sichtVor){ UI.umgeleitet = false; history.back(); }
});
function render(){
  kIdx = null; stillSet = null; auftraegeAbgleichen(); bFassungPruefen();
  queueMicrotask(() => { const w = document.querySelector('.imgrid-wrap'); if(w){ w.scrollLeft = UI.imSL||0; w.scrollTop = UI.imST||0; } });
  const top = document.querySelector('.top');
  if(brauchtAnmeldung()){
    top.querySelector('.band').hidden = true; document.getElementById('modes').hidden = true; document.querySelector('.who').hidden = true;
    app.innerHTML = vLogin(); return;
  }
  top.querySelector('.band').hidden = false; document.getElementById('modes').hidden = false; document.querySelector('.who').hidden = false;
  renderChrome();
  app.innerHTML = S.mode==='app' ? vApp() : S.mode==='annette' ? vAnnette() : (VIEWS[UI.view] || vStart)();
  navMerken();
  uebergang();
  app.querySelectorAll('canvas[data-sig]').forEach(initSig);
  tabellenBeschriften();
  initMaps();
  calc();
}
document.addEventListener('change', e => {
  const t = e.target;
  if(t.dataset && t.dataset.kfname){ const k = t.dataset.kfname, name = t.value.trim(), cfg = S.feldCfg = S.feldCfg || {};
    if(!name){ toast('Der Name darf nicht leer sein'); render(); return; }
    const eigen = (cfg.eigene||[]).find(f => f.k===k);
    if(eigen) eigen.label = name; else { cfg.namen = cfg.namen || {}; if(name===kLabelStandard(k, +t.dataset.g)) delete cfg.namen[k]; else cfg.namen[k] = name; }
    save(); toast(`Feld heißt jetzt ${name}`); }
  if(t.dataset && t.dataset.kfopt){ const cfg = S.feldCfg = S.feldCfg || {}; cfg.optionen = cfg.optionen || {}; cfg.optionen[t.dataset.kfopt] = kfWerte(t.value); save(); render(); toast('Auswahl gespeichert'); }
  if(t.dataset && t.dataset.gruppenname){ const g = +t.dataset.gruppenname, name = t.value.trim();
    if(!name){ toast('Der Name darf nicht leer sein'); render(); return; }
    if(alleGruppen().some(x => x!==g && gnameRoh(x).toLowerCase()===name.toLowerCase())){ toast(`Die Gruppe „${name}“ gibt es schon`); render(); return; }
    S.gruppen = S.gruppen || {}; S.gruppen[g] = name; save(); toast(`Gruppe ${g} heißt jetzt ${name}`); }
  if(t.dataset && t.dataset.typint){ const ty = by(S.typen, t.dataset.typint); if(ty){ ty.intervall = +t.value; ty.code = {3:'V',6:'H',12:'J',24:'Z'}[ty.intervall] || ty.code; save(); render(); toast('Intervall geändert. Fälligkeiten sind neu berechnet.'); } }
  if(t.dataset && t.dataset.typcl){ const ty = by(S.typen, t.dataset.typcl); if(ty){ ty.checklisteId = t.value; save(); toast('Checkliste geändert. Gilt für neu gestartete Aufträge.'); } }
  if(t.dataset && t.dataset.typgruppe){ const ty = by(S.typen, t.dataset.typgruppe); if(ty){ ty.gruppe = +t.value; save(); toast('Gruppe des Typs geändert. Gilt für neue Komponenten.'); } }
});
const kopfFinden = grid => { const zaehl = r => (r||[]).filter(v => String(v??'').trim()).length; let kopf = 0; grid.slice(0,15).forEach((r,i) => { if(zaehl(r) > zaehl(grid[kopf])) kopf = i; }); return kopf; };
document.addEventListener('input', e => { if(e.target.id!=='impq') return; UI.impQ = e.target.value; document.getElementById('impliste').innerHTML = impTreffer(UI.impQ); });
const listeLesen = async file => { const r = await readTable(file, true), blaetter = Array.isArray(r) ? [{name:'', grid:r}] : r.blaetter; if(!blaetter.length) throw 0;
  return {name:file.name, blaetter, blatt:0, grid:blaetter[0].grid, kopf:kopfFinden(blaetter[0].grid)}; };
const blattWaehlen = (x, i) => { x.blatt = i; x.grid = x.blaetter[i].grid; x.kopf = kopfFinden(x.grid); };
const blattFeld = (x, attr) => x.blaetter.length > 1 ? `<label class="f">Welches Tabellenblatt?<select ${attr}="blatt">${x.blaetter.map((b,i) => `<option value="${i}" ${i===x.blatt ? 'selected' : ''}>${h(b.name)}</option>`).join('')}</select></label>` : '';
document.addEventListener('change', async e => {
  const t = e.target; if(!t.matches) return;
  try{
    if(t.matches('[data-xifile]') && t.files[0]){ const g4 = alleGruppen().includes(4) ? 4 : alleGruppen()[0]; UI.kw = null; UI.xi = {...await listeLesen(t.files[0]), map:{}, aus:{}, anlage:t.dataset.xifile, gruppe:g4, typ:''}; xiErkennen(UI.xi); UI.imSL = 0; render(); document.querySelector('.imtool')?.scrollIntoView({block:'start'}); return; }
    if(t.matches('[data-kwfile]') && t.files[0]){ UI.xi = null; UI.kw = {...await listeLesen(t.files[0]), aid:t.dataset.kwfile, map:{}, zeilen:[]}; kwErkennen(UI.kw); UI.imSL = 0; render(); document.querySelector('.imtool')?.scrollIntoView({block:'start'}); return; }
  }catch(ex){ t.value = ''; toast(ex && ex.message==='altes-excel' ? 'Das ist das alte Excel-Format .xls. Bitte in Excel als .xlsx speichern und erneut wählen.' : 'Die Datei konnte nicht gelesen werden'); return; }
  if(t.dataset.imc!=null){ const y = UI.kw || UI.xi; if(!y) return; const sp = +t.dataset.imc;
    Object.keys(y.map).forEach(f => { if(y.map[f]===sp) delete y.map[f]; }); if(t.value) y.map[t.value] = sp;
    if(y===UI.kw) kwZeilenBauen(y); render(); return; }
  if(t.dataset.xiz!=null && UI.xi){ UI.xi.aus[+t.dataset.xiz] = !t.checked; render(); return; }
  const x = UI.kw;
  if(x){
    if(t.dataset.kwz!=null){ x.zeilen[+t.dataset.kwz].an = t.checked; render(); return; }
    if(t.dataset.kwn!=null){ const z = x.zeilen[+t.dataset.kwn]; z.n = kwAnzahl(t.value); z.nHand = true; render(); return; }
    if(t.dataset.kwg!=null){ const z = x.zeilen[+t.dataset.kwg]; z.g = t.value; z.t = ''; render(); return; }
    if(t.dataset.kwt!=null){ x.zeilen[+t.dataset.kwt].t = t.value; return; }
    const k = t.dataset.kw;
    if(k==='blatt'){ blattWaehlen(x, +t.value); kwErkennen(x); render(); return; }
    if(k==='sammel'){ if(t.value!==''){ x.zeilen.filter(z => z.an).forEach(z => { z.g = t.value; z.t = ''; z.an = false; }); } render(); return; }
    if(k && k.startsWith('map:')){ const f = k.slice(4); if(t.value==='') delete x.map[f]; else x.map[f] = +t.value; kwZeilenBauen(x); render(); return; }
  }
  if(!t.dataset.xi || !UI.xi) return;
  const k = t.dataset.xi, y = UI.xi;
  if(k.startsWith('map:')){ const f = k.slice(4); if(t.value==='') delete y.map[f]; else y.map[f] = +t.value; }
  else if(k==='blatt'){ blattWaehlen(y, +t.value); y.aus = {}; xiErkennen(y); }
  else if(k==='gruppe') y.gruppe = +t.value;
  else y[k] = t.value;
  render();
});
document.addEventListener('scroll', e => { if(e.target.classList && e.target.classList.contains('imgrid-wrap')){ UI.imSL = e.target.scrollLeft; UI.imST = e.target.scrollTop; } }, true);
document.addEventListener('change', e => { if(e.target.matches && e.target.matches('[data-spgruppe]')){ UI.spG = e.target.value; UI.spN = 40; UI.spI = 0; render(); } });
document.addEventListener('toggle', e => { if(e.target.matches && e.target.matches('.spk-nb')) UI.spNb = e.target.open; }, true);
document.addEventListener('keydown', e => { if(e.key==='Enter' && e.target.matches && e.target.matches('.spkarte [data-spf]')){ e.preventDefault(); ACT.spok({id:e.target.closest('[data-spc]').dataset.spc}); } });
/* Weicher Übergang, wenn sich die Ansicht ändert (nicht bei jedem Tastendruck) */
let letzteAnsicht = null;
const APP_TIEFE = {liste:0, neu:1, auftrag:1, komp:2, abschluss:3, vorschau:4, gesendet:4};
function uebergang(){
  const key = S.mode==='annette' ? 'annette|'+UI.an.schritt : S.mode==='app' ? 'app|'+UI.app.screen+'|'+(UI.app.komp||'') : 'web|'+UI.view+'|'+(UI.anlage||'')+'|'+(UI.auftrag||'')+'|'+(UI.kunde||'');
  if(key===letzteAnsicht) return;
  const vorher = letzteAnsicht; letzteAnsicht = key;
  if(!vorher) return;
  let art = 'v-ein';
  if(S.mode==='app' && vorher.startsWith('app|')){
    const a = APP_TIEFE[vorher.split('|')[1]] ?? 0, b = APP_TIEFE[UI.app.screen] ?? 0;
    art = b > a ? 'v-rechts' : b < a ? 'v-links' : 'v-ein';
  }
  app.classList.remove('v-ein','v-rechts','v-links'); void app.offsetWidth; app.classList.add(art);
}
app.addEventListener('animationend', () => app.classList.remove('v-ein','v-rechts','v-links'));
app.innerHTML = '<div class="empty">Daten werden geladen …</div>';
/* App installieren und offline nutzen (nur auf der echten Seite, nicht in der Claude-Vorschau) */
let installHinweis = null;
addEventListener('beforeinstallprompt', e => { e.preventDefault(); installHinweis = e; document.getElementById('installBtn').hidden = false; });
addEventListener('appinstalled', () => { installHinweis = null; document.getElementById('installBtn').hidden = true; });
const offlineAnzeigen = () => { document.getElementById('offline').hidden = navigator.onLine; };
addEventListener('online', () => { offlineAnzeigen(); toast('Wieder online'); });
addEventListener('offline', () => { offlineAnzeigen(); toast('Offline: Du kannst weiterarbeiten, alles wird auf dem Gerät gespeichert.'); });
offlineAnzeigen();
if('serviceWorker' in navigator && /github\.io$|^localhost$/.test(location.hostname)){
  const hatteVersion = !!navigator.serviceWorker.controller; let hinweisDa = false;
  navigator.serviceWorker.register('sw.js', {updateViaCache: 'none'}).then(reg => {
    // Offene Tabs fragen regelmäßig nach einer neuen Version: beim Zurückkommen auf den Tab und alle 30 Minuten
    const pruefen = () => reg.update().catch(() => {});
    document.addEventListener('visibilitychange', () => { if(document.visibilityState==='visible') pruefen(); });
    setInterval(pruefen, 30 * 60 * 1000);
  }).catch(() => {});
  // Neue Version übernommen: Hinweis mit Knopf, nicht selbst neu laden (sonst geht eine angefangene Eingabe verloren)
  navigator.serviceWorker.addEventListener('controllerchange', () => {
    if(!hatteVersion || hinweisDa) return; hinweisDa = true;
    const d = document.createElement('div'); d.setAttribute('role', 'status');
    d.style.cssText = 'position:fixed;left:50%;bottom:16px;transform:translateX(-50%);z-index:9999;background:var(--brand,#12355b);color:#fff;padding:10px 12px 10px 16px;border-radius:10px;box-shadow:0 6px 24px rgba(0,0,0,.25);display:flex;gap:12px;align-items:center;max-width:calc(100% - 32px);font-size:14px';
    d.innerHTML = '<span>Neue Version des Portals ist da.</span><button class="btn" type="button" style="white-space:nowrap;background:#fff;color:var(--brand,#12355b);border-color:#fff">Neu laden</button>';
    d.querySelector('button').onclick = () => location.reload();
    document.body.appendChild(d);
  });
}
Promise.all([load(), datenPruefen()]).then(render).catch(e => {
  app.innerHTML = `<section class="panel" style="max-width:640px"><h2>Die Seite konnte nicht geladen werden</h2>
    <p style="margin:0">Fehler: <span class="mono">${h(e && e.message || e)}</span></p><p class="muted small" style="margin:0">Bitte diese Meldung an Marcel weitergeben.</p>
    <div><button class="btn pri" onclick="location.reload()">Seite neu laden</button></div></section>`;
});
