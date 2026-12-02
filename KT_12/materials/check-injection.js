// C12 Ex1 — ETTE ANTUD proovijooks.  node check-injection.js
import { createHash } from 'node:crypto';
import { start, vulnerableApp, makeData } from './vulnerable-server.js';
import * as S from '../security/injection.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

// ★ Otsused on siin SÕRMEJÄLJENA, mitte kirjas: see fail on sul käes, ja
//   otsus on sinu teha. Vale lahtri korral ütleb kontroll, MIS lahter.
const fingerprint = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
const cellOk = (label, key, value, expected) => {
  if (fingerprint(`${key}:${value}`) === expected) ok++;
  else broken.push(`${label} ${key}: ${JSON.stringify(value)} ei pea paika`);
};
// ★ Tunnus tekstis: kas mõni sõna (või tema algus) või üksik märk klapib.
const stemOk = (label, key, text, expected) => {
  const tokens = String(text ?? '').toLowerCase().match(/\p{L}+|[^\p{L}\s]/gu) ?? [];
  const hit = tokens.some((w) => [...w].some((_, i) =>
    fingerprint(`${key}:${w.slice(0, i + 1)}`) === expected));
  if (hit) ok++;
  else broken.push(`${label} ${key}: ${JSON.stringify(text)} ei pea paika`);
};

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. RÜNNAKUPIND: PILETIKASSA ENDA SISENDIKOHAD ──────────────────────
// ★ Marsruudid loeb kontroll HAAVATAVAST serverist endast, ja „unustatud“
//   MÕÕDETAKSE: igast kohast saadetakse sisse märgend ja vaadatakse, kas ta
//   jõudis muutmata vastusesse või serveri andmetesse.
const routesOf = (app) => ((app._router ?? app.router)?.stack ?? [])
  .filter((layer) => layer.route)
  .flatMap((layer) => Object.keys(layer.route.methods)
    .map((m) => `${m.toUpperCase()} ${layer.route.path}`));
const ROUTES = routesOf(vulnerableApp(makeData()));
const SOURCES = ['query', 'body', 'cookie', 'stored row'];

const server = await start();
const reachesUnchanged = async (point, i) => {
  const probe = `<i>p${i}</i>`;
  const [method, path] = point.route.split(' ');
  let url = server.vulnerable + path;
  const init = { method, headers: { cookie: 'session=s-mari' } };
  if (point.from === 'query') {
    url += `?${encodeURIComponent(point.name)}=${encodeURIComponent(probe)}`;
  }
  if (point.from === 'body') {
    init.headers['content-type'] = 'application/json';
    init.body = JSON.stringify({ [point.name]: probe });
  }
  if (point.from === 'cookie') init.headers.cookie = `${point.name}=${probe}`;
  if (point.from === 'stored row') server.data[point.name]?.push(probe);
  const text = await (await fetch(url, init)).text();
  return text.includes(probe)
    || (point.from !== 'stored row' && JSON.stringify(server.data).includes(probe));
};

const points = S.INPUTS.filter((x) => ROUTES.includes(x.route) && SOURCES.includes(x.from));
const measured = [];
for (const [i, x] of points.entries()) {
  measured.push({ ...x, reaches: await reachesUnchanged(x, i) });
}
await server.close();
console.log(`   rünnakupind: ${S.INPUTS.length} kohta, mõõdetult unustatud`
            + ` ${measured.filter((x) => x.reaches).length}`);

on('★ iga rida on haavatava serveri PÄRIS marsruut',
   S.INPUTS.filter((x) => !ROUTES.includes(x.route)).map((x) => x.route), []);
on('★ allikas on query, body, cookie või stored row',
   S.INPUTS.filter((x) => !SOURCES.includes(x.from)).map((x) => x.from), []);
cellOk('★★ marsruudid, mis väljast midagi loevad,', 'routes',
       [...new Set(S.INPUTS.map((x) => x.route))].sort().join(','), '1bc103e747e9');
cellOk('★★ sisendikohad', 'points',
       S.INPUTS.map((x) => `${x.route} ${x.from} ${x.name}`).sort().join('|'), '8da3fe9374b2');
on('★★★ „unustatud“ on MÕÕDETUD, mitte arvatud — sinu märge klapib serveriga',
   measured.filter((x) => x.forgotten !== x.reaches)
     .map((x) => `${x.route} ${x.from} ${x.name}: mõõdetud `
       + (x.reaches ? 'jõudis muutmata' : 'ei jõudnud')),
   []);
on('★★ ja MEIE OMA ANDMEBAAS on nende hulgas',
   measured.some((x) => x.from === 'stored row' && x.forgotten && x.reaches), true);

