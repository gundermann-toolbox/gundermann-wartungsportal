const STATUS = [['planung','In Planung'],['geplant','Geplant'],['laeuft','Auftrag läuft'],['erledigt','Erledigt']];
const statusLabel = s => (STATUS.find(x => x[0]===s)||[])[1] || s;
const statusPill = s => pill({planung:'',geplant:'acc',laeuft:'warn',erledigt:'ok'}[s], statusLabel(s));
const SCHWERE = ['Hinweis','Mangel','Schwerwiegend'];
const ROLLEN = {admin:'Administrator', buero:'Büro', techniker:'Techniker'};

/* Ortskoordinaten (ungefähr) für die Karte. In der echten Version kommen die Koordinaten aus der Adresse. */
const TOWNS = {
  'hauenstein':[49.191,7.857],'pirmasens':[49.201,7.605],'zweibrücken':[49.247,7.369],'kaiserslautern':[49.444,7.769],'landau':[49.198,8.117],'landau in der pfalz':[49.198,8.117],
  'annweiler':[49.203,7.966],'annweiler am trifels':[49.203,7.966],'dahn':[49.149,7.778],'rodalben':[49.241,7.642],'landstuhl':[49.413,7.571],'kusel':[49.537,7.398],'homburg':[49.327,7.338],
  'saarbrücken':[49.234,6.995],'st. ingbert':[49.277,7.116],'neunkirchen':[49.346,7.180],'ludwigshafen':[49.477,8.445],'ludwigshafen am rhein':[49.477,8.445],'mannheim':[49.488,8.466],
  'frankenthal':[49.534,8.354],'speyer':[49.317,8.431],'neustadt':[49.350,8.138],'neustadt an der weinstraße':[49.350,8.138],'bad dürkheim':[49.461,8.172],'grünstadt':[49.563,8.168],
  'haßloch':[49.363,8.258],'germersheim':[49.214,8.366],'wörth':[49.050,8.258],'wörth am rhein':[49.050,8.258],'kandel':[49.083,8.196],'bad bergzabern':[49.103,8.000],'herxheim':[49.146,8.219],
  'edenkoben':[49.284,8.127],'schifferstadt':[49.385,8.375],'limburgerhof':[49.422,8.392],'worms':[49.632,8.359],'alzey':[49.746,8.116],'bad kreuznach':[49.845,7.867],'karlsruhe':[49.007,8.404],
  'rastatt':[48.858,8.204],'baden-baden':[48.761,8.240],'bühl':[48.695,8.135],'bühlertal':[48.686,8.183],'gaggenau':[48.804,8.320],'ettlingen':[48.941,8.407],'bruchsal':[49.124,8.598],
  'heidelberg':[49.398,8.672],'hockenheim':[49.322,8.548],'schwetzingen':[49.383,8.572],'weinheim':[49.549,8.672],'kleinfischlingen':[49.286,8.181],'maxdorf':[49.488,8.290],'lambrecht':[49.370,8.073],
  'ramstein-miesenbach':[49.447,7.555],'waldfischbach-burgalben':[49.284,7.656],'thaleischweiler-fröschen':[49.265,7.583],'münchweiler an der rodalb':[49.219,7.700],'hinterweidenthal':[49.198,7.756],
  'wilgartswiesen':[49.208,7.876],'busenberg':[49.130,7.829],'schwanheim':[49.163,7.896],'lemberg':[49.172,7.657],'bundenthal':[49.096,7.807],'eppenbrunn':[49.116,7.565],'contwig':[49.249,7.433],
  'offenbach an der queich':[49.196,8.198],'bellheim':[49.198,8.279],'rülzheim':[49.153,8.294],'jockgrim':[49.093,8.276],'hagenbach':[49.018,8.251],'böhl-iggelheim':[49.379,8.307],
  'mutterstadt':[49.441,8.358],'otterberg':[49.503,7.770],'enkenbach-alsenborn':[49.484,7.903],'hochspeyer':[49.442,7.896],'trippstadt':[49.360,7.773],'walldorf':[49.306,8.645],'sinsheim':[49.253,8.879],
  'östringen':[49.219,8.709],'bad schönborn':[49.205,8.648],'leimen':[49.348,8.691]
};
const PLZ3 = {'661':[49.24,7.00],'663':[49.28,7.12],'664':[49.32,7.32],'665':[49.34,7.18],'668':[49.45,7.50],'669':[49.17,7.65],'670':[49.48,8.42],'671':[49.40,8.36],'672':[49.55,8.25],
  '673':[49.32,8.40],'674':[49.33,8.15],'675':[49.64,8.33],'676':[49.44,7.77],'677':[49.48,7.86],'678':[49.62,7.85],'681':[49.49,8.47],'682':[49.48,8.52],'688':[49.32,8.55],'691':[49.40,8.68],
  '694':[49.55,8.67],'761':[49.01,8.40],'762':[49.00,8.45],'763':[48.85,8.30],'764':[48.86,8.20],'765':[48.76,8.24],'766':[49.12,8.60],'767':[49.13,8.30],'768':[49.17,8.05],'778':[48.69,8.14]};
const MAP_REF = ['hauenstein','pirmasens','kaiserslautern','landau','zweibrücken','ludwigshafen','neustadt','speyer','karlsruhe','baden-baden','frankenthal','germersheim','bad bergzabern','dahn','worms','homburg','mannheim'];

/* Team: Marcel Schulz darf Büro und App, Kevin Jacky prüft in der App */
const TEAM = [
  {id:'u-ms', name:'Marcel Schulz', email:'', rolle:'admin', web:true, app:true},
  {id:'u-kj', name:'Kevin Jacky', email:'', rolle:'techniker', web:false, app:true},
  {id:'u8', name:'Büro', email:'buero@firma.de', rolle:'buero', web:true, app:false}
];

