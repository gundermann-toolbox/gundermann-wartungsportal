
const KEY = 'gm-wartung-proto-v2';
const TODAY = new Date(); TODAY.setHours(0,0,0,0);
const pad = n => String(n).padStart(2,'0');
const iso = d => d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate());
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y,m-1,d); };
const daysAgo = n => { const d = new Date(TODAY); d.setDate(d.getDate()-n); return iso(d); };
const addMonths = (s,m) => { const d = parse(s); d.setMonth(d.getMonth()+m); return iso(d); };
const fmt = s => s ? s.split('-').reverse().join('.') : '–';
const diffDays = s => Math.round((parse(s)-TODAY)/864e5);
const h = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2,9);
const num = v => parseFloat(String(v).replace(/\./g,'').replace(',','.'));
/* Messwert vom Handy: Punkt und Komma sind beide Dezimaltrenner („1.8“ = „1,8“ = 1,8) */
const messNum = v => { const t = String(v).trim().replace(/\s/g,'');
  // „1.200“ oder „1.234,5“ = Tausenderpunkt; sonst sind Punkt und Komma Dezimaltrenner
  if(/^[1-9]\d{0,2}(\.\d{3})+(,\d+)?$/.test(t)) return parseFloat(t.replace(/\./g,'').replace(',','.'));
  return parseFloat(t.replace(',','.')); };
const nowTime = () => { const d = new Date(); return pad(d.getHours())+':'+pad(d.getMinutes()); };

const GRUPPEN = {1:'Zentrale Lüftungsanlage', 2:'Dezentrale Lüftungsanlage', 3:'Klima', 4:'Brandschutz', 5:'Rauchmelder', 6:'Schaltschrank', 7:'Sonstige'};
const CODES = {V:['Vierteljährlich',3], H:['Halbjährlich',6], J:['Jährlich',12], Z:['Alle 2 Jahre',24]};
const FELDTYPEN = {ueberschrift:'Überschrift', ionv:'i.O. | n.i.O. | n.v.', ion:'i.O. | n.i.O.', janein:'Ja | Nein', janeinnv:'Ja | Nein | n.v.', checkbox:'Checkbox', text:'Text', wert:'Zahl / Messwert'};
/* Checklisten 1:1 aus Foxtag (Wartungsanwendung „Wartung“), Stand 02.11.2026. cl-vor/cl-nach gelten für den ganzen Auftrag. */