cellOk('★★ usaldusväärsus, allikas', 'constant in code',
       String(S.isTrusted('constant in code')), 'f80863b76579');
on('★★ andmebaasist loetu EI OLE usaldusväärne',
   S.isTrusted('our database'), false);
cellOk('★ usaldusväärsus, allikas', 'API response',
       String(S.isTrusted('API response')), 'f6455d313afe');

// ── 2. SQL-i SÜSTIMINE ──────────────────────────────────────────────────
on('★ katseid on neli', S.ATTEMPTS.length, 4);
on("★ loengu 9 katse „' OR '1'='1“ ei ole nende hulgas — ta on loengus juba näidatud",
   S.ATTEMPTS.some((k) => k.input.includes("'1'='1")), false);
on('★★ kommentaar lõikab lause ülejäänud tingimuse ära',
   S.ATTEMPTS.some((k) => k.what_it_does.includes('kommentaar')), true);
// ★★ Neli katset kasutavad parseri ERI omadusi. Kaks neist on siin tunnusena
//    katsete SISENDITES — ja ainult sõrmejäljena.
const attemptInputs = S.ATTEMPTS.map((k) => k.input).join(' ');
stemOk('★★ ATTEMPTS sisendid', 'tunnus A', attemptInputs, '7193d31af640');
stemOk('★★ ATTEMPTS sisendid', 'tunnus B', attemptInputs, '2dc62f4efd6d');

// ── 3. ★★ MIS EI OLE PARAMETRISEERITAV ──────────────────────────────────
const ALLOWED = ['start', 'name', 'price'];
on('★ lubatud väärtus läbib', S.fromWhitelist('price', ALLOWED, 'start'), 'price');
on('★★ tundmatu asendatakse vaikeväärtusega, MITTE ei põgendata',
   S.fromWhitelist('password_hash', ALLOWED, 'start'), 'start');
on('★★ ka süstimiskatse asendatakse',
   S.fromWhitelist('price; DROP TABLE ticket', ALLOWED, 'start'), 'start');
on('★ tühi väärtus samuti', S.fromWhitelist('', ALLOWED, 'start'), 'start');

// ── 4. ★★ KÄSU SÜSTIMINE ON HULLEM ──────────────────────────────────────
on('★ metamärke on vähemalt kümme', S.SHELL_METACHARS.length >= 10, true);
on('★★ semikoolon vajab shelli', S.needsShell('convert a.png; rm -rf /'), true);
on('★★ toru samuti', S.needsShell('cat fail | mail kuri@ex.ee'), true);
on('★★ käsuasendus samuti', S.needsShell('echo $(whoami)'), true);
on('★ tavaline failinimi ei vaja', S.needsShell('pilt-2026.png'), false);
on('★★ reavahetus on ka metamärk', S.needsShell('a\nb'), true);

// ── 5. ★★ ÜKS MUSTER, MITTE VIIS ERI VIGA ───────────────────────────────
on('★ perekonnas on kuus liiget', S.FAMILY.length, 6);
on('★★ igal on OMA parser ja OMA fix',
   S.FAMILY.every((p) => p.parser && p.fix), true);
on('★ SQL -> parameetriseeritud päring',
   S.fix('SQL').includes('parameetriseeritud'), true);
on('★ shell -> execFile', S.fix('shell').includes('execFile'), true);
on('★★ HTML -> textContent, mitte innerHTML',
   S.fix('HTML').includes('textContent'), true);
on('★★ ka LOGIRIDA on selles peres',
   S.FAMILY.some((p) => p.where === 'logLine'), true);
on('★ tundmatu koht -> null', S.fix('midagi muud'), null);

// ── 6. OWASP TOP 10:2025 ────────────────────────────────────────────────
on('★ nimekiri on täies pikkuses', S.OWASP.length, 10);
on('★★ ESIKOHAL EI OLE süstimine, vaid katkine ligipääsu kontroll',
   S.OWASP[0].name.startsWith('katkine ligipääsu kontroll'), true);
on('   ja tema koht kursusel on C11 Ex5', S.OWASP[0].where, 'C11 Ex5');
on('★ vale seadistus on teine, süstimine viies (Top 10:2025)',
   [S.OWASP[1].name.startsWith('vale seadistus'), S.OWASP[4].name.startsWith('süstimine')],
   [true, true]);
on('★★★ ja MITTE ÜKSKI rida ei ole kursusel katmata', S.uncovered(), []);
on('★ uncovered() leiab katmata rea, kui ta on',
   S.uncovered([{ nr: 1, name: 'x', where: null }]), [1]);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
