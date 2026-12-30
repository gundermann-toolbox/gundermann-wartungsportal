/* ---------- Wartungsbericht (Dokument) ---------- */
/* Berichtsvorlagen: eine Vorlage ist ein Satz Einstellungen. In der Administration auswählbar und einzeln anpassbar. */
const B_STANDARD = {titel:'Wartungsbericht', kompTitel:'Geprüfte Komponenten', kopf:'karten', komp:'karten', detail:'kompakt', ergebnis:true, kennzahlen:false, uebersicht:true, maengel:'unten', fotos:true, gruppenKopf:false, sigKunde:false, fusszeile:true, einleitung:'', schluss:''};
const B_VORLAGEN = [
  {id:'standard', name:'Standard', text:'Wie bisher: Kopfdaten, Ergebnissatz, Übersicht nach Typ, jede Komponente als Karte mit allen Prüfpunkten kompakt.', o:{}},
  {id:'foxtag', name:'Wie Foxtag, Seite 1 gefüllt', text:'Kopf als Tabelle (Kunde, Standort, Durchgeführt von), danach direkt die Prüfergebnisse als Tabelle Nr. / Typ / Details / Ergebnis mit allen Prüfpunkten. Keine leere erste Seite.', o:{kopf:'tabelle', komp:'tabelle', detail:'voll', ergebnis:false, uebersicht:false, kompTitel:'Prüfergebnisse'}},
  {id:'zusammenfassung', name:'Zusammenfassung vorne', text:'Seite 1 mit Kennzahlen, Übersicht und Mängelliste. Danach die Komponenten im Detail. Gut für Kunden, die nur das Ergebnis lesen.', o:{kennzahlen:true, maengel:'oben', gruppenKopf:true}},
  {id:'kurz', name:'Kurzbericht', text:'Eine Zeile je Komponente mit Ergebnis, Mängel stehen vorne. Ohne einzelne Prüfpunkte und ohne Fotos. Wenige Seiten auch bei großen Anlagen.', o:{detail:'liste', maengel:'oben', fotos:false, kompTitel:'Prüfergebnisse'}},
  {id:'befund', name:'Nur Befunde ausführlich', text:'Komponenten ohne Befund nur mit „Alle Prüfpunkte in Ordnung“. Ausführlich nur Mängel, Messwerte und Bemerkungen.', o:{detail:'befund', kennzahlen:true, maengel:'oben', gruppenKopf:true}},
  {id:'ausfuehrlich', name:'Ausführlich', text:'Jeder Prüfpunkt als eigene Zeile mit Ergebnis, zweispaltig, nach Prüfgruppen. Mit Übersicht und Fotos.', o:{detail:'voll', gruppenKopf:true}},
  {id:'modern', name:'Modern mit Farbleiste', text:'Kopfdaten in einer dunkelblauen Leiste, Kennzahlen als Kacheln, Komponenten als Karten nach Gruppen.', o:{kopf:'leiste', kennzahlen:true, uebersicht:false, gruppenKopf:true}},
  {id:'klassisch', name:'Klassische Tabelle', text:'Kopf als Tabelle, Komponenten als Tabelle mit kompakten Prüfpunkten, Übersicht nach Typ. Mängel am Ende.', o:{kopf:'tabelle', komp:'tabelle', kompTitel:'Prüfergebnisse'}},
];
const bVorlage = id => B_VORLAGEN.find(v => v.id===id) || B_VORLAGEN[0]; // „Mit Kundenunterschrift“ gibt es nicht mehr → Standard
function bCfg(){ const b = (S.settings && S.settings.bericht) || {}; return {...B_STANDARD, ...bVorlage(b.vorlage).o, ...(b.eigen||{})}; }
/* In der App darf nur ein laufender Auftrag geändert werden */
/* Techniker aus offenen Aufträgen nehmen. Begonnene Aufträge bleiben „läuft“ (Fortschritt bleibt), andere gehen ohne Techniker auf „In Planung“. */
function technikerAustragen(uid_){
  let n = 0;
  S.auftraege.forEach(A => { if(!isOpen(A) || !A.techIds.includes(uid_)) return; n++;
    A.techIds = A.techIds.filter(x => x!==uid_);
    if(!A.techIds.length && A.status==='geplant') A.status = 'planung'; });
  return n;
}
function appBearbeitbar(A){ if(A && A.status==='laeuft') return true; toast(A && A.status==='erledigt' ? 'Der Bericht ist schon beim Büro. Änderungen nur über „Korrigieren“.' : 'Dieser Auftrag liegt nicht mehr bei dir.'); UI.app.screen = 'auftrag'; render(); return false; }
function prOf(A, cid){ if(!A.pr[cid]) A.pr[cid] = {f:{}, fotos:[], done:false}; return A.pr[cid]; }
function kompErgebnis(A, c){
  const p = A.pr[c.id]; if(!p) return null;
  const ka = korrAlt(A); if(S.stoerungen.some(x => x.kompId===c.id && x.auftragNr===A.nr && !(ka.has(x.id) && !ka.get(x.id)))) return 'mangel';
  return clFor(A,c).some(x => p.f[x.id] && (p.f[x.id].v==='nio' || p.f[x.id].over)) ? 'mangel' : 'ok';
}
function vBericht(A){
  const {o,k} = ctx(A.anlageId);
  const ks = auftragKomps(A);
  const done = ks.filter(c => A.pr[c.id] && A.pr[c.id].done);
  const vorschau = A.status==='laeuft';
  const ka = korrAlt(A);
  const st_ = (A._st || S.stoerungen.filter(x => x.auftragNr===A.nr)).filter(x => !ka.has(x.id) || ka.get(x.id)).map(x => ka.get(x.id) ? {...x, text:x.text.replace('\n\n'+ka.get(x.id), '').replace(ka.get(x.id), '').trim()} : x);
  if(vorschau) done.forEach(c => { const punkte = stoerPunkte(A, c); if(!punkte.length) return;
    const da = st_.find(x => x.kompId===c.id);
    if(da) st_[st_.indexOf(da)] = {...da, text:[da.text, 'Bei der Prüfung nicht in Ordnung:\n'+punkte.join('\n')].filter(Boolean).join('\n\n')};
    else st_.push({nr:'neu', kompId:c.id, titel:stoerTitel(punkte), text:'Bei der Prüfung nicht in Ordnung:\n'+punkte.join('\n'), schwere:'Mangel'}); });
  const sum = {};
  done.forEach(c => { const key = typLabel(typOf(c)); sum[key] = sum[key] || {ok:0, m:0}; sum[key][kompErgebnis(A,c)==='mangel' || st_.some(x => x.kompId===c.id) ? 'm' : 'ok']++; });
  const res = (x,d,c) => {
    if(!d || d.v==null || d.v==='') return '<span class="rm leer">–</span>';
    if(x.typ==='checkbox') return d.v ? '<span class="rm io">✓ erledigt</span>' : '<span class="rm leer">–</span>';
    if(x.typ==='wert'){ const vg = c && wertVergleich(A, c, x, d.v);
      return `<span class="rm wert ${d.over ? 'nio' : ''}">${h(d.v)} ${h(x.einheit)}</span>` + (vg ? `<span class="vorher">vorher ${h(vg.l.v)}${vg.abw ? `, ${vg.abw > 0 ? '+' : ''}${vg.abw} %` : ''}</span>` : ''); }
    return {io:'<span class="rm io">i.O.</span>', nio:'<span class="rm nio">n.i.O.</span>', nv:'<span class="rm nv">n.v.</span>', ja:'<span class="rm ja">Ja</span>', nein:'<span class="rm ja">Nein</span>'}[d.v] || `<span class="rm ja">${h(d.v)}</span>`;
  };
  // Prüfpunkte nach Überschriften gruppiert, zweispaltig: Text und Ergebnis direkt nebeneinander
  const punkteHtml = (felder, f, c) => {
    const gruppen = [{titel:'', items:[]}];
    felder.forEach(x => { if(x.typ==='ueberschrift') gruppen.push({titel:x.label, items:[]}); else gruppen[gruppen.length-1].items.push(x); });
    return gruppen.filter(g => g.items.some(x => x.typ!=='text' || (f[x.id] && f[x.id].v))).map(g => `<div class="pgrp">${g.titel ? `<div class="pgt">${h(g.titel)}</div>` : ''}<div class="pitems">
      ${g.items.map(x => { const d = f[x.id];
        if(x.typ==='text') return d && d.v ? `<div class="pi txt ${String(d.v).length > 40 ? 'lang' : ''}"><span class="pl">${h(x.label)}</span><span class="pt">${h(d.v)}</span></div>` : '';
        return `<div class="pi ${d && (d.v==='nio' || d.over) ? 'bad' : ''}"><span class="pl">${h(x.label)}</span><span class="pr">${res(x,d,c)}</span>${d && d.v==='nio' && d.m ? `<span class="pm">${h(d.m)}</span>` : ''}</div>`; }).join('')}
    </div></div>`).join('');
  };
  const B = bCfg(), titel = B.titel || 'Wartungsbericht';
  const pTag = A.abgeschlossen || (A.status==='laeuft' ? iso(TODAY) : A.datum);
  const istMangel = c => kompErgebnis(A,c)==='mangel' || st_.some(x => x.kompId===c.id);
  const nM = done.filter(istMangel).length, nOk = done.length - nM, nOffen = ks.length - done.length;
  const wichtig = (x, d) => d && (d.v==='nio' || d.over || (['wert','text'].includes(x.typ) && String(d.v||'').trim()));
  const fotos = (c, p) => B.fotos && p.fotos && p.fotos.length ? `<div class="fotos">${p.fotos.map(f => `<img src="${f}" alt="Foto ${kNr(c)}">`).join('')}</div>` : '';
  const kDetails = c => [kText(c), c.sn ? 'S/N '+c.sn : '', c.baujahr ? 'Baujahr '+c.baujahr : ''].filter(Boolean).join(' · ');
  // Unauffällige Punkte als Fließliste, Mängel/Messwerte/Bemerkungen als eigene Zeilen
  const kompaktHtml = (felder, f, c) => {
    const gruppen = [{titel:'', items:[]}];
    felder.forEach(x => { if(x.typ==='ueberschrift') gruppen.push({titel:x.label, items:[]}); else gruppen[gruppen.length-1].items.push(x); });
    return gruppen.map(g => {
      const normal = g.items.filter(x => x.typ!=='text' && !wichtig(x, f[x.id]));
      const extra = g.items.filter(x => wichtig(x, f[x.id]));
      if(!normal.length && !extra.length) return '';
      const pk = x => { const d = f[x.id] || {}, v = d.v;
        const m = v==='io' ? ['io','✓'] : x.typ==='checkbox' && v ? ['io','✓'] : v==='ja' ? ['ja','Ja'] : v==='nein' ? ['ja','Nein'] : v==='nv' ? ['nv','n.v.'] : ['leer','–'];
        return `<span class="pk"><b class="${m[0]}">${m[1]}</b> ${h(x.label)}</span>`; };
      const gt = g.titel ? `<span class="pgt-in">${h(g.titel)}</span>` : '';
      return `<div class="pgrp kz">${normal.length ? `<div class="pinline">${gt}${normal.map(pk).join('')}</div>` : (g.titel ? `<div class="pgt">${h(g.titel)}</div>` : '')}
        ${extra.length ? punkteHtml(extra, f, c).replace(/^<div class="pgrp">|<\/div>$/g, '') : ''}</div>`;
    }).join('');
  };
  // Prüfpunkte je nach Detailstufe
  const punkte = c => { const p = A.pr[c.id], cl = clFor(A,c);
    if(B.detail==='voll') return punkteHtml(cl, p.f, c);
    if(B.detail==='befund'){ const ex = cl.filter(x => x.typ==='ueberschrift' || wichtig(x, p.f[x.id]));
      return ex.some(x => x.typ!=='ueberschrift') ? punkteHtml(ex, p.f, c) : `<div class="pgrp"><div class="alle-io">Alle Prüfpunkte in Ordnung</div></div>`; }
    return kompaktHtml(cl, p.f, c); };
  const ergebnis = c => `<span class="kres ${istMangel(c) ? 'nio' : 'io'}">${istMangel(c) ? 'Mangel' : 'i.O.'}</span>`;
  // Komponenten als Karten oder als Tabelle wie bei Foxtag
  const komponenten = () => {
    if(!done.length) return '';
    if(B.detail==='liste') return `<section class="bliste"><h3>${h(B.kompTitel)}</h3><div class="tbl-wrap"><table><thead><tr><th style="width:11%">Nr.</th><th style="width:27%">Komponente</th><th>Details</th><th class="r" style="width:13%">Ergebnis</th></tr></thead><tbody>
      ${done.map(c => `<tr class="${c.sub ? 'ksubk' : ''}"><td class="mono">${kNr(c)}</td><td>${h(typLabel(typOf(c)))}</td><td>${h(kDetails(c))}${istMangel(c) ? `<div class="nio small">${h(st_.filter(x => x.kompId===c.id).map(x => x.titel).join(', ') || stoerPunkte(A,c).join(', '))}</div>` : ''}</td><td class="r">${ergebnis(c)}</td></tr>`).join('')}</tbody></table></div></section>`;
    let lastG = null;
    const bloecke = done.map((c, i) => {
      const grp = c.gruppe!==lastG ? `<div class="ftgrp">${c.gruppe} ${h(gname(c.gruppe))}</div>` : ''; lastG = c.gruppe;
      if(B.komp==='tabelle') return `<section class="kblock ftab">${i===0 ? `<div class="fthead"><span>Nr.</span><span>Typ</span><span>Details</span><span>Ergebnis</span></div>` : ''}${grp}
        <div class="ftrow ${c.sub ? 'ksubk' : ''}"><span class="mono">${kNr(c)}</span><span><b>${h(typLabel(typOf(c)))}</b></span><span>${h(kDetails(c))}</span><span>${ergebnis(c)}</span></div>
        ${punkte(c)}${fotos(c, A.pr[c.id])}</section>`;
      return `<section class="kblock">${B.gruppenKopf ? grp : ''}<div class="khead ${c.sub ? 'ksubk' : ''}"><span class="knr">${kNr(c)}</span><div class="kname"><b>${h(typLabel(typOf(c)))}</b><small>${h(kDetails(c))}</small></div>${ergebnis(c)}</div>${punkte(c)}${fotos(c, A.pr[c.id])}</section>`;
    });
    return `<h3 class="doc-h">${h(B.kompTitel)}</h3>` + bloecke.join('');
  };
  const maengel = () => st_.length ? `<section><h3>${B.maengel==='oben' ? 'Festgestellte Mängel' : 'Störungen'}</h3><div class="tbl-wrap"><table class="sttab"><thead><tr><th>Nr.</th><th>Komponente</th><th>Beschreibung</th><th>Einstufung</th></tr></thead>
      <tbody>${st_.map(x => { const c = by(S.komponenten,x.kompId); return `<tr><td class="mono">${x.nr==='neu' ? 'neu' : '#'+x.nr}</td><td>${c ? kNr(c)+' '+h(tname(typOf(c))) : ''}</td><td><b>${h(x.titel)}</b>${x.text ? `<br><span style="white-space:pre-wrap">${h(x.text)}</span>` : ''}${(x.fotos||[]).length ? `<div class="stbilder">${x.fotos.map(f => `<img src="${f}" alt="Foto zur Störung">`).join('')}</div>` : ''}</td><td>${h(x.schwere)}</td></tr>`; }).join('')}</tbody></table></div></section>` : '';
  const kundeTxt = `${h(k.name)}<br>${h(k.adresse||'')}${k.adresse && k.ort ? '<br>' : ''}${h(k.ort||'')}`;
  const objTxt = `${h(o.name)}<br>${h(o.adresse||'')}${o.adresse && o.ort ? '<br>' : ''}${h(o.ort||'')}`;
  const techTxt = `Gundermann GmbH<br>${h(techNames(A.techIds))}`;
  const meta = B.kopf==='tabelle'
    ? `<div class="bkopf-tab"><div class="bk-zeile">Bericht vom ${fmt(pTag)} | Auftragsnummer: ${h(A.nr)}${o.nr ? ` | Objektnummer: ${h(o.nr)}` : ''}</div>
        <table><thead><tr><th>Kunde</th><th>Standort der Anlage</th><th>Durchgeführt von</th></tr></thead><tbody><tr><td>${kundeTxt}</td><td>${objTxt}</td><td>${techTxt}</td></tr></tbody></table></div>`
    : B.kopf==='leiste'
    ? `<div class="bkopf-leiste"><div><span>Kunde</span>${kundeTxt}</div><div><span>Objekt ${h(o.nr)}</span>${objTxt}</div><div><span>Auftrag</span>${h(A.nr)}<br>${fmt(pTag)}<br>${h(techNames(A.techIds))}</div></div>`
    : `<dl class="doc-meta">
      <div><dt>Kunde</dt><dd>${h(k.nr)}<br>${h(k.name)}<br>${h([k.adresse,k.ort].filter(Boolean).join(', '))}</dd></div>
      <div><dt>Objekt</dt><dd>${h(o.nr)}<br>${h(o.name)}<br>${h(o.adresse)}, ${h(o.ort)}</dd></div>
      <div><dt>Techniker</dt><dd>${h(techNames(A.techIds))}${A.vorOrt ? `<br><span style="color:var(--paper-muted);font-size:12px">Auftrag vor Ort angelegt von ${h(A.angelegtVon)}</span>` : ''}</dd></div>
      <div><dt>Geprüfte Komponenten</dt><dd>${done.length}</dd></div>
    </dl>`;
  const logo = (document.querySelector('.brand .logo') || {}).src;
  return `
  <article class="doc b-${B.kopf} b-${B.komp}">
    ${vorschau ? `<div class="vorschau-hinweis summary" style="color:var(--warn)">Vorschau: ${A.korrektur ? `Korrigierte Fassung ${A.korrektur}, noch nicht abgeschickt.` : 'Der Bericht ist noch nicht abgeschickt.'}</div>` : ''}
    ${!vorschau && A.korrektur ? (() => { const b = aktBericht(A); return `<div class="summary">Korrigierte Fassung ${A.korrektur}${b && b.ersetztVom ? `, ersetzt den Bericht vom ${fmt(b.ersetztVom)}` : ''}.</div>`; })() : ''}
    <div class="doc-head">
      <div>${logo ? `<img class="doc-logo" src="${logo}" alt="Gundermann Lüftung Klima Regelung">` : `<div class="doc-firm">GUNDERMANN</div><div class="doc-sub">LÜFTUNG<i>/</i>KLIMA<i>/</i>REGELUNG</div>`}<div style="color:var(--paper-muted);margin-top:6px">Gundermann GmbH · 76846 Hauenstein</div></div>
      <div class="r"><div class="doc-type">${h(titel)}</div>${B.kopf==='tabelle' ? '' : `<div class="mono" style="margin-top:6px">Auftrag ${A.nr}</div><div>${fmt(pTag)}</div>`}</div>
    </div>
    ${meta}
    ${B.einleitung ? `<div class="b-text">${h(B.einleitung)}</div>` : ''}
    ${B.kennzahlen ? `<div class="bkz"><div><b>${done.length}</b>Komponenten geprüft</div><div class="io"><b>${nOk}</b>ohne Mängel</div><div class="${nM ? 'nio' : ''}"><b>${nM}</b>mit Mängeln</div><div class="${st_.length ? 'nio' : 'io'}"><b>${st_.length ? '!' : '✓'}</b>${st_.length ? `${st_.length} ${st_.length===1 ? 'Störung' : 'Störungen'} festgestellt` : 'Anlage in Ordnung'}</div></div>`
      : B.ergebnis ? `<div class="summary ${st_.length?'nio':'io'}">${st_.length ? `${st_.length} ${st_.length===1?'Störung':'Störungen'} festgestellt, siehe ${B.maengel==='oben' ? 'unten' : 'Störungsliste'}.` : 'Alle geprüften Komponenten ohne Mängel.'}</div>` : ''}
    ${nOffen && !vorschau ? `<div class="summary nio">${nOffen} von ${ks.length} Komponenten wurden nicht geprüft, siehe „Nicht geprüft“.</div>` : ''}
    ${B.uebersicht && done.length ? `<section><h3>Übersicht</h3><div class="tbl-wrap"><table class="sumtbl"><thead><tr><th>Typ</th><th class="r">i.O.</th><th class="r">Mangel</th><th class="r">Gesamt</th></tr></thead><tbody>
      ${Object.entries(sum).map(([t,v]) => `<tr><td>${h(t)}</td><td class="r io">${v.ok}</td><td class="r nio">${v.m}</td><td class="r">${v.ok+v.m}</td></tr>`).join('')}
    </tbody></table></div></section>` : ''}
    ${B.maengel==='oben' ? maengel() : ''}
    ${komponenten()}
    ${B.maengel==='unten' ? maengel() : ''}
    ${(() => { const offen = ks.filter(c => !done.includes(c)); return offen.length ? `<section><h3>Nicht geprüft <span>${offen.length} von ${ks.length} Komponenten</span></h3><div class="tbl-wrap"><table><thead><tr><th>Nr.</th><th>Komponente</th><th>Details</th></tr></thead><tbody>${offen.map(c => `<tr><td class="mono">${kNr(c)}</td><td>${h(typLabel(typOf(c)))}</td><td>${h(kDetails(c))}</td></tr>`).join('')}</tbody></table></div></section>` : ''; })()}
    ${['cl-vor','cl-nach'].map(id => { const cl = by(S.checklisten, id), p = A.pr['_'+id]; if(!cl || !p) return '';
      const zeilen = zusatzFelder(A, id).filter(x => x.typ!=='ueberschrift' && p.f[x.id] && p.f[x.id].v!=null && p.f[x.id].v!=='' && p.f[x.id].v!==false);
      return zeilen.length ? `<section class="kblock"><div class="khead"><div class="kname"><b>${h(cl.name)}</b></div></div>${punkteHtml(zeilen, p.f, null)}</section>` : ''; }).join('')}
    ${A.bem ? `<section><h3>Bemerkung</h3><div>${h(A.bem)}</div></section>` : ''}
    ${B.schluss ? `<div class="b-text">${h(B.schluss)}</div>` : ''}
    <div class="sigs">
      <div>${A.sigTech ? `<img src="${A.sigTech}" alt="Unterschrift Techniker" style="height:70px">` : '<div class="sigspace"></div>'}<div class="sigbox"><b style="color:var(--paper-ink)">${h(A.sigName || techNames(A.techIds))}</b>, Gundermann GmbH · ${fmt(pTag)}</div></div>
    </div>
    ${B.fusszeile ? `<div class="doc-fuss" role="img" aria-label="Fußzeile: Gundermann GmbH, Adresse, Bankverbindung, Geschäftsführer"></div>` : ''}
  </article>`;
}

