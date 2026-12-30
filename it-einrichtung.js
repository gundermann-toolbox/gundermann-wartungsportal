/* ---------- IT & Einrichtung ---------- */
/* Vorübergehend: Notizen für Ideen unterwegs. Liegen nur auf diesem Gerät (eigener Speicher, übersteht auch „Beispieldaten zurücksetzen“). */
const IDEEN_KEY = 'gm-wartung-ideen';
const ideenLesen = () => { try{ return JSON.parse(localStorage.getItem(IDEEN_KEY) || '[]'); }catch(e){ return UI.ideen || []; } };
const ideenSchreiben = l => { UI.ideen = l; try{ localStorage.setItem(IDEEN_KEY, JSON.stringify(l)); }catch(e){} };
function vIdeen(){
  const l = ideenLesen().slice().reverse();
  return `<section class="panel"><div class="panel-h"><h2>Notizen für später</h2><span class="muted small">nur auf diesem Gerät gespeichert</span></div>
    <form data-form="idee" style="display:grid;gap:8px">
      <textarea name="text" placeholder="Was ist dir aufgefallen? z. B. „In der App fehlt …“" style="min-height:90px" required></textarea>
      <div class="row"><button class="btn pri" type="submit">${ico('plus')} Notiz speichern</button>
      ${l.length ? `<button type="button" class="btn" data-act="ideencopy">Alle kopieren (für Claude)</button>` : ''}</div>
    </form>
    ${l.length ? `<div class="tbl-wrap"><table><thead><tr><th>Datum</th><th>Notiz</th><th></th></tr></thead><tbody>${l.map(x => `<tr>
      <td class="mono" style="white-space:nowrap">${fmt(x.am)} ${h(x.zeit||'')}</td><td style="white-space:pre-wrap">${h(x.text)}</td>
      <td style="text-align:right"><button class="btn sm ghost danger" data-act="ideedel" data-id="${x.id}">Löschen</button></td></tr>`).join('')}</tbody></table></div>`
      : `<div class="empty">Noch keine Notizen.</div>`}
    <p class="muted small" style="margin:0">Die Notizen bleiben auf dem Gerät, auf dem du sie schreibst. Zu Hause mit „Alle kopieren“ kopieren und bei Claude einfügen.</p></section>`;
}
/* Excel-Import: Spalten frei den Feldern zuordnen, z. B. Brandschutzklappen-Listen */
const XI_FELDER = [...KFELDER, ['sn','S/N'], ['baujahr','Baujahr']];
const XI_VIER = [['hersteller','Hersteller'],['modell','Typ'],['bskNr','Nummer'],['einbauort','Einbauort']], XI_MEHR = [['bauart','Bauart'],['hinweis','Bemerkung (Hinweis für den Techniker)'],['bezeichnung','Wofür zuständig'],['luftart','Zu- / Abluft'],['zulassung','Zulassungsnummer'],['sn','Seriennummer'],['baujahr','Baujahr']];
const XI_ERKENNEN = {hersteller:/hersteller|fabrikat/i, modell:/\btyp\b|modell|bauart/i, bskNr:/bsk|klappe/i, hinweis:/bemerkung/i, einbauort:/einbauort|standort|raum|lage|\bort\b/i, bezeichnung:/zust(ä|ae|a)ndig|bereich|bezeichnung/i, luftmenge:/luftmenge|volumenstrom|m³|m3/i, luftart:/zu.*ab|luftart|medium/i, zulassung:/zulass/i, sn:/s\/n|serien/i, baujahr:/baujahr/i};
const xiSpalte = i => { let t = ''; i++; while(i > 0){ const r = (i-1)%26; t = String.fromCharCode(65+r)+t; i = (i-1-r)/26; } return t; };
function xiKopf(x){ return (x.grid[x.kopf]||[]).map(v => String(v??'').trim()); }
function xiErkennen(x){ const kopf = xiKopf(x); x.map = {}; XI_FELDER.forEach(([k]) => { const re = XI_ERKENNEN[k]; if(!re) return; const i = kopf.findIndex((v,j) => v && re.test(v) && !Object.values(x.map).includes(j)); if(i>=0) x.map[k] = i; }); }
const xiNorm = v => String(v||'').toLowerCase().replace(/[\s._\-\/]/g,'');
function xiPlan(x){
  const plan = {neu:[], upd:[], leer:0, klappen:0, ohne:0}, felder = Object.keys(x.map); if(!x.anlage || !felder.length) return plan;
  const vorhanden = kompsOf(x.anlage).filter(c => c.gruppe===x.gruppe && !c.sub), frei = new Set(vorhanden);
  plan.klappen = vorhanden.length;
  const zeilen = [];
  let stock = '';
  x.grid.forEach((r,ri) => { if(ri<=x.kopf || (x.aus||{})[ri]) return; const zellen = r.map(v => String(v??'').trim()).filter(Boolean);
    if(!zellen.length || zellen.join(' ')==='.') return;
    if(zellen.some(v => /unterschrift/i.test(v))){ plan.leer++; return; }
    if(zellen.length===1){ stock = zellen[0]; return; } // Zwischenzeile wie „EG“ oder „1. OG“
    const w = {}; felder.forEach(k => { const v = String(r[x.map[k]]??'').trim(); if(v) w[k] = v; });
    if(!Object.keys(w).length){ plan.leer++; return; }
    if(w.modell) w.modell = spModell(w.modell);
    if(stock && w.einbauort) w.einbauort = stock+', '+w.einbauort;
    zeilen.push({w}); });
  // Erst gleiche Nummern zuordnen, den Rest der Reihe nach
  zeilen.forEach(z => { const key = xiNorm(z.w.bskNr); if(!key) return; const c = [...frei].find(c => [c.bskNr, c.sn, c.zulassung].some(v => xiNorm(v)===key)); if(c){ z.c = c; frei.delete(c); } });
  const rest = [...frei];
  zeilen.forEach(z => { if(!z.c && !xiNorm(z.w.bskNr) && rest.length){ z.c = rest.shift(); frei.delete(z.c); } if(z.c) plan.upd.push(z); else plan.neu.push(z); });
  plan.ohne = frei.size;
  return plan;
}
/* KWP-Liste aus dem Wartungswesen: jede Zeile bekommt von Hand eine Gruppe, die Anzahl wird zu einzelnen Komponenten */
const KW_FELDER = [['bezeichnung','Bezeichnung (wofür zuständig)'],['hersteller','Hersteller'],['modell','Typ'],['anzahl','Anzahl'],['zuluft','Zuluft (Menge)'],['abluft','Abluft (Menge)'],['einbauort','Einbauort'],['sn','Seriennummer'],['baujahr','Baujahr']];
/* Nur diese Spalten werden beim Einlesen vorausgewählt, alles andere bleibt auf „Nicht übernehmen“ */
const KW_VORAUSWAHL = ['bezeichnung','hersteller','modell','anzahl','zuluft','abluft'];
const KW_ERKENNEN = {bezeichnung:/^anlage|bezeichnung|artikel|ger(ä|ae)t|komponente|beschreibung/i, anzahl:/^anzahl$|^menge$|stk|stück/i, hersteller:/fabrikat|hersteller/i, modell:/\btyp\b|modell|bauart/i, zuluft:/^zuluft/i, abluft:/^abluft/i, info:/^info|filter/i, keilriemen:/keilriemen/i, leistung:/leistung/i, einbauort:/einbauort|standort|raum/i, sn:/s\/n|serien/i, baujahr:/baujahr/i};
const kwAnzahl = v => { const n = parseInt(String(v||'').replace(/[^\d]/g,''), 10); return n >= 1 ? Math.min(n, 500) : 1; };
const kwFeldListe = () => [...KW_FELDER, ['bauart','Bauart'], ...kfEigene().map(f => [f.k, f.label])];
const xiFeldListe = () => [...XI_VIER, ...XI_MEHR, ...kfEigene().map(f => [f.k, f.label])];
function kwZeilenBauen(x){
  const alt = Object.fromEntries((x.zeilen||[]).map(z => [z.r, z])); x.zeilen = [];
  x.grid.forEach((r,ri) => { if(ri<=x.kopf) return; const w = {}, a = alt[ri]; kwFeldListe().forEach(([k]) => { if(x.map[k]!=null){ const v = String(r[x.map[k]]??'').trim(); if(v) w[k] = v; } });
    if(Object.keys(w).some(k => k!=='anzahl')) x.zeilen.push({r:ri, w, f:kwFelder(w), n:a && a.nHand ? a.n : kwAnzahl(w.anzahl), nHand:!!(a && a.nHand), g:a ? a.g : '', t:a ? a.t : '', an:a ? a.an : false}); });
}
/* Aus Zuluft-/Abluft-Mengen, Filter und Keilriemen die Felder der Komponente machen */
function kwFelder(w){ const {anzahl, zuluft, abluft, info, keilriemen, ...r} = w, zahl = v => /\d/.test(v||'') ? String(v).trim() : '';
  const z = zahl(zuluft), a = zahl(abluft);
  if(z && a){ r.luftart = 'Zu- und Abluft'; r.luftmenge = z===a ? z+' m³/h' : `Zuluft ${z} / Abluft ${a} m³/h`; }
  else if(z){ r.luftart = 'Zuluft'; r.luftmenge = z+' m³/h'; }
  else if(a){ r.luftart = 'Abluft'; r.luftmenge = a+' m³/h'; }
  const hinw = [info && !/^ohne$/i.test(info.trim()) && 'Filter: '+info.trim().replace(/\s+/g,' '), keilriemen && !/^ohne$/i.test(keilriemen.trim()) && 'Keilriemen: '+keilriemen.trim().replace(/\s+/g,' ')].filter(Boolean);
  if(hinw.length) r.hinweis = hinw.join(' · ');
  if(r.modell) r.modell = spModell(r.modell);
  return r; }
