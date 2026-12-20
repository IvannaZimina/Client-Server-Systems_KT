// C16 Ex2 — ETTE ANTUD proovijooks.  node check-metrics.js
//
// ★★ MÕÕDIKUD MÕÕDETAKSE PÄRIS SERVERI PEALT: sada päringut, millest osa
//    on aeglased ja osa kukub. Keskmine ja p95 tulevad SAMADEST arvudest.
import { createServer } from 'node:http';
import { createHash } from 'node:crypto';
import * as M from '../runtime/metrics.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

// ★ Otsus on siin SÕRMEJÄLJENA, mitte kirjas: see fail on sul käes, ja
//   otsus on sinu teha. Vale lahtri korral ütleb kontroll, MIS lahter.
const cellFp = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
const cellOk = (label, key, value, expected) => {
  if (cellFp(`${key}:${value}`) === expected) ok++;
  else broken.push(`${label} ${key}: ${JSON.stringify(value)} ei pea paika`);
};

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 90000);
const watchdog = setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`); process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ PÄRIS MÕÕTMINE: SADA PÄRINGUT ────────────────────────────────
// ★ Server on tahtlikult ebaühtlane: iga kahekümnes päring läheb aeglasele
//   teele ja iga kahekümne viies kukub. Täpselt nagu päris sõltuvus.
let nr = 0;
const server = createServer(async (p, v) => {
  nr += 1;
  if (nr % 25 === 0) { v.statusCode = 500; v.end('err'); return; }
  if (nr % 20 === 0) await new Promise((r) => setTimeout(r, 120));
  v.end('ok');
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

const metrics = M.makeMetrics();
for (let i = 0; i < 100; i += 1) {
  const t0 = performance.now();
  const response = await fetch(`http://127.0.0.1:${port}/`);
  await response.text();
  metrics.add({ durationMs: performance.now() - t0, err: response.status >= 500 });
}
server.close();

const k = metrics.summary();
console.log(`   MÕÕDETUD 100 päringut: keskmine ${k.average} ms, ` +
            `p50 ${k.p50} ms, p95 ${k.p95} ms, p99 ${k.p99} ms, maks ${k.max} ms`);
console.log(`   ★ p99 on keskmisest ${Math.round(k.p99 / Math.max(k.average, 1))} ` +
            `korda suurem, p95 aga ainult ` +
            `${Math.round((k.p95 / Math.max(k.average, 1)) * 10) / 10} korda`);
on('★ kõik sada päringut said mõõdetud', k.requests, 100);
on('★★ neli päringut kukkus (iga 25.)', k.errorCount, 4);
on('★★ veamäär on neli protsenti', k.errorRatePercent, 4);
on('★★★ p99 näitab saba: ta on keskmisest kordades suurem',
   k.p99 > k.average * 5, true);
// ★★★ SELLE MÕÕTMISE TÄHTSAIM VÄIDE ON ALLPOOL, MUDELI PEAL — mitte siin.
//     Elavast mõõtmisest arvutatud p95/p99 suhe on väide MASINA kohta:
//     hõivatud masinal aeglustuvad ka KIIRED päringud, p95 tõuseb ja jooks
//     läheb punaseks ilma et tudengi koodis midagi viga oleks. MÕÕDETUD
//     2026-09-09: vaiksel masinal 197 ja 202 ms, kuue deki ehitamise ajal
//     KUKKUS. Number, mis sõltub sellest, mis mujal masinas toimub, ei ole
//     ülesande tulemus.
on('★★ ja p99 on p95-st suurem', k.p99 > k.p95, true);
on('★ p50 on väike', k.p50 < 50, true);

// ★★ Ja siin on sama asi puhtal mudelil, et arv oleks nähtav.
const small = M.makeMetrics();
[10, 10, 10, 10, 10, 10, 10, 10, 10, 2000].forEach((ms) => small.add({ durationMs: ms }));
const v = small.summary();
console.log(`   üheksa kiiret ja üks aeglane: keskmine ${v.average} ms, ` +
            `p50 ${v.p50} ms, p99 ${v.p99} ms`);
on('★★★ keskmine on 209 ms — mida ükski kasutaja EI KOGENUD', v.average, 209);
on('★★ p50 on 10 ms', v.p50, 10);
on('★★★ p99 on 2000 ms', v.p99, 2000);

