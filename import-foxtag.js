/* ---------- Import aus Foxtag (Excel/CSV, nur im Browser) ---------- */
async function readTable(file, roh){
  const buf = new Uint8Array(await file.arrayBuffer());
  if(buf[0]===0xD0 && buf[1]===0xCF) throw new Error('altes-excel');
  if(buf[0]===0x50 && buf[1]===0x4b) return readXlsx(buf, roh);
  return readCsv(new TextDecoder('utf-8').decode(buf), roh);
}
async function readXlsx(buf, roh){
  const dv = new DataView(buf.buffer, buf.byteOffset, buf.byteLength);
  let e = buf.length-22; while(e > 0 && dv.getUint32(e,true)!==0x06054b50) e--;
  const n = dv.getUint16(e+10,true); let p = dv.getUint32(e+16,true); const files = {};
  for(let i=0; i<n; i++){
    const comp = dv.getUint16(p+10,true), csize = dv.getUint32(p+20,true), nl = dv.getUint16(p+28,true), el = dv.getUint16(p+30,true), cl = dv.getUint16(p+32,true), off = dv.getUint32(p+42,true);
    files[new TextDecoder().decode(buf.subarray(p+46,p+46+nl))] = {comp, csize, off}; p += 46+nl+el+cl;
  }
  const read = async name => {
    const f = files[name]; if(!f) return null;
    const start = f.off+30+dv.getUint16(f.off+26,true)+dv.getUint16(f.off+28,true), data = buf.slice(start, start+f.csize);
    if(f.comp===0) return new TextDecoder().decode(data);
    return new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).text();
  };
  const xml = s => new DOMParser().parseFromString(s,'application/xml');
  const ss = await read('xl/sharedStrings.xml');
  const strings = ss ? [...xml(ss).getElementsByTagName('si')].map(si => si.textContent) : [];
  const blaetterNamen = Object.keys(files).filter(k => /^xl\/worksheets\/sheet\d+\.xml$/.test(k)).sort((x,y) => parseInt(x.match(/\d+/)[0]) - parseInt(y.match(/\d+/)[0]));
  if(!blaetterNamen.length) throw new Error('In der Excel-Datei wurde keine Tabelle gefunden.');
  const col = ref => { let c = 0; for(const ch of ref.replace(/\d+/g,'')) c = c*26 + ch.charCodeAt(0)-64; return c-1; };
  const gridVon = async name => [...xml(await read(name)).getElementsByTagName('row')].map(r => {
    const out = [];
    [...r.getElementsByTagName('c')].forEach(c => { const t = c.getAttribute('t'), v = c.getElementsByTagName('v')[0];
      out[col(c.getAttribute('r'))] = t==='s' ? strings[+v.textContent] : t==='inlineStr' ? c.textContent : v ? v.textContent : ''; });
    return out;
  });
  if(!roh) return toObjects(await gridVon(blaetterNamen[0]));
  // Für den Listen-Import: alle gefüllten Blätter mit ihrem Namen
  const wb = await read('xl/workbook.xml'), rels = await read('xl/_rels/workbook.xml.rels'), ziele = {};
  if(rels) [...xml(rels).getElementsByTagName('Relationship')].forEach(r => { ziele[r.getAttribute('Id')] = 'xl/'+r.getAttribute('Target').replace(/^\/?xl\//,''); });
  const liste = wb ? [...xml(wb).getElementsByTagName('sheet')].map(x => ({name:x.getAttribute('name').trim(), datei:ziele[x.getAttribute('r:id')]})).filter(x => files[x.datei]) : blaetterNamen.map((d,i) => ({name:'Blatt '+(i+1), datei:d}));
  const blaetter = [];
  for(const b of liste){ const grid = await gridVon(b.datei); if(grid.some(r => r.filter(v => String(v??'').trim() && String(v).trim()!=='.').length)) blaetter.push({name:b.name, grid}); }
  return {blaetter};
}
function readCsv(text, roh){
  text = text.replace(/^﻿/,'');
  const first = text.split(/\r?\n/)[0], d = (first.match(/;/g)||[]).length >= (first.match(/,/g)||[]).length ? ';' : ',';
  const rows = []; let row = [], cur = '', q = false;
  for(let i=0; i<text.length; i++){ const ch = text[i];
    if(q){ if(ch==='"'){ if(text[i+1]==='"'){ cur += '"'; i++; } else q = false; } else cur += ch; }
    else if(ch==='"') q = true;
    else if(ch===d){ row.push(cur); cur = ''; }
    else if(ch==='\n'){ row.push(cur.replace(/\r$/,'')); rows.push(row); row = []; cur = ''; }
    else cur += ch;
  }
  if(cur || row.length){ row.push(cur); rows.push(row); }
  return roh ? rows : toObjects(rows);
}
function toObjects(grid){
  const head = (grid[0]||[]).map(x => String(x||'').trim().toUpperCase());
  return grid.slice(1).map(r => { const o = {}; head.forEach((k,i) => o[k] = String(r[i] ?? '').trim()); return o; }).filter(o => Object.values(o).some(Boolean));
}
function toIso(v){
  if(!v) return null;
  let m = v.match(/^(\d{1,2})\.(\d{1,2})\.(\d{4})/); if(m) return `${m[3]}-${pad(m[2])}-${pad(m[1])}`;
  m = v.match(/^(\d{4})-(\d{2})-(\d{2})/); if(m) return m[0];
  if(/^\d{5}(\.\d+)?$/.test(v)) return new Date(Date.UTC(1899,11,30) + Math.floor(+v)*864e5).toISOString().slice(0,10);
  return null;
}
function importAnlagen(rows, kundenRows, replace){
  if(!rows.length || !('OBJEKT.NUMMER' in rows[0])) throw new Error('Das ist kein Anlagen- oder Objekte-Export aus Foxtag. Es fehlt die Spalte OBJEKT.NUMMER.');
  if(kundenRows && kundenRows.length && !('KUNDE.NUMMER' in kundenRows[0])) throw new Error('Die zweite Datei ist kein Kunden-Export aus Foxtag. Es fehlt die Spalte KUNDE.NUMMER.');
  if(replace){ S.kunden = []; S.objekte = []; S.anlagen = []; S.komponenten = []; S.auftraege = []; S.stoerungen = []; S.berichte = []; S.mails = []; }
  const kByNr = {}, oByNr = {};
  S.kunden.forEach(k => kByNr[k.nr] = k); S.objekte.forEach(o => oByNr[o.nr] = o);
  const kunde = (nr, name) => {
    nr = nr || 'OHNE-KUNDE';
    if(!kByNr[nr]){ kByNr[nr] = {id:'k'+uid(), nr, name: name || (nr==='OHNE-KUNDE' ? 'Ohne Kunde' : nr), adresse:'', ort:''}; S.kunden.push(kByNr[nr]); }
    else if(name && kByNr[nr].name===nr) kByNr[nr].name = name;
    return kByNr[nr];
  };
  (kundenRows||[]).forEach(r => {
    const k = kunde(r['KUNDE.NUMMER'], r['KUNDE.NAME']);
    k.adresse = [r['ADRESSZEILE1'], r['ADRESSZEILE2']].filter(Boolean).join(', ');
    k.ort = [r['PLZ'], r['STADT']].filter(Boolean).join(' ');
  });
  const get = (r, ...keys) => { for(const k of keys) if(r[k]) return r[k]; return ''; };
  rows.forEach(r => {
    const k = kunde(r['KUNDE.NUMMER'], r['KUNDE.NAME']);
    const key = r['OBJEKT.NUMMER'] || r['OBJEKT.NAME'];
    let o = oByNr[key];
    if(!o){
      o = oByNr[key] = {id:'o'+uid(), kundeId:k.id, nr:r['OBJEKT.NUMMER']||'', name:r['OBJEKT.NAME']||key,
        adresse:[get(r,'OBJEKT.ADRESSE.ZEILE1','OBJEKT.ADRESSZEILE1'), get(r,'OBJEKT.ADRESSE.ZEILE2','OBJEKT.ADRESSZEILE2')].filter(Boolean).join(', '),
        ort:[get(r,'OBJEKT.ADRESSE.PLZ','OBJEKT.PLZ'), get(r,'OBJEKT.ADRESSE.STADT','OBJEKT.STADT')].filter(Boolean).join(' ')};
      S.objekte.push(o);
    }
    if('ANLAGE.NAME' in r || 'ANLAGE.WARTUNGSANWENDUNG' in r)
      S.anlagen.push({id:'a'+uid(), objektId:o.id, name:r['ANLAGE.NAME'] || r['ANLAGE.WARTUNGSANWENDUNG'] || 'Wartung', hinweis:r['ANLAGE.HINWEISE']||'', techName:r['ANLAGE.TECHNIKER.NAME']||''});
  });
  S.objekte.forEach(o => { if(!S.anlagen.some(a => a.objektId===o.id)) S.anlagen.push({id:'a'+uid(), objektId:o.id, name:'Wartung', hinweis:''}); });
  return {kunden:S.kunden.length, objekte:S.objekte.length, anlagen:S.anlagen.length};
}
function importKomponenten(aid, rows){
  if(!rows.length || !('GRUPPE.NUMMER' in rows[0])) throw new Error('Das ist kein Komponenten-Export aus Foxtag. Es fehlt die Spalte GRUPPE.NUMMER.');
  // Vorhandene Komponenten bleiben (Berichte, Prüfungen, Störungen hängen daran), gleiche Nummer wird ergänzt
  const da = new Map(S.komponenten.filter(c => c.anlageId===aid && !c.entfernt).map(c => [`${c.gruppe}.${c.nr}.${c.sub||0}`, c]));
  const gesehen = new Set();
  let neu = 0, ergaenzt = 0, andererTyp = 0, ohneNr = 0;
  S.gruppen = S.gruppen || {};
  rows.forEach(r => {
    const g = parseInt(r['GRUPPE.NUMMER'],10) || 7;
    if(!GRUPPEN[g] && r['GRUPPE.NAME'] && !S.gruppen[g]) S.gruppen[g] = r['GRUPPE.NAME']; // Gruppen 1 bis 7 heißen fest
    const name = r['TYP.NAME'] || r['GRUPPE.NAME'] || 'Komponente';
    const code = ((r['TYP.HERSTELLER']+' '+r['TYP.MODELL']).match(/\[([VHJZ])\]/)||[])[1] || '';
    let t = S.typen.find(x => tname(x)===name && (x.code||'')===code);
    if(!t){
      const cl = S.checklisten.find(c => name.toLowerCase().startsWith(c.name.toLowerCase())) || by(S.checklisten,'cl-sonst') || S.checklisten[0];
      t = {id:'t'+uid(), gruppe:g, name, code, intervall: code ? CODES[code][1] : 12, checklisteId:cl.id};
      if(/rauchmelder/i.test(name)) t.ersatzJahre = 8;
      S.typen.push(t);
    }
    const hm = [r['TYP.HERSTELLER'], r['TYP.MODELL']].filter(x => x && !/^\[.\]$/.test(x)).join(' | ');
    const nr = parseInt(r['NUMMER'],10), sub = parseInt(r['SUB-NUMMER'],10)||0, letzte = toIso(r['LETZTE_PRÜFUNG']);
    if(!nr){ ohneNr++; return; }
    const key = `${g}.${nr}.${sub}`, sn = String(r['SERIENNUMMER']||'').trim();
    // Erst über die Seriennummer zuordnen (übersteht Umnummerieren), dann über die Nummer
    const alt = (sn && [...da.values()].find(c => c.sn && c.sn===sn)) || da.get(key); gesehen.add(alt ? `${alt.gruppe}.${alt.nr}.${alt.sub||0}` : key);
    if(alt && alt.typId!==t.id && tname(typOf(alt)).toLowerCase()!==name.toLowerCase()){ andererTyp++; return; } // anderer Typ: nichts übernehmen, nur melden
    if(alt){ const vor = JSON.stringify([alt.standort, alt.sn, alt.baujahr, alt.letzte]);
      if(!alt.standort) alt.standort = r['STANDORT'] || hm;
      if(!alt.sn && r['SERIENNUMMER']) alt.sn = r['SERIENNUMMER'];
      if(!alt.baujahr && r['BAUJAHR']) alt.baujahr = r['BAUJAHR'];
      if(letzte && (!alt.letzte || letzte > alt.letzte)) alt.letzte = letzte;
      if(JSON.stringify([alt.standort, alt.sn, alt.baujahr, alt.letzte])!==vor) ergaenzt++;
      return; }
    neu++;
    const c = {id:'c'+uid(), anlageId:aid, gruppe:g, nr, sub, typId:t.id, standort:r['STANDORT'] || hm, sn:r['SERIENNUMMER']||'', baujahr:r['BAUJAHR']||'', letzte};
    S.komponenten.push(c); da.set(key, c);
  });
  const fehlen = [...da.keys()].filter(k => !gesehen.has(k)).length;
  return {neu, ergaenzt, andererTyp, fehlen, ohneNr};
}
/* Vorführdaten: echte Komponenten aus Foxtag, Kunden, Objekte und Adressen erfunden, Kartenpunkte um einige km verschoben */