function kwErkennen(x){ const kopf = xiKopf(x); x.map = {}; x.zeilen = []; KW_VORAUSWAHL.forEach(k => { const i = kopf.findIndex((v,j) => v && KW_ERKENNEN[k].test(v) && !Object.values(x.map).includes(j)); if(i>=0) x.map[k] = i; }); kwZeilenBauen(x); }
const kwTypen = g => { const l = S.typen.filter(t => t.gruppe===g); return l.length ? l : S.typen; };
/* Listen-Import zum Anklicken: Die Excel-Tabelle wird angezeigt. Oben je Spalte wählen, was drin steht, links je Zeile, was damit passiert. */
const imKnoepfe = (aid, cls) => `<label class="${cls} upl">Wartungswesen importieren<input type="file" accept=".xlsx,.xlsm,.xls,.csv" data-kwfile="${aid}"></label><label class="${cls} upl">Brandschutzklappenliste importieren<input type="file" accept=".xlsx,.xlsm,.xls,.csv" data-xifile="${aid}"></label>`;
function imRaster(x, felder, linksKopf, links){
  const breite = Math.min(40, Math.max(0, ...x.grid.map(r => r.length)));
  const zellen = [...Array(breite).keys()], belegt = k => x.map[k];
  const kopf = zellen.map(i => { const k = felder.find(([f]) => belegt(f)===i); return `<th class="${k ? 'imgewaehlt' : ''}"><div class="imsp">Spalte ${xiSpalte(i)}</div><select data-imc="${i}" aria-label="Was steht in Spalte ${xiSpalte(i)}?"><option value="">Nicht übernehmen</option>${felder.map(([f,l]) => `<option value="${f}" ${belegt(f)===i ? 'selected' : ''}>${h(l.split(' (')[0])}</option>`).join('')}</select></th>`; }).join('');
  const zeilen = x.grid.map((r,ri) => { if(!r.some(v => String(v??'').trim())) return '';
    const art = ri<x.kopf ? 'imvor' : ri===x.kopf ? 'imtitel' : '';
    return `<tr class="${art}"><td class="imz"><button type="button" class="imnr" data-act="imkopf" data-z="${ri}" title="Zeile ${ri+1} als Überschrift festlegen" aria-label="Zeile ${ri+1} als Überschrift festlegen">${ri+1}</button></td>
      ${links(r, ri)}${zellen.map(i => { const v = String(r[i]??'').trim(), k = felder.find(([f]) => belegt(f)===i); return `<td class="${k ? 'imgewaehlt' : ''}" title="${h(v)}">${h(v)}</td>`; }).join('')}</tr>`; }).join('');
  return `<div class="imgrid-wrap"><table class="imraster"><thead><tr><th class="imz">Zeile</th>${linksKopf}${kopf}</tr></thead><tbody>${zeilen}</tbody></table></div>`;
}
function kwHtml(aid){
  const x = UI.kw, felder = kwFeldListe();
  const offen = x.zeilen.filter(z => z.g==='').length, summe = x.zeilen.filter(z => z.g && z.g!=='x').reduce((s,z) => s+z.n, 0), markiert = x.zeilen.filter(z => z.an).length, hat = kompsOf(aid).length;
  const links = (r, ri) => ri===x.kopf ? `<td class="imwahl muted small">Überschriften</td>` : `<td class="imwahl"></td>`;
  const titel = z => z.w.bezeichnung || z.w.modell || z.w.hersteller || z.w.einbauort || Object.values(z.f)[0] || '–';
  const mehr = z => { const t = titel(z); return [z.f.hersteller, z.f.modell, z.f.bauart, z.f.luftart, z.f.luftmenge, z.f.leistung, z.f.einbauort, z.f.sn && 'S/N '+z.f.sn, z.f.baujahr && 'Baujahr '+z.f.baujahr, z.f.hinweis, ...kfEigene().map(f => z.f[f.k])].filter(v => v && v!==t).join(' · '); };
  return `<div class="row" style="justify-content:space-between"><b>${h(x.name)}</b><span class="row">${blattFeld(x, 'data-kw')}<label class="btn sm ghost upl">Andere Datei wählen<input type="file" accept=".xlsx,.xlsm,.xls,.csv" data-kwfile="${aid}"></label><button class="btn sm ghost" data-act="imweg">Import schließen</button></span></div>
    <h3 class="imstufe"><span>1</span> Spalten prüfen</h3>
    <p class="muted" style="margin:0">Oben bei jeder Spalte wählen, was darin steht. Ist die Überschrift falsch erkannt, die richtige Zeilennummer anklicken.</p>
    ${imRaster(x, felder, `<th class="imwahl"></th>`, links)}
    <h3 class="imstufe"><span>2</span> Gruppe je Zeile wählen</h3>
    ${x.zeilen.length ? `<div class="row" style="align-items:end"><button class="btn sm" data-act="kwalle">${x.zeilen.every(z => z.an) ? 'Keine markieren' : 'Alle markieren'}</button><label class="f">Gruppe für ${markiert} markierte ${markiert===1 ? 'Zeile' : 'Zeilen'}<select data-kw="sammel"><option value="">Bitte wählen</option><option value="x">Nicht übernehmen</option>${gruppenOptionen()}</select></label></div>
    <div class="tbl-wrap"><table class="kwtbl"><thead><tr><th style="width:34px"></th><th>Aus der Liste</th><th style="width:76px">Anzahl</th><th style="width:230px">Gruppe</th><th style="width:230px">Komponenten-Typ</th></tr></thead><tbody>
      ${x.zeilen.map((z,i) => { const g = +z.g, typen = z.g && z.g!=='x' ? kwTypen(g) : []; if(typen.length && !typen.some(t => t.id===z.t)) z.t = typen[0].id;
        return `<tr class="${z.g==='' ? 'kwoffen' : z.g==='x' ? 'kwweg' : ''}"><td><input type="checkbox" data-kwz="${i}" ${z.an ? 'checked' : ''} aria-label="Zeile ${z.r+1} markieren"></td>
          <td><b style="font-weight:600">${h(titel(z))}</b><span class="t2">Zeile ${z.r+1}${mehr(z) ? ' · '+h(mehr(z)) : ''}</span></td>
          <td><input type="number" min="1" max="500" value="${z.n}" data-kwn="${i}" aria-label="Anzahl für Zeile ${z.r+1}" style="width:64px"></td>
          <td><select data-kwg="${i}" aria-label="Gruppe für Zeile ${z.r+1}"><option value="" ${z.g==='' ? 'selected' : ''}>Bitte wählen</option><option value="x" ${z.g==='x' ? 'selected' : ''}>Nicht übernehmen</option>${gruppenOptionen(g)}</select></td>
          <td>${typen.length ? `<select data-kwt="${i}" aria-label="Typ für Zeile ${z.r+1}">${typen.map(t => `<option value="${t.id}" ${t.id===z.t ? 'selected' : ''}>${h(typLabel(t))}</option>`).join('')}</select>` : ''}</td></tr>`; }).join('')}
    </tbody></table></div>
    <div class="summary" style="padding:10px 14px;border:2px solid ${offen ? 'var(--warn)' : 'var(--line-strong)'};border-radius:8px">${offen ? `<b>${offen} ${offen===1 ? 'Zeile hat' : 'Zeilen haben'}</b> noch keine Gruppe. ` : ''}<b>${summe} ${summe===1 ? 'Komponente wird' : 'Komponenten werden'}</b> angelegt${hat ? `, zusätzlich zu den ${hat} vorhandenen` : ''}.</div>
    <div><button class="btn pri" data-act="kwstart">${summe} ${summe===1 ? 'Komponente' : 'Komponenten'} anlegen</button></div>` : `<div class="empty">Noch keine Zeilen. Bitte in Schritt 1 mindestens bei einer Spalte wählen, was darin steht.</div>`}`;
}
function xiHtml(aid){
  const x = UI.xi, felder = xiFeldListe(); x.anlage = aid; x.aus = x.aus || {};
  const plan = xiPlan(x), felderAn = Object.keys(x.map), vorschau = [...plan.upd, ...plan.neu].slice(0,5), zeilen = plan.upd.length + plan.neu.length;
  const typen = S.typen.filter(t => t.gruppe===x.gruppe), typListe = typen.length ? typen : S.typen;
  if(!typListe.some(t => t.id===x.typ)) x.typ = typListe[0].id;
  const passt = zeilen===plan.klappen;
  const links = (r, ri) => { if(ri===x.kopf) return `<td class="imwahl muted small">Überschriften</td>`; if(ri<x.kopf) return `<td class="imwahl"></td>`;
    const voll = r.filter(v => String(v??'').trim()).length;
    if(voll===1) return `<td class="imwahl muted small">Stockwerk</td>`;
    return `<td class="imwahl"><label class="imueb"><input type="checkbox" data-xiz="${ri}" ${x.aus[ri] ? '' : 'checked'}> übernehmen</label></td>`; };
  return `<div class="row" style="justify-content:space-between"><b>${h(x.name)}</b><span class="row">${blattFeld(x, 'data-xi')}<label class="btn sm ghost upl">Andere Datei wählen<input type="file" accept=".xlsx,.xlsm,.xls,.csv" data-xifile="${aid}"></label><button class="btn sm ghost" data-act="imweg">Import schließen</button></span></div>
    <ol class="imschritte"><li>Oben bei jeder Spalte wählen, was darin steht: Hersteller, Typ, Nummer, Einbauort.</li><li>Links die Zeilen abwählen, die nicht übernommen werden sollen.</li><li>Stimmt die Überschrift nicht, die richtige Zeilennummer anklicken. Zeilen mit nur einem Eintrag, zum Beispiel „EG“, werden dem Einbauort vorangestellt.</li></ol>
    <div class="fgrid"><label class="f">In welche Gruppe?<select data-xi="gruppe">${gruppenOptionen(x.gruppe)}</select></label>
      ${plan.neu.length ? `<label class="f">Komponenten-Typ für neue Klappen<select data-xi="typ">${typListe.map(t => `<option value="${t.id}" ${t.id===x.typ ? 'selected' : ''}>${h(typLabel(t))}</option>`).join('')}</select></label>` : ''}</div>
    ${imRaster(x, felder, `<th class="imwahl">Übernehmen</th>`, links)}
    ${felderAn.length ? `<div class="summary" style="padding:10px 14px;border:2px solid ${passt ? 'var(--ok)' : 'var(--warn)'};border-radius:8px">${zeilen} Zeilen in der Liste, ${plan.klappen} Komponenten in Gruppe ${x.gruppe}${passt ? ': passt.' : `. <b>${plan.neu.length ? plan.neu.length+' werden neu angelegt' : plan.ohne+(plan.ohne===1 ? ' Komponente bleibt' : ' Komponenten bleiben')+' ohne Eintrag'}.</b>`}${plan.leer ? ` ${plan.leer===1 ? '1 Zeile wird' : plan.leer+' Zeilen werden'} übersprungen, weil dort keine Klappe steht.` : ''}</div>
      ${vorschau.length ? `<div class="tbl-wrap"><table><thead><tr><th>Komponente</th>${felderAn.map(k => `<th>${h((felder.find(f => f[0]===k)||[k,k])[1].split(' (')[0])}</th>`).join('')}</tr></thead><tbody>
      ${vorschau.map(p => `<tr><td>${p.c ? `<span class="mono">${kNr(p.c)}</span>` : pill('','Neu')}</td>${felderAn.map(k => `<td>${h(p.w[k]||'')}</td>`).join('')}</tr>`).join('')}</tbody></table></div><div class="muted small">Vorschau der ersten ${vorschau.length} Zeilen. Vorhandene Werte werden mit den Angaben aus der Liste überschrieben, leere Zellen ändern nichts.</div>` : ''}
      <div><button class="btn pri" data-act="xistart">${zeilen} ${zeilen===1 ? 'Zeile' : 'Zeilen'} übernehmen</button></div>` : `<div class="empty">Bitte oben mindestens bei einer Spalte wählen, was darin steht.</div>`}`;
}
function imPanel(aid, anzahl){
  if(UI.kw && UI.kw.aid===aid) return `<section class="panel impk impk-kwp imtool"><div class="impk-kopf"><div><h2>Wartungswesen importieren</h2><div class="impk-sub">Legt die Komponenten aus der Excel-Liste an</div></div></div>${kwHtml(aid)}</section>`;
  if(UI.xi && UI.xi.anlage===aid) return `<section class="panel impk impk-bsk imtool" style="margin-top:0"><div class="impk-kopf"><div><h2>Brandschutzklappenliste importieren</h2><div class="impk-sub">Ergänzt vorhandene Klappen, fehlende werden neu angelegt</div></div></div>${xiHtml(aid)}</section>`;
  return anzahl ? '' : `<section class="panel"><h2>Noch keine Komponenten</h2><p class="muted" style="margin:0">Excel-Liste auswählen, danach alles in der angezeigten Tabelle anklicken.</p><div class="row">${imKnoepfe(aid, 'btn pri')}</div></section>`;
}
/* Foxtag-Angaben einheitlich einordnen: Standort-Text und S/N in die Felder aufteilen. Vorschläge werden erst nach Bestätigung übernommen, die alten Werte bleiben erhalten. */
const SP_LUFT = {za:'Zu- und Abluft', 'zu/ab':'Zu- und Abluft', 'zu+ab':'Zu- und Abluft', z:'Zuluft', zu:'Zuluft', zul:'Zuluft', zuluft:'Zuluft', a:'Abluft', ab:'Abluft', abl:'Abluft', abluft:'Abluft', au:'Außenluft', aul:'Außenluft', al:'Außenluft', 'außenluft':'Außenluft', f:'Fortluft', fo:'Fortluft', fol:'Fortluft', fl:'Fortluft', fortluft:'Fortluft'};
const SP_MARKEN = Object.fromEntries(['Wolf','Robatherm','Klimatec','Trox','AL-KO','Helios','Systemair','Fläkt','Nova','Vallox','GEA','Exhausto','Swegon','Rosenberg','Howatherm','Hansa','Airflow','Limodor','Maico','Gebhardt','Funken','Lunos','Samsung','Panasonic','Daikin','Fujitsu','Mitsubishi','Toshiba','York','Danfoss','OP-Air','Bösch','Wildeboer','Schako','Strulik','Lindab','GEBA','Oppermann','Hekatron','Calectro','Belimo','Aerotechnik','Uden','Hygromatik','Munters','Buderus','Stulz','Perleberg','Villavent','Kampmann','Nicotra','Kammer','Priva','Wolter','Zehnder','Aerex','Hürner','Schobel','Norfi','Happel','SK-Elektronik','Pötter','Eichelberger','Vortice','Ruck','Ziehl-Abegg','Kessler'].map(m => [m.toLowerCase(), m]));
Object.assign(SP_MARKEN, {'soler&palau':'Soler & Palau', 'alko-therm':'AL-KO', 'fläktgroup':'Fläkt', 'air-motion':'Air Motion', 'berliner-luft':'Berliner Luft', alko:'AL-KO', flaekt:'Fläkt', hekatraon:'Hekatron', opperman:'Oppermann', 'op':'OP-Air', 'op-air':'OP-Air'});
const SP_ORT = /\b(eg|ug|og|dg|kg|sg)\b|\d\.?\s*(og|ug|o\.g)|raum|räume|flur|wand|decke|schacht|achse|technik|zentrale|keller|dach|speicher|halle|etage|ebene|gebäude|\bbau\b|treppenh|garage|\b\d+\.\d+\b/i;
const SP_TECHORT = /\b(eg|ug|og|dg|kg|sg)\b|\d\.?\s*(og|ug|o\.g)|technik|zentrale|keller|dach|speicher|schacht/i, SP_RAUM = /\bwc\b|umkleide|dusche|küche|\bbad\b/i;
const SP_MATERIAL = /\b\d+\s*(v|volt)\b|kabel|\b\d+\s*(m|meter)\b(?!\s*³)/i;
const SP_LUFTWORT = /^(zuluft|abluft|fortluft|außenluft)\b/i, SP_STROEM = /^(nachström|überström)/i;
const spErstes = t => String(t||'').trim().split(/\s+/)[0].toLowerCase();
function spLernen(ks){
  const paare = {};
  ks.forEach(c => { const t = String(c.standort||'').split('|').map(x => x.trim()).filter(Boolean); if(t.length < 2) return;
    const p = (spErstes(t[0])+'|'+t[1]).toLowerCase(); paare[p] = (paare[p]||0)+1; });
  return {paare};
}
const spMarke = w => SP_MARKEN[w] || '';
const spModell = m => String(m||'').trim().replace(/^(FK|FR|BV)[\s-]*(\d{2})\s*(K?)(?=$|[\s/])/i, (x,a,b,k) => a.toUpperCase()+b+k.toUpperCase());
function spMenge(t){ const m = t.match(/(\d[\d.,]*)\s*(?:m\s*³|m3|cbm|³)/i); if(!m) return ''; const n = parseInt(m[1].replace(/[.,]/g,''), 10); return n ? n.toLocaleString('de-DE')+' m³/h' : ''; }
function spTeilen(c, L){
  const roh = String(c.standort||'').replace(/\bOP[\s-]+Air\b/ig,'OP-Air').replace(/Soler\s*&\s*Palau/ig,'Soler&Palau').replace(/\bAir\s+Motion\b/ig,'Air-Motion').replace(/\bBerliner\s+Luft\b/ig,'Berliner-Luft').replace(/^Airflow\s+Duplex\b/i,'Airflow | Duplex').replace(/^Duplex\s*\|\s*Airflow\b/i,'Airflow | Duplex');
  const teile = roh.split('|').map(x => x.trim()).filter(Boolean), v = {}, rest = [], bez = [], ort = [], hinw = [];
  const ty = by(S.typen, c.typId), rm = +c.gruppe===5 || /rauchmelder/i.test(c.typName || (ty && ty.name) || '');
  const luft = w => { if(!v.luftart) v.luftart = w; };
  teile.forEach((t,i) => { const low = t.toLowerCase();
    const menge = spMenge(t);
    if(menge && !v.luftmenge){ const m = t.match(/^(za|zu|ab|z|a)\s+(?=\d)/i); if(m) luft(SP_LUFT[m[1].toLowerCase()]); v.luftmenge = menge; return; }
    if(/^\d[\d.,]*\s*kw$/i.test(t) && !v.leistung){ v.leistung = t.replace(/\s*kw$/i,'').replace('.',',')+' kW'; return; }
    if(SP_LUFT[low]){ luft(SP_LUFT[low]); return; }
    if(/^(inneneinheit|klima\s*ie|ie)$/i.test(t)){ bez.push('Inneneinheit'); return; }
    if(/^(au(ß|ss)eneinheit|klima\s*ae|ae)$/i.test(t)){ bez.push('Außeneinheit'); return; }
    const eh = t.match(/^(inneneinheit|au(ß|ss)eneinheit)\s+(.+)$/i); if(eh){ bez.push(/^i/i.test(eh[1]) ? 'Inneneinheit' : 'Außeneinheit'); rest.push({t:eh[3], i}); return; }
    if(low==='klima') return;
    if(/vorhanden/i.test(t)){ const lw = t.match(/zuluft|abluft/i); if(lw) luft(SP_LUFT[lw[0].toLowerCase()]); hinw.push(t); return; }
    if(rm && SP_MATERIAL.test(t) && !/^(krm|ors)/i.test(t) && !spMarke(spErstes(t))){ hinw.push(t); return; }
    rest.push({t,i}); });
  // Hersteller suchen, auch weiter hinten oder zusammen mit dem Typ in einem Teil
  let sicher = teile.length > 1, mi = rest.findIndex(x => spMarke(spErstes(x.t)));
  if(mi >= 0){ const x = rest[mi], w = x.t.split(/\s+/), tail = w.slice(1).join(' ');
    v.hersteller = spMarke(w[0].toLowerCase());
    if(mi > 1 || (mi===1 && x.i!==1)) sicher = false; // „Ort | Hersteller | Typ“ ist ein klares Muster
    rest.splice(mi, 1);
    const nach = rest[mi];
    if(tail && (SP_ORT.test(tail) || SP_RAUM.test(tail))){ rest.splice(mi, 0, {t:tail, i:x.i}); sicher = false; }
    else if(tail){ v.modell = spModell(tail); }
    else if(nach && nach.i===x.i+1 && (!SP_ORT.test(nach.t) || /^UG-\d/i.test(nach.t)) && !SP_RAUM.test(nach.t) && nach.t.split(/\s+/).length <= 3){ v.modell = spModell(nach.t); rest.splice(mi, 1);
      if(!/\d|[A-Z]{2}|-/.test(nach.t) && !(L.paare[(spErstes(x.t)+'|'+nach.t).toLowerCase()] >= 3)) sicher = false; }
  } else { const k = rest.find(x => /^krm\b|^krm-|^ors\s*\d/i.test(x.t)); sicher = false;
    if(k){ v.hersteller = /^ors/i.test(k.t) ? 'Hekatron' : 'Oppermann'; v.modell = k.t; rest.splice(rest.indexOf(k), 1); sicher = true; } // KRM ist immer Oppermann, ORS immer Hekatron
    else { // Unbekannter Hersteller im Schema: Hersteller | Typ | ZA/Z/A ...
      const erste = teile.findIndex(t => spMenge(t) || SP_LUFT[t.toLowerCase()]);
      if(erste===2 && rest[0] && rest[1] && rest[0].i===0 && rest[1].i===1 && !SP_ORT.test(rest[0].t) && !SP_RAUM.test(rest[0].t)){ v.hersteller = rest[0].t; v.modell = spModell(rest[1].t); rest.splice(0,2); } } }
  const dn = rest.findIndex(x => /^DN\s*\d+$/i.test(x.t)); if(dn>=0 && v.modell){ v.modell += ' '+rest[dn].t; rest.splice(dn,1); }
  // Was übrig bleibt: Ort oder Bezeichnung (wofür die Anlage zuständig ist)
  // Zentrale Anlagen: der letzte Teil sagt, wofür sie zuständig sind, außer es ist ein Technikstandort. Sonst ist es der Einbauort.
  const zentral = +c.gruppe===1;
  rest.forEach(({t}) => { const lw = t.match(SP_LUFTWORT); if(lw) luft(SP_LUFT[lw[1].toLowerCase()]);
    if(lw || SP_STROEM.test(t)) bez.push(t); else if(!zentral || SP_TECHORT.test(t)) ort.push(t); else bez.push(t); });
  // S/N war oft zweckentfremdet
  const sn = String(c.sn||'').trim();
  if(sn){ const w = spErstes(sn), datum = sn.match(/^\d{1,2}[-/]((?:19|20)\d{2})$/);
    if(rm && datum && (!c.baujahr || String(c.baujahr).trim()===datum[1])){ if(!c.baujahr) v.baujahr = datum[1]; v.sn = ''; } // Monat-Jahr in der S/N ist das Baujahr des Melders
    else if(/vorhanden/i.test(sn)){ const lw = sn.match(/zuluft|abluft/i); if(lw) luft(SP_LUFT[lw[0].toLowerCase()]); hinw.push(sn); v.sn = ''; }
    else if(rm && SP_MATERIAL.test(sn)){ hinw.push(sn); v.sn = ''; }
    else if(spMarke(w) && +c.gruppe!==4){ if(!v.hersteller){ const t = sn.split(/\s+/); v.hersteller = spMarke(w); if(t.length > 1 && !v.modell) v.modell = t.slice(1).join(' '); } v.sn = ''; }
    else if(+c.gruppe===4 || !(/\d/.test(sn) && !/\s/.test(sn) && sn.length >= 6 && !/^[a-z]{1,3}\d{1,2}\b/i.test(sn))){ // Fast immer eine Bezeichnungsnummer, z. B. „1.OG - 2“, „01 AL“ oder „ZL 58“
      v.bskNr = sn; v.sn = ''; // bleibt buchstabengenau wie auf dem Schild und im Plan, daraus wird nichts abgeleitet
    }
  }
  if(ort.length) v.einbauort = ort.join(', ');
  if(bez.length) v.bezeichnung = bez.join(', ');
  if(hinw.length) v.hinweis = hinw.join(', ');
  if(!v.hersteller) sicher = false;
  if(!teile.length) sicher = true; // nur die S/N war gefüllt, im Standort gibt es nichts zu deuten
  return {v, sicher};
}
const SP_HAT = c => c.spAus || KFELDER.some(([k]) => c[k]);
function spListe(){
  const ks = S.komponenten.filter(c => !c.entfernt), L = spLernen(ks);
  const offen = ks.filter(c => (String(c.standort||'').trim() || String(c.sn||'').trim()) && !SP_HAT(c) && !c.spWeg).map(c => ({c, ...spTeilen(c, L)}));
  const nachsehen = ks.filter(c => c.spPruefen).map(c => ({c, v:Object.fromEntries(SP_SPALTEN.map(([k]) => [k, c[k]||'']))}));
  return {sicher:offen.filter(x => x.sicher), pruefen:[...nachsehen, ...offen.filter(x => !x.sicher)], fertig:ks.filter(c => c.spAus && !c.spPruefen).length, nachsehen:nachsehen.length, weg:ks.filter(c => c.spWeg).length};
}
/* Beim Foxtag-Import alles aufteilen. Unsichere Vorschläge werden markiert und bleiben unter „Bitte prüfen“. Die Originaltexte bleiben gespeichert. */
function spAlleEinordnen(){
  const L = spListe(); let sicher = 0, pruefen = 0;
  L.sicher.forEach(x => { spAnwenden(x.c, x.v); x.c.spAuto = true; sicher++; });
  L.pruefen.filter(x => !x.c.spPruefen).forEach(x => { spAnwenden(x.c, x.v); x.c.spAuto = true; x.c.spPruefen = true; pruefen++; });
  return {sicher, pruefen};
}
function spEinzelnZurueck(c){ SP_SPALTEN.forEach(([k]) => delete c[k]); if('snAlt' in c){ c.sn = c.snAlt; delete c.snAlt; } if(c.spBj){ delete c.baujahr; delete c.spBj; } delete c.spAus; delete c.spAuto; delete c.spPruefen; }
const SP_SPALTEN = [['hersteller','Hersteller'],['modell','Typ'],['luftart','Zu-/Abluft'],['luftmenge','Luftmenge'],['leistung','Leistung'],['einbauort','Ort'],['bezeichnung','Bezeichnung'],['bskNr','Nummer'],['hinweis','Hinweis']];
const spOffenZahl = () => spListe().pruefen.length;
function spPanel(){
  const L = spListe(), gr = UI.spG || '';
  const nachGr = l => gr==='' ? l : l.filter(x => x.c.gruppe===+gr);
  const liste = nachGr(L.sicher), seite = liste.slice(0, UI.spN || 40);
  return `<section class="panel"><h2>Foxtag-Angaben einheitlich einordnen</h2>
    <p class="muted" style="margin:0">Standort-Text und S/N werden beim Foxtag-Import automatisch in die einzelnen Felder aufgeteilt: Hersteller, Typ, Zu-/Abluft, Luftmenge, Ort, Bezeichnung und Bezeichnungsnummer. Die alten Werte bleiben gespeichert.</p>
    <div class="row" style="justify-content:space-between"><div class="chips"><span class="muted small" style="align-self:center">${L.fertig} eingeordnet${L.weg ? ` · ${L.weg} nicht aufgeteilt` : ''}</span>${L.pruefen.length ? `<button class="chip" data-act="at" data-v="pruefen">${L.pruefen.length} prüfen</button>` : ''}</div>
      ${liste.length || gr ? `<label class="f" style="min-width:220px">Gruppe<select data-spgruppe><option value="">Alle Gruppen</option>${gruppenOptionen(gr==='' ? null : +gr)}</select></label>` : ''}</div>
    ${seite.length ? `<div class="tbl-wrap"><table class="sptbl"><thead><tr><th>Objekt</th><th>Nr.</th><th>Standort-Text und S/N</th>${SP_SPALTEN.map(([,l]) => `<th>${l}</th>`).join('')}</tr></thead><tbody>
      ${seite.map(x => { const {o, k} = ctx(x.c.anlageId); return `<tr><td class="spobj"><b class="mono">${h(o.nr)}</b><span class="t2">${h(o.name)}</span>${kName(k)!==o.name ? `<span class="t2">${h(kName(k))}</span>` : ''}</td><td class="mono">${kNr(x.c)}</td><td class="small">${h(x.c.standort)}${x.c.sn ? `<span class="t2">S/N ${h(x.c.sn)}</span>` : ''}</td>
        ${SP_SPALTEN.map(([f]) => `<td>${h(x.v[f]||'')}</td>`).join('')}</tr>`; }).join('')}
    </tbody></table></div>${liste.length > seite.length ? `<div class="row"><span class="muted small">${seite.length} von ${liste.length}</span><button class="btn sm" data-act="spmehr">100 weitere anzeigen</button></div>` : ''}` : ''}
    <div class="row">${liste.length ? `<button class="btn pri" data-act="spalle">Alle ${liste.length} eindeutigen übernehmen</button>` : ''}
      ${L.fertig + L.nachsehen ? `<button class="btn" data-act="spzurueck">Einordnung zurücknehmen (${L.fertig + L.nachsehen})</button>` : ''}</div></section>`;
}
/* Unsichere Aufteilungen eine nach der anderen durchgehen */
function vSpKarte(){
  const L = spListe(), gr = UI.spG || '', liste = gr==='' ? L.pruefen : L.pruefen.filter(x => x.c.gruppe===+gr);
  const n = liste.length, i = n ? Math.min(UI.spI||0, n-1) : 0, x = liste[i];
  UI.spI = i;
  const kopf = `<div class="row" style="justify-content:space-between;align-items:end"><div><h2 style="margin:0">Standort prüfen</h2><div class="muted">${n ? `Noch <b>${n}</b> offen. Stimmt die Aufteilung, einfach speichern. Das gilt zunächst nur in diesem Browser.` : 'Hier ist nichts mehr offen.'}</div></div>
      <label class="f" style="min-width:220px">Gruppe<select data-spgruppe><option value="">Alle Gruppen</option>${gruppenOptionen(gr==='' ? null : +gr)}</select></label></div>`;
  const weg = L.weg ? `<div class="row"><span class="muted small">${L.weg} nicht aufgeteilt</span><button class="btn sm ghost" data-act="spwegauf">Wieder zum Prüfen anzeigen</button></div>` : '';
  if(!x) return `<section class="panel">${kopf}${weg}</section>`;
  const c = x.c, {o, k} = ctx(c.anlageId), snRoh = c.spAus ? c.snAlt : c.sn, feldListe = kfListe(c.gruppe);
  const felder = SP_SPALTEN.filter(([f]) => feldListe.includes(f) || String(x.v[f]||'').trim());
  const nachbarn = kompsOf(c.anlageId).filter(n => n.gruppe===c.gruppe && n.id!==c.id);
  return `<section class="panel">${kopf}
    <div class="spkarte" data-spc="${c.id}">
      <div class="spk-wo"><div class="spk-obj"><span class="mono">${h(o.nr)}</span> ${h(o.name)}</div>
        <span class="muted small">${h([kName(k)!==o.name ? kName(k) : '', [o.adresse, o.ort].filter(Boolean).join(', ')].filter(Boolean).join(' · '))}</span>
        <b style="margin-top:4px"><span class="mono">${kNr(c)}</span> ${h(gname(c.gruppe))}${tname(typOf(c))!==gname(c.gruppe) ? ' · '+h(tname(typOf(c))) : ''}</b></div>
      <div class="spk-text"><span class="muted small">Text aus Foxtag</span><b>${h(c.standort) || '(kein Standort-Text)'}</b>${snRoh ? `<span class="small">S/N: ${h(snRoh)}</span>` : ''}</div>
      <div class="fgrid">${felder.map(([f,l]) => `<label class="f">${l}<input data-spf="${f}" value="${h(x.v[f]||'')}" ${f==='luftart' ? 'list="spluft"' : ''} autocomplete="off"></label>`).join('')}</div>
      <datalist id="spluft"><option value="Zuluft"><option value="Abluft"><option value="Zu- und Abluft"><option value="Außenluft"><option value="Fortluft"></datalist>
      ${nachbarn.length ? `<details class="spk-nb" ${UI.spNb ? 'open' : ''}><summary>Andere in dieser Gruppe im Objekt (${nachbarn.length})</summary><ul>${nachbarn.slice(0,30).map(n => `<li><span class="mono">${kNr(n)}</span> ${h(kText(n) || '–')}</li>`).join('')}</ul>${nachbarn.length > 30 ? `<span class="muted small">Die ersten 30 von ${nachbarn.length}</span>` : ''}</details>` : ''}
      <div class="spk-knoepfe"><button class="btn pri" data-act="spok" data-id="${c.id}">Speichern und weiter</button>
        <button class="btn" data-act="spspaeter" data-v="1" ${n < 2 ? 'disabled' : ''}>Später</button>
        <button class="btn ghost" data-act="spspaeter" data-v="-1" ${n < 2 ? 'disabled' : ''}>Vorherige</button>
        <button class="btn ghost danger" data-act="spweg" data-id="${c.id}">Nicht aufteilen</button></div>
    </div>${weg}</section>`;
}
/* Kompletter Stand als Datei: So kommt derselbe Stand in andere Browser, solange es noch keinen gemeinsamen Server gibt */
function siPanel(){
  return `<section class="panel"><h2>Stand auf andere Browser übertragen</h2>
    <p class="muted" style="margin:0">Was du speicherst, liegt nur in diesem Browser. Speichere den Stand als Datei und spiele ihn im anderen Browser ein, dann arbeitest du dort genau hier weiter. Die Datei enthält Kundendaten, also nur intern weitergeben. An Anlagen hochgeladene Dokumente sind nicht enthalten.</p>
    <div class="row"><button class="btn pri" data-act="siexport">Stand als Datei speichern</button><button class="btn" data-act="siimport">Stand einspielen</button>
      <span class="muted small">${S.gesichert ? 'Zuletzt gespeichert: '+new Date(S.gesichert).toLocaleString('de-DE', {dateStyle:'short', timeStyle:'short'}) : 'Noch nicht als Datei gespeichert'}</span></div></section>`;
}
function siSpeichern(){
  const jetzt = new Date(); S.gesichert = jetzt.toISOString(); save();
  const zwei = n => String(n).padStart(2,'0'), name = `Wartungsportal-Stand_${jetzt.getFullYear()}-${zwei(jetzt.getMonth()+1)}-${zwei(jetzt.getDate())}_${zwei(jetzt.getHours())}${zwei(jetzt.getMinutes())}.json`;
  const url = URL.createObjectURL(new Blob([JSON.stringify({format:'gm-sicherung', stand:S.gesichert, daten:S})], {type:'application/json'}));
  const a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(url), 60000);
  render(); toast(`${name} gespeichert`);
}
function siModal(){
  openModal(`<h2>Stand einspielen</h2>
    <form data-form="sicherung" style="display:grid;gap:12px">
      <label class="f" for="siD">Datei „Wartungsportal-Stand_…json“<input id="siD" name="datei" type="file" required></label>
      <div class="imwarn"><p style="margin:0"><b>Alle Daten in diesem Browser werden durch den Stand aus der Datei ersetzt.</b> Das sind ${S.kunden.length} Kunden, ${S.objekte.length} Objekte und ${S.komponenten.filter(c => !c.entfernt).length} Komponenten, außerdem alle Aufträge und Berichte hier.</p></div>
      <div class="err" id="siErr" aria-live="polite"></div>
      <div class="row" style="justify-content:flex-end"><button type="button" class="btn ghost" data-close>Abbrechen</button><button class="btn pri" type="submit">Stand einspielen</button></div>
    </form>`);
}
const spNeu = () => { const k = document.querySelector('.spkarte'); if(!k) return; const y = k.getBoundingClientRect().top; if(y < 70) window.scrollBy(0, y - 80); if(window.matchMedia('(pointer:fine)').matches) k.querySelector('[data-spf]')?.focus(); };
function spAnwenden(c, v){ c.snAlt = c.sn; if(v.baujahr && !c.baujahr) c.spBj = true; const {sn, ...rest} = v; Object.assign(c, rest, {spAus:true}); if('sn' in v) c.sn = sn; }
function impTreffer(q){
  q = String(q||'').trim().toLowerCase();
  if(q.length < 2) return '';
  const rows = S.anlagen.filter(a => !a.stillgelegt).map(a => ({a, ...ctx(a.id)})).filter(r => r.o && r.k && [r.o.nr, r.o.name, r.o.ort, r.o.adresse, r.k.nr, r.k.name].join(' ').toLowerCase().includes(q));
  if(!rows.length) return `<div class="empty">Kein Objekt gefunden.</div>`;
  return rows.slice(0,12).map(r => `<button class="impt" data-act="impwahl" data-id="${r.a.id}"><b><span class="mono">${h(r.o.nr)}</span> ${h(r.o.name)}</b><span class="muted small">${h(kName(r.k))} · ${h([r.o.adresse, r.o.ort].filter(Boolean).join(', '))}</span></button>`).join('') + (rows.length > 12 ? `<div class="muted small">Die ersten 12 von ${rows.length}. Bitte genauer suchen.</div>` : '');
}
function vImport(){
  const gew = UI.impA && by(S.anlagen, UI.impA) ? ctx(UI.impA) : null;
  return `<section class="panel"><h2>Listen für ein Objekt importieren</h2>
      ${gew ? `<div class="row" style="justify-content:space-between"><div><span class="muted small" style="display:block">Gewähltes Objekt</span><b><span class="mono">${h(gew.o.nr)}</span> ${h(gew.o.name)}</b><span class="muted small" style="display:block">${h(kName(gew.k))} · ${h([gew.o.adresse, gew.o.ort].filter(Boolean).join(', '))}</span></div><button class="btn" data-act="impweg">Anderes Objekt suchen</button></div>`
      : `<label class="f" for="impq" style="max-width:620px">Für welches Objekt? Wartungsnummer, Objekt, Kunde oder Ort eingeben<input id="impq" type="search" value="${h(UI.impQ||'')}" placeholder="z. B. W26-0603 oder Grundschule" autocomplete="off"></label>
      <div id="impliste" class="impliste">${impTreffer(UI.impQ)}</div>`}</section>
    ${gew ? imPanel(UI.impA, 0) : ''}
    ${spPanel()}
    ${siPanel()}
    <section class="panel"><h2>Foxtag-Daten</h2>
      <p class="muted" style="margin:0">Einmaliger Import von Kunden, Objekten, Anlagen und Komponenten aus der Foxtag-Gesamtdatei. Die Datei wird nur in diesem Browser gelesen.</p>
      <div><button class="btn" data-act="importieren">Foxtag-Export importieren</button></div></section>`;
}
function vInfo(eingebettet){
  const repo = 'https://github.com/gundermann-toolbox/gundermann-wartungsportal';
  return `<div class="head"><div>${eingebettet ? '' : '<h1>IT & Einrichtung</h1>'}<p class="sub">Wie das Portal aufgebaut ist und was die IT für den Betrieb in der Firma tun muss.</p></div>
    <button class="btn pri" data-act="itcopy">Anleitung als Text kopieren</button></div>
  <section class="panel"><h2>So hängt alles zusammen</h2>
    <div class="tbl-wrap"><table><thead><tr><th>Teil</th><th>Wer nutzt es</th><th>Was passiert dort</th></tr></thead><tbody>
      <tr><td><b>Server in der Firma</b></td><td>niemand direkt</td><td>Datenbank, Anmeldung mit Firmen-E-Mail, PDF-Erzeugung, E-Mail-Versand, Dateiablage, Datensicherung aufs NAS</td></tr>
      <tr><td><b>Büro (Web)</b></td><td>Büro, Administratoren</td><td>Kunden und Anlagen pflegen, Aufträge planen und zuteilen, Karte, Berichte, Störungen, Benutzer und Rechte</td></tr>
      <tr><td><b>Techniker (App)</b></td><td>Techniker, Administratoren</td><td>Zugeteilte Aufträge, Checklisten, Fotos, Störungen, Unterschrift, Bericht zurückschicken. Läuft auch offline.</td></tr>
    </tbody></table></div>
    <p class="muted small" style="margin:0">Ablauf: Büro plant → Auftrag erscheint in der App → Techniker prüft und schickt zurück → Server erzeugt das PDF → PDF liegt im Kundenordner und geht per E-Mail ans Büro.</p></section>

  <article id="itguide" style="display:grid;gap:18px">
  <section class="panel"><h2>Anleitung für die IT: Wartungsportal im eigenen Netz betreiben</h2>
    <p style="margin:0"><b>Stand heute:</b> Das Portal ist ein Prototyp. Es besteht aus einer einzelnen Web-Seite (<span class="mono">index.html</span>), einem Service Worker für den Offline-Betrieb (<span class="mono">sw.js</span>), einem App-Manifest und Symbolen. Alle Daten liegen bisher nur im Browser des jeweiligen Geräts (IndexedDB), es gibt noch keinen Server. Quellcode: <a href="${repo}" target="_blank" rel="noopener">${repo}</a> (öffentlich, ohne Kundendaten).</p>
    <p style="margin:0"><b>Ziel:</b> Gemeinsame Daten für Büro und alle Techniker auf dem eigenen Server, Anmeldung mit der Firmen-E-Mail, Berichte als PDF, Versand per E-Mail, Sicherung aufs NAS. Die Oberfläche wird weiterverwendet.</p></section>

  <section class="panel"><h2>1. Zielarchitektur</h2>
    <div class="tbl-wrap"><table><thead><tr><th>Baustein</th><th>Vorschlag</th><th>Zweck</th></tr></thead><tbody>
      <tr><td><b>Server</b></td><td>Virtuelle Maschine mit Linux (z. B. Ubuntu Server 24.04 LTS), Docker und Docker Compose</td><td>Alles läuft in Containern, leicht zu sichern und zu aktualisieren</td></tr>
      <tr><td><b>Webserver / Reverse Proxy</b></td><td>Caddy oder nginx mit HTTPS-Zertifikat</td><td>Liefert die Oberfläche aus, leitet API-Aufrufe weiter, erzwingt HTTPS</td></tr>
      <tr><td><b>Anwendung (API)</b></td><td>Node.js/TypeScript oder Python (FastAPI)</td><td>Benutzer und Rechte, Kunden, Anlagen, Aufträge, Checklisten, Störungen, Abgleich mit der App</td></tr>
      <tr><td><b>Datenbank</b></td><td>PostgreSQL</td><td>Alle Stammdaten, Aufträge und Prüfergebnisse</td></tr>
      <tr><td><b>Dateiablage</b></td><td>Ordner auf dem Server (Docker-Volume)</td><td>PDF-Berichte, Fotos, Handbücher und Pläne</td></tr>
      <tr><td><b>Anmeldung</b></td><td>Microsoft Entra ID (falls Microsoft 365) über OpenID Connect</td><td>Login mit der Gundermann-E-Mail, kein eigenes Passwort, Sperre beim Austritt automatisch</td></tr>
      <tr><td><b>E-Mail</b></td><td>Dienstpostfach, z. B. wartung@…, über Microsoft Graph oder SMTP</td><td>Berichte ans Büro und an Kunden schicken</td></tr>
      <tr><td><b>PDF</b></td><td>Serverseitig, z. B. mit Headless Chromium</td><td>Wartungsbericht mit Logo als PDF</td></tr>
      <tr><td><b>App</b></td><td>Installierbare Web-App (PWA), bereits vorhanden</td><td>Aufträge vorab aufs Handy laden, offline prüfen, bei Netz abgleichen</td></tr>
    </tbody></table></div></section>

  <section class="panel"><h2>2. Was die IT bereitstellen muss</h2>
    <div class="tbl-wrap"><table><thead><tr><th style="width:36px"></th><th>Aufgabe</th><th>Details</th></tr></thead><tbody>
      <tr><td>☐</td><td><b>Virtuelle Maschine</b></td><td>2–4 vCPU, 8 GB RAM, 100 GB SSD. Linux mit Docker und Docker Compose. SSH-Zugang nur aus dem Firmennetz.</td></tr>
      <tr><td>☐</td><td><b>Adresse im Internet</b></td><td>Subdomain, z. B. <span class="mono">wartung.&lt;firmendomain&gt;.de</span>, mit DNS-Eintrag auf die öffentliche IP der Firma.</td></tr>
      <tr><td>☐</td><td><b>Erreichbarkeit von außen</b></td><td>Techniker arbeiten beim Kunden. Port 443 (HTTPS) per Portweiterleitung oder DMZ auf den Reverse Proxy. Alternative: VPN auf allen Firmenhandys (mehr Aufwand im Alltag).</td></tr>
      <tr><td>☐</td><td><b>HTTPS-Zertifikat</b></td><td>Let's Encrypt (automatisch über Caddy) oder ein Firmenzertifikat. Ohne HTTPS funktionieren App-Installation und Offline-Betrieb nicht.</td></tr>
      <tr><td>☐</td><td><b>Firewall</b></td><td>Eingehend nur 443. Datenbank nicht von außen erreichbar. Updates des Systems automatisch einspielen.</td></tr>
      <tr><td>☐</td><td><b>Anmeldung (Entra ID)</b></td><td>App-Registrierung „Gundermann Wartungsportal“ anlegen, Redirect-URI <span class="mono">https://wartung.&lt;firmendomain&gt;.de/auth/callback</span>. Drei Gruppen: <i>Wartung-Admin</i>, <i>Wartung-Büro</i>, <i>Wartung-Techniker</i>.</td></tr>
      <tr><td>☐</td><td><b>Dienstpostfach</b></td><td>Postfach für den Berichtsversand, mit Sende-Berechtigung für die Anwendung.</td></tr>
      <tr><td>☐</td><td><b>Datensicherung aufs NAS</b></td><td>Jede Nacht Datenbank-Sicherung und Dateiablage aufs NAS, z. B. 30 Tage aufbewahren plus Monatsstände. Einmal eine Wiederherstellung testen.</td></tr>
      <tr><td>☐</td><td><b>Überwachung</b></td><td>Benachrichtigung, wenn der Dienst nicht erreichbar ist oder eine Sicherung fehlschlägt.</td></tr>
    </tbody></table></div>
    <p class="muted small" style="margin:0">Nutzt die Firma kein Microsoft 365, ist die Anmeldung auch mit Firmen-E-Mail und Passwort oder per Login-Link möglich. Dann bitte Bescheid geben, welcher Mailanbieter verwendet wird.</p></section>

  <section class="panel"><h2>3. Konten und Rechte</h2><ul class="list">
    <li>Jede Person meldet sich mit ihrer eigenen Gundermann-E-Mail an. Geteilte Konten gibt es nicht mehr, im Bericht steht immer, wer geprüft hat.</li>
    <li>Rollen: <b>Administrator</b> (alles), <b>Büro</b> (Planung, Kunden, Berichte), <b>Techniker</b> (App). Zuordnung über die drei Entra-Gruppen oder im Portal unter Administration.</li>
    <li>Pro Person einstellbar: Zugang Büro, Zugang App, darf Aufträge vor Ort anlegen.</li>
    <li>Verlässt jemand die Firma, wird das Firmenkonto gesperrt. Damit ist auch der Zugang zum Portal weg.</li>
  </ul></section>

  <section class="panel"><h2>4. Datenübernahme aus Foxtag</h2><ul class="list">
    <li>Kunden, Objekte, Anlagen und alle Komponenten mit Fälligkeiten werden aus Foxtag exportiert. Ein fertiger Weg dafür existiert bereits, rund 260 Kunden, 355 Objekte und 7.900 Komponenten.</li>
    <li>Alle 12 Checklisten sind schon 1:1 aus Foxtag im Portal enthalten.</li>
    <li>Der Export wird nur einmal beim Umstieg eingespielt. Exportdateien mit Kundendaten gehören nicht ins GitHub-Repository und nicht in E-Mails nach außen.</li>
  </ul></section>

  <section class="panel"><h2>5. Datenschutz</h2><ul class="list">
    <li>Kundendaten liegen danach im eigenen Haus statt bei Foxtag. Verzeichnis der Verarbeitungstätigkeiten ergänzen.</li>
    <li>Zugriffe nur über Anmeldung, Rechte nach Rolle, Protokoll wer was geändert hat.</li>
    <li>Löschkonzept für Berichte und Fotos festlegen, z. B. Aufbewahrungsfristen.</li>
    <li>Bei Kündigung von Foxtag: vollständigen Datenexport sichern und Löschung der Daten dort bestätigen lassen.</li>
  </ul></section>

  <section class="panel"><h2>6. Vorgehen in Schritten</h2>
    <div class="tbl-wrap"><table><thead><tr><th>Schritt</th><th>Inhalt</th><th>Wer</th></tr></thead><tbody>
      <tr><td><b>1</b></td><td>Fragen unten klären, VM, Subdomain, Zertifikat und Entra-App bereitstellen</td><td>IT</td></tr>
      <tr><td><b>2</b></td><td>Server-Anwendung entwickeln: Datenbank, Anmeldung, Abgleich mit der App, PDF und E-Mail. Die Oberfläche aus dem Prototyp wird angebunden.</td><td>Entwicklung (intern oder extern)</td></tr>
      <tr><td><b>3</b></td><td>Foxtag-Daten einspielen, Testbetrieb mit einem Techniker und dem Büro parallel zu Foxtag (ca. 4 Wochen)</td><td>Service, Büro</td></tr>
      <tr><td><b>4</b></td><td>Umstieg für alle, Foxtag kündigen</td><td>Geschäftsführung</td></tr>
    </tbody></table></div></section>

  <section class="panel"><h2>7. Fragen an die IT</h2><ul class="list">
    <li>Läuft die Firmen-E-Mail über Microsoft 365 (Entra ID)?</li>
    <li>Welches System läuft auf dem Server, und ist Platz für eine Linux-VM mit Docker?</li>
    <li>Kann der Server über HTTPS aus dem Internet erreichbar gemacht werden, oder nur per VPN?</li>
    <li>Welche Firmendomain soll für <span class="mono">wartung.…</span> genutzt werden?</li>
    <li>Wie wird das NAS heute gesichert, und darf das Portal dort seine Sicherungen ablegen?</li>
    <li>Wer übernimmt Betrieb und Updates, und wer entwickelt die Server-Anwendung?</li>
  </ul>
  <p class="muted small" style="margin:0">Ansprechpartner fachlich: Marcel Schulz, Service.</p></section>
  </article>

  <section class="panel"><h2>Demo</h2><p class="muted" style="margin:0">Im Prototyp werden alle Eingaben nur in diesem Browser gespeichert.</p>
    <div><button class="btn danger" data-act="reset">Beispieldaten zurücksetzen</button></div></section>`;
}
function calc(){}