// ★★★ JA SIIN ON SEE, MIDA ELAV MÕÕTMINE EI SAA LUBADA: aeglasi on TÄPSELT
//     5%, seega p95 seisab veel KIIRES osas ja saba jääb tal TAHA. Sama
//     ütleb `percentile.js` oma päises. Kahekümne mõõtmise juures:
//         p95 = ceil(0,95 × 20) − 1 = koht 18  ->  10 ms
//         p99 = ceil(0,99 × 20) − 1 = koht 19  ->  2000 ms
const fiveHundred = M.makeMetrics();
[...Array(19)].forEach(() => fiveHundred.add({ durationMs: 10 }));
fiveHundred.add({ durationMs: 2000 });
const w = fiveHundred.summary();
console.log(`   19 kiiret ja 1 aeglane (5%): p95 ${w.p95} ms, p99 ${w.p99} ms`);
on('★★★ p95 seisab veel KIIRES osas, kui aeglasi on täpselt 5%', w.p95, 10);
on('★★★ p99 näeb sedasama saba', w.p99, 2000);
on('★★ seega p95 on kordades väiksem kui p99', w.p95 < w.p99 / 10, true);

// ── 2. ★★ HOIATUS KÄIB MÄÄRA PEALE ──────────────────────────────────────
const calm = { requests: 500, errorRatePercent: 1, p95: 180 };
const brokenOne = { requests: 500, errorRatePercent: 12, p95: 180 };
const slow = { requests: 500, errorRatePercent: 1, p95: 900 };
const quiet = { requests: 3, errorRatePercent: 33, p95: 900 };

on('★ rahulik olek ei hoiata', M.shouldAlert(calm).warnOn, false);
on('★★★ kõrge veamäär hoiatab', M.shouldAlert(brokenOne).warnOn, true);
on('   ja põhjus ütleb arvu', M.shouldAlert(brokenOne).reason.includes('12%'), true);
cellOk('★★ kas hoiatab', 'p95 900, veamäär 1%', String(M.shouldAlert(slow).warnOn),
       '53ef1130e959');
console.log(`   kolm päringut, neist üks katki: ${M.shouldAlert(quiet).reason}`);
on('★★★ KOLM päringut ei ole signaal, vaid müra', M.shouldAlert(quiet).warnOn, false);
on('★★ neli kuldset signaali on kirjas', M.FOUR_SIGNALS.length, 4);
on('★★★ ja küllastus on nende hulgas', M.FOUR_SIGNALS.includes('saturation'), true);

// ── 3. ★★★ VEARAPORT RÜHMITAB ───────────────────────────────────────────
const sent = [];
const reporter = M.makeErrorReporter({ send: (x) => sent.push(x),
                                      limitPerMinute: 3 });

for (let i = 1; i <= 100; i += 1) {
  const err = new Error(`Ostu ${4700 + i} ei leitud`);
  err.name = 'NotFoundError';
  err.where = 'orderRepo.findById';
  reporter.report(err, { requestId: `r-${i}`, route: '/api/orders/:id' });
}
const secondError = new Error('Andmebaasi ühendus katkes');
secondError.name = 'DbError';
reporter.report(secondError, { requestId: 'r-x' });

console.log(`   sada veateadet ERINEVATE id-dega: rühmi ${reporter.groupCount()}, ` +
            `välja saadetud ${reporter.sent()} teadet`);
on('★★★ sada erinevat sõnumit rühmitub KAHEKS', reporter.groupCount(), 2);
on('★★★ ja välja läks neli teadet, mitte sada üks', reporter.sent(), 4);
on('★★ kordi loetakse ikka kokku',
   reporter.times(M.fingerprint({ name: 'NotFoundError', message: 'Ostu 1 ei leitud',
                             where: 'orderRepo.findById' })), 100);

on('★★★ sõrmejälg EI SISALDA muutuvat id-d',
   M.fingerprint({ name: 'E', message: 'Ostu 4711 ei leitud' }),
   M.fingerprint({ name: 'E', message: 'Ostu 4712 ei leitud' }));
on('★★ ka räsi asendatakse',
   M.fingerprint({ name: 'E', message: 'seanss a1b2c3d4e5 aegus' }),
   M.fingerprint({ name: 'E', message: 'seanss ff00aa11bb aegus' }));
on('★★★ aga ERI viga jääb eraldi',
   M.fingerprint({ name: 'DbError', message: 'x' }) === M.fingerprint({ name: 'E', message: 'x' }),
   false);

const context = M.cleanContext({ requestId: 'r-1', route: '/api/orders',
                                   userId: 42, email: 'mari@piletikassa.ee',
                                   password: 'x' });
console.log(`   vearaporti kontekst: ${JSON.stringify(context)}`);
on('★★★ kontekstis ei ole e-posti ega parooli',
   Object.keys(context).sort(), ['requestId', 'route', 'userId']);
on('★★ aga päringu id on — ilma temata ei leia sa logiridu (Ex1)',
   'requestId' in context, true);

clearTimeout(watchdog);
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
