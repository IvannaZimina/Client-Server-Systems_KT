// C12 Ex3 — ETTE ANTUD proovijooks.  node check-csrf.js
import { createHash } from 'node:crypto';
import net from 'node:net';
import { start } from './vulnerable-server.js';
import * as C from '../security/csrf.js';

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

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ PÄRIS CSRF KAHE SERVERI VASTU ────────────────────────────────
const s = await start();
const COOKIE = 'session=s-mari';

// Ründaja leht saadab POST-i OHVRI küpsisega, aga ILMA CSRF-märgita.
const attack = async (base) => {
  const v = await fetch(`${base}/api/orders`, {
    method: 'POST',
    headers: { 'content-type': 'application/json', cookie: COOKIE,
               origin: 'https://kuri.ee' },
    body: JSON.stringify({ seatId: 42 }),
  });
  return v.status;
};
const vStatus = await attack(s.vulnerable);
const fStatus = await attack(s.fixed);
console.log(`   võõralt saidilt POST: haavatav ${vStatus}, parandatud ${fStatus}`);
on('★★★ HAAVATAV server tegi ostu ära — ainus tõend oli küpsis', vStatus, 201);
on('★★★ PARANDATUD keeldus: CSRF-märk puudub', fStatus, 403);

// Aus klient küsib märgi ja saab läbi.
const token = (await (await fetch(`${s.fixed}/api/csrf`,
  { headers: { cookie: COOKIE } })).json()).token;
const honest = await fetch(`${s.fixed}/api/orders`, {
  method: 'POST',
  headers: { 'content-type': 'application/json', cookie: COOKIE, 'x-csrf-token': token },
  body: JSON.stringify({ seatId: 43 }),
});
on('★★ aus klient MÄRGIGA saab läbi', honest.status, 201);
on('★★ ja ründaja ei saa märki, sest ta ei saa meie lehte lugeda',
   (await fetch(`${s.fixed}/api/csrf`)).status, 401);

// ── 2. ★★ SameSite AUK ──────────────────────────────────────────────────
const SAME_SITE_FP = { Strict: '875c9381563f', Lax: '4acfc10980ca', None: 'b1d27bbda9c1' };
for (const sameSite of ['Strict', 'Lax']) {
  cellOk('★ kas SameSite piisab', `POST, ${sameSite}`,
         String(C.sameSiteEnough({ method: 'POST', sameSite }).enough), SAME_SITE_FP[sameSite]);
}
on('★★★ AGA Lax EI KATA GET-i — ja see on auk, mida enamik ei tea',
   C.sameSiteEnough({ method: 'GET', sameSite: 'Lax' }).enough, false);
on('   ja põhjendus ütleb, et GET ei tohi olekut muuta',
   C.sameSiteEnough({ method: 'GET', sameSite: 'Lax' }).reason.includes('GET ei tohi'), true);
cellOk('★ kas SameSite piisab', 'POST, None',
       String(C.sameSiteEnough({ method: 'POST', sameSite: 'None' }).enough), SAME_SITE_FP.None);

// ── 3. SALADUS VAHETUB, MÄRK JÄÄB SESSIOONIGA SEOTUKS ───────────────────
// ★ Märk ise on ette antud (materials/csrf-token.js). Kontrollitakse
//   järgmist kihti: saladuse vahetust.
const DAY = 24 * 3600_000;
let clock = 1_800_000_000_000;
const ring = C.makeSecretRing({ periodMs: DAY, now: () => clock });
const before = ring.makeToken('s-mari');
on('★ oma märk klapib', ring.checkToken(before, 's-mari'), true);
on('★★★ TEISE sessiooni märk EI KLAPI — ründaja oma märk on kasutu',
   ring.checkToken(before, 's-jaan'), false);
on('★ prügi ei klapi', ring.checkToken('x', 's-mari'), false);
clock += DAY;
const after = ring.makeToken('s-mari');
on('★★ pärast vahetust kehtib eelmise saladuse märk veel ühe perioodi',
   [ring.checkToken(before, 's-mari'), ring.checkToken(after, 's-mari')], [true, true]);
clock += DAY;
on('★★★ kaks vahetust hiljem vana märk EI KEHTI, eelmise perioodi oma kehtib',
   [ring.checkToken(before, 's-mari'), ring.checkToken(after, 's-mari')], [false, true]);

on('★ POST vajab märki', C.needsCsrfToken('POST'), true);
on('★ DELETE vajab', C.needsCsrfToken('delete'), true);
on('★★ GET EI vaja — muidu ei saa keegi isegi sisse logida',
   C.needsCsrfToken('GET'), false);
on('★ HEAD ei vaja', C.needsCsrfToken('HEAD'), false);

// ── 4. ★★ KEELU LOEND EI TÖÖTA ──────────────────────────────────────────
on('★ ilmne katse jääb keelu loendi taha', C.denyList('<script>'), false);
on('★★★ aga tõstuvahetus läheb LÄBI', C.denyList('<ScRiPt>'), true);
on('★★★ ja skripti ei olegi vaja', C.denyList('<img src=x onerror=alert(1)>'), true);
on('★★★ ja kodeering samuti', C.denyList('..%2f..%2f'), true);
on('★ möödaminekuid on neli ja igal on põhjus',
   C.BYPASSES.every((m) => m.why.length > 3), true);

