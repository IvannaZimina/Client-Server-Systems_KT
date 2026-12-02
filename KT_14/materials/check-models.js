// C14 Ex1 — ETTE ANTUD proovijooks.  node check-models.js
//
// ★★ SIIN MÕÕDETAKSE PÕRANDAT: kohalik edasi-tagasi käik ja siis füüsika
//    poolt lubatud miinimum kolme piirkonnani. Vahe ON kogu piirkonnavalik.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import * as M from '../cloud/models.js';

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
const watchdog = setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`); process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ JAGATUD VASTUTUS ─────────────────────────────────────────────
on('★ kihte on kaheksa, alt üles', M.LAYERS.length, 8);
on('★★ IaaS-il haldad sa viit kihti', M.yourLayers('iaas'), 5);
on('★★ PaaS-il kolme', M.yourLayers('paas'), 3);
on('★★★ ja SaaS-il ainult kahte', M.yourLayers('saas'), 2);
on('★ operatsioonisüsteem on PaaS-il pakkuja oma',
   M.whoManages('paas', 'operating system'), 'provider');
on('★ ja IaaS-il sinu oma', M.whoManages('iaas', 'operating system'), 'you');

const always = Object.keys(M.MODELS).every((m) =>
  M.ALWAYS_YOURS.every((k) => M.whoManages(m, k) === 'you'));
console.log(`   sinu kihte: IaaS ${M.yourLayers('iaas')}, PaaS ${M.yourLayers('paas')}, ` +
            `FaaS ${M.yourLayers('faas')}, SaaS ${M.yourLayers('saas')} — ` +
            `ANDMED ja ligipääs sinu omad kõigis: ${always ? 'JAH' : 'EI'}`);
on('★★★ ANDMED ja ligipääs on SINU omad kõigis neljas mudelis', always, true);
on('★★ PaaS ja FaaS haldavad SAMU kihte', M.yourLayers('paas'), M.yourLayers('faas'));
on('★★★ vahe on elueas ja arves', M.PAAS_VS_FAAS.invoice.includes('kutsete'), true);

cellOk('★ mudel, kui rakendusel on', 'persistentConnection',
       M.suitableModel({ persistentConnection: true }), '8a5c240442e3');
on('★ harv kasutus sobib', M.suitableModel({ rareUse: true }), 'faas');
on('★ oma OS nõuab IaaS-i', M.suitableModel({ own_os: true }), 'iaas');
on('★ valmislahendus on SaaS', M.suitableModel({ readyMadeSolution: true }), 'saas');

// ── 2. ★★★ PIIRKOND ON FÜÜSIKA ──────────────────────────────────────────
// ★ Kõigepealt MÕÕDAME põranda: edasi-tagasi käik ILMA võrguta.
const server = createServer((_p, v) => v.end('ok'));
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;
await fetch(`http://127.0.0.1:${port}/`).then((v) => v.text());   // soojendus
const measurements = [];
for (let i = 0; i < 20; i += 1) {
  const t0 = performance.now();
  await fetch(`http://127.0.0.1:${port}/`).then((v) => v.text());
  measurements.push(performance.now() - t0);
}
server.close();
measurements.sort((a, b) => a - b);
const localRtt = Math.round(measurements[10] * 100) / 100;

const rtt = M.regionRtt();
const dublin = rtt.find((p) => p.code === 'north-europe');
const singapore = rtt.find((p) => p.code === 'southeast-asia');
console.log(`   MÕÕDETUD kohalik edasi-tagasi: ${localRtt} ms  |  ` +
            `FÜÜSIKA miinimum Dublinini ${dublin.rttMs} ms, ` +
            `Singapurini ${singapore.rttMs} ms`);
console.log(`   ★ Dublin on kohalikust vähemalt ` +
            `${Math.round(dublin.rttMs / Math.max(localRtt, 0.01))} korda kaugemal — ` +
            `ja seda ei vii alla ükski vahemälu`);
on('★ kohalik käik on alla kümne millisekundi', localRtt < 10, true);
on('★★★ Dublini füüsikaline põrand on 20 ms', dublin.rttMs, 20);
on('★★ Singapuri oma 92,7 ms', singapore.rttMs, 92.7);
on('★★ ja lähim piirkond on Rootsi', rtt[0].code, 'sweden-central');
on('★ järjestus tuleb vahemaast', rtt.map((p) => p.km),
   [...rtt.map((p) => p.km)].sort((a, b) => a - b));

// ── 3. TSOON EI OLE PIIRKOND ────────────────────────────────────────────
stemOk('★★ mille rikke eest kaitseb', 'zone', M.TIERS?.zone?.protects, '0009f1a84583');
stemOk('★★ mille rikke eest kaitseb', 'region', M.TIERS?.region?.protects, '9aea29d19f9c');
on('★★★ ja kolm tsooni EI OLE katastroofitaluvus',
   M.ZONE_LIMIT.includes('mitte piirkonna eest'), true);

// ── 4. ★★ ANDMETE ASUKOHT ───────────────────────────────────────────────
on('★ Dublin on EL-is', M.isInEurope('north-europe'), true);
on('★★★ Virginia ei ole', M.isInEurope('east-us'), false);
on('★ tundmatu piirkond VISKAB',
   (() => { try { M.isInEurope('moon-base'); return 'passed'; }
            catch (e) { return e.constructor.name; } })(), 'RangeError');

const withPersonalData = M.pickRegion({ personalData: true });
const without = M.pickRegion({ personalData: false });
console.log(`   valikus: isikuandmetega ${withPersonalData.inChoice} piirkonda, ` +
            `ilma nendeta ${without.inChoice}`);
on('★★★ isikuandmetega valitakse lähim EL-i piirkond', withPersonalData.code, 'sweden-central');
on('★ ja ilma nendeta lähim üldse', without.code, 'sweden-central');
// ★★★ SIIN LÄHEB VAHE VÄLJA: vastus on MÕLEMAL sama, aga valik ei ole.
//     Kontroll, mis vaatab ainult võitjat, ei näeks filtri kadumist üldse.
on('★★★ isikuandmetega jäävad valikusse ainult EL-i piirkonnad',
   withPersonalData.inChoice, 3);
on('★★ ilma nendeta on valikus kõik viis', without.inChoice, 5);
on('★★ varukoopia on SAMA juriidiline küsimus',
   M.BACKUP_RULE.includes('sama juriidiline'), true);

clearTimeout(watchdog);
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