// ── 5. VALIDEERIMINE: KUJU, MITTE „KAS SIIN ON MIDAGI HALBA“ ────────────
const SCHEMA = {
  name: { type: 'string', required: true, maxLength: 160 },
  seatCount: { type: 'number', required: true, min: 1, max: 500 },
  sort: { type: 'string', allowed: ['start', 'name', 'price'] },
};
const good = C.validate({ name: '  Sügiskontsert  ', seatCount: '12', sort: 'price' }, SCHEMA);
on('★ korras keha läbib', good.ok, true);
on('★★ ja tuleb PUHASTATUNA tagasi: trimmitud ja arvuks teisendatud',
   good.clean, { name: 'Sügiskontsert', seatCount: 12, sort: 'price' });
on('★ puuduv kohustuslik väli -> viga',
   C.validate({ seatCount: 5 }, SCHEMA).errors[0].includes('name'), true);
on('★ üle piiri arv -> viga', C.validate({ name: 'x', seatCount: 900 }, SCHEMA).ok, false);
on('★ alla piiri arv -> viga', C.validate({ name: 'x', seatCount: 0 }, SCHEMA).ok, false);
on('★ mitte-arv -> viga', C.validate({ name: 'x', seatCount: 'palju' }, SCHEMA).ok, false);
on('★ väljaspool lubatud loendit -> viga',
   C.validate({ name: 'x', seatCount: 5, sort: 'password' }, SCHEMA).ok, false);
on('★★★ TUNDMATU VÄLI visatakse ära, ei anta edasi',
   C.validate({ name: 'x', seatCount: 5, role: 'admin' }, SCHEMA).clean.role, undefined);
on('★ normaliseerimine käib ENNE valideerimist',
   C.NORMALISATION[0].includes('NFC'), true);

// ── 6. ★★ SSRF: KONTROLLITAKSE AADRESSI, MITTE NIME ─────────────────────
// Puuduv funktsioon või erind on üks katkine kontroll, mitte kogu jooksu lõpp.
const tryCall = async (f, ...args) => {
  if (typeof f !== 'function') return 'funktsiooni ei ole eksporditud';
  try { return await f(...args); } catch (e) { return `VIGA: ${e.message}`; }
};

const PRIVATE = ['0.0.0.0', '0.1.2.3', '10.1.2.3', '127.0.0.1', '127.255.0.9',
  '169.254.169.254', '172.16.0.1', '172.31.255.254', '192.168.0.1',
  '::', '::1', 'fc00::1', 'fd12:3456::1', 'fe80::1', 'febf::1',
  '::ffff:127.0.0.1', '::ffff:7f00:1', '::ffff:10.0.0.5', '::ffff:a9fe:a9fe'];
const PUBLIC = ['8.8.8.8', '172.15.255.255', '172.32.0.1', '192.169.0.1',
  '2001:4860:4860::8888', 'fec0::1', '::ffff:8.8.8.8'];
for (const ip of PRIVATE) {
  on(`★★ ${ip} on sisevõrgu aadress`, await tryCall(C.isPrivateAddress, ip), true);
}
for (const ip of PUBLIC) {
  on(`★★ ${ip} EI OLE sisevõrgu aadress`, await tryCall(C.isPrivateAddress, ip), false);
}

// Nimed lahendab siin proovijooksu oma lahendaja: võrku ei minda.
const DNS = {
  'example.com': ['93.184.215.14'],
  'sisene.naide.ee': ['10.0.0.5'],
  'kaks.naide.ee': ['93.184.215.14', '127.0.0.1'],
};
let lookups = 0;
const lookup = async (host) => {
  lookups += 1;
  if (!DNS[host]) throw Object.assign(new Error(`ENOTFOUND ${host}`), { code: 'ENOTFOUND' });
  return DNS[host].map((address) => ({ address, family: net.isIP(address) }));
};
const url = (u) => tryCall(C.isAllowedExternalUrl, u, { lookup });

const outside = await url('https://example.com/pilt.png');
on('★ tavaline väline aadress on lubatud', outside.ok, true);
on('★★★ ja ühendus käib KONTROLLITUD aadressile', outside.address, '93.184.215.14');
lookups = 0;
await url('https://example.com/');
on('★★ nimi lahendatakse ÜKS kord: teist vastust, mis võiks olla sisevõrk, ei küsita',
   lookups, 1);
on('★★★ localhost EI OLE — lahendab operatsioonisüsteem',
   (await tryCall(C.isAllowedExternalUrl, 'http://localhost/admin')).ok, false);
const REFUSED = [
  ['127.0.0.1', 'http://127.0.0.1:3000/'],
  ['pilve metaandmete aadress', 'http://169.254.169.254/latest/meta-data/'],
  ['sisevõrk 10.x', 'http://10.0.0.5/'],
  ['file: skeem', 'file:///etc/passwd'],
  ['0.0.0.0, mis jõuab sama masinani', 'http://0.0.0.0:3000/admin'],
  ['IPv4 IPv6 kujul', 'http://[::ffff:127.0.0.1]:3000/admin'],
  ['127.0.0.1 ühe arvuna', 'http://2130706433/'],
  ['IPv6 loopback', 'http://[::1]:3000/'],
  ['nimi, mis lahendub sisevõrku', 'http://sisene.naide.ee/'],
  ['nimi, mille ÜKS aadress on sisevõrgus', 'http://kaks.naide.ee/'],
  ['nimi, mida ei saa lahendada', 'http://olematu.naide.ee/'],
];
for (const [label, u] of REFUSED) on(`★★★ ${label} EI OLE: ${u}`, (await url(u)).ok, false);

await s.close();
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
