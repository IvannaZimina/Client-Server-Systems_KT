// C16 Ex5 — ETTE ANTUD proovijooks.  node check-load.js
//
// ★★ JOOKSEB PÄRIS MySQL-i vastu (sama konteiner, mis C09) OMAS
//    andmebaasis piletikassa_load: 50 000 rida, sama päring ilma
//    indeksita ja indeksiga.
import mysql from 'mysql2/promise';
import { createHash } from 'node:crypto';
import * as K from '../runtime/load.js';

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

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 240000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// allowPublicKeyRetrieval: ainult oma konteineri jaoks aadressil 127.0.0.1. Värskelt
// käivitatud MySQL kontrollib ilma TLS-ita parooli serveri avaliku võtmega; lipp
// lubab kliendil võtme küsida. Võõra serveri vastu ühenda TLS-iga.
const SETTINGS = { host: '127.0.0.1', port: 3309, user: 'root', password: 'kursus',
                   allowPublicKeyRetrieval: true };
const root = await mysql.createConnection(SETTINGS);
await root.query('DROP DATABASE IF EXISTS piletikassa_load');
await root.query('CREATE DATABASE piletikassa_load');
await root.end();

const conn = await mysql.createConnection({ ...SETTINGS, database: 'piletikassa_load' });
await conn.query(`CREATE TABLE customer (
  id INT UNSIGNED PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(190) NOT NULL,
  name VARCHAR(120) NOT NULL,
  created TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB`);

// ★ 50 000 rida, tuhande kaupa — üks INSERT reaga oleks siin ise koormustest.
const ROWS = 50_000;
for (let start = 0; start < ROWS; start += 1000) {
  const rows = Array.from({ length: 1000 }, (_, i) => [
    `customer${start + i}@piletikassa.ee`, `Klient ${start + i}`]);
  await conn.query('INSERT INTO customer (email, name) VALUES ?', [rows]);
}
const [{ n: rowCount }] = await conn.query('SELECT COUNT(*) AS n FROM customer').then((r) => r[0]);
on('★ tabelis on viiskümmend tuhat rida', Number(rowCount), ROWS);

// ── 1. ★★★ SAMA PÄRING, KAKS AEGA ───────────────────────────────────────
const SEARCHED = 'customer49999@piletikassa.ee';
const medianQueryMs = async (times = 20) => {
  // Esimene päring soojendab puhvri ja seda ei mõõdeta:
  // külm andmebaas mõõdaks ketast, mitte indeksit.
  await conn.query('SELECT id, name FROM customer WHERE email = ?', [SEARCHED]);
  const durations = [];
  for (let i = 0; i < times; i += 1) {
    const t0 = performance.now();
    await conn.query('SELECT id, name FROM customer WHERE email = ?', [SEARCHED]);
    durations.push(performance.now() - t0);
  }
  durations.sort((a, b) => a - b);
  return Math.round(durations[Math.floor(durations.length / 2)] * 100) / 100;
};

const withoutIndex = await medianQueryMs();
const [explainBefore] = await conn.query(
  'EXPLAIN SELECT id, name FROM customer WHERE email = ?', [SEARCHED]);
await conn.query('CREATE INDEX idx_customer_email ON customer (email)');
const withIndex = await medianQueryMs();
const [explainAfter] = await conn.query(
  'EXPLAIN SELECT id, name FROM customer WHERE email = ?', [SEARCHED]);

console.log(`   SAMA päring, 50 000 rida: ilma indeksita ${withoutIndex} ms, ` +
            `indeksiga ${withIndex} ms`);
console.log(`   ★ indeks tegi selle päringu ` +
            `${Math.round(withoutIndex / Math.max(withIndex, 0.01))} korda kiiremaks`);
console.log(`   EXPLAIN: enne type=${explainBefore[0].type} ridu=${explainBefore[0].rows}, ` +
            `pärast type=${explainAfter[0].type} rows=${explainAfter[0].rows}`);
on('★★★ indeksiga on päring kiirem', withIndex < withoutIndex, true);
on('★★★ ja vahe on kordades', withoutIndex / withIndex > 5, true);
on('★★★ EXPLAIN näitas enne TÄISSKANEERINGUT', explainBefore[0].type, 'ALL');
on('★★★ ja pärast indeksi kasutust', explainAfter[0].type, 'ref');
on('★★ skaneeritud ridade arv kukkus tuhandetelt ühele',
   [explainBefore[0].rows > 10_000, explainAfter[0].rows <= 2], [true, true]);

const gain = K.indexGain({ rowCount: ROWS });
console.log(`   mudel ütleb: ilma ${gain.without} rida, indeksiga ${gain.withIndex} — ` +
            `${gain.times} korda`);
on('★★ mudel ja EXPLAIN räägivad sama juttu', gain.without, ROWS);
cellOk('★ kas indeksit on vaja (10 päringut päevas, filtreeritakse)', 'rowCount 50',
       String(K.needsIndex({ rowCount: 50, requestsPerDay: 10, filters: true }).needed),
       '5e07302b2a9a');
on('★★★ ja veerule, mille järgi ei filtreerita, MITTE KUNAGI',
   K.needsIndex({ rowCount: 10_000_000, requestsPerDay: 10_000,
                       filters: false }).reason, 'selle veeru järgi ei filtreerita');
on('★★ indeksi hind on kirjas', K.INDEX_COST.writing.includes('INSERT'), true);

// ── 2. ★★★ ÜHENDUSTE KOGUM: PIIR, MITTE VARU ────────────────────────────
const withPool = async (limit, requests) => {
  const pool = mysql.createPool({ ...SETTINGS, database: 'piletikassa_load',
                                   connectionLimit: limit, waitForConnections: true });
  // Ühendused avatakse enne mõõtmist: mõõdame järjekorda kogumi ees, mitte ühenduse loomist.
  await Promise.all(Array.from({ length: limit }, () => pool.query('SELECT 1')));
  const t0 = performance.now();
  await Promise.all(Array.from({ length: requests },
    () => pool.query('SELECT SLEEP(0.2)')));
  const ms = Math.round(performance.now() - t0);
  await pool.end();
  return ms;
};

const narrow = await withPool(2, 6);
const wide = await withPool(6, 6);
console.log(`   kuus 200 ms päringut: kogum 2 -> ${narrow} ms, kogum 6 -> ${wide} ms`);
console.log(`   ★ kitsas kogum tegi samast tööst ` +
            `${Math.round((narrow / wide) * 10) / 10} korda pikema ootamise`);
on('★★★ kitsa kogumiga võtab sama töö kordades kauem', narrow > wide * 2, true);
on('★★ kuus päringut kahe ühendusega on KOLM lainet',
   K.poolWaitMs({ requests: 6, poolSize: 2, requestMs: 200 }).waves, 3);
on('★★★ ja mudeli aeg klapib mõõdetuga suurusjärgus',
   Math.abs(K.poolWaitMs({ requests: 6, poolSize: 2,
                               requestMs: 200 }).totalMs - narrow) < 300, true);
on('★★★ aeglase päringu juures EI AITA suurem kogum',
   K.POOL_RULE.includes('viib ummiku andmebaasi'), true);
// ★ diagnosis(...).bottleneck on üks neist:
//     'connection pool', 'query', 'application', 'none'
cellOk('★★ kitsaskoht (cpu 30)', 'poolWait 400, dbTimeMs 20',
       K.diagnosis({ poolWait: 400, dbTimeMs: 20, cpu: 30 }).bottleneck, 'b56875187bf4');
cellOk('★ kitsaskoht (cpu 30)', 'poolWait 5, dbTimeMs 300',
       K.diagnosis({ poolWait: 5, dbTimeMs: 300, cpu: 30 }).bottleneck, 'a013335fc9a3');

// ── 3. ★★ N+1 ──────────────────────────────────────────────────────────
console.log(`   sada sündmust: JOIN-iga ${K.requestsTotal({ rowCount: 100, inLoop: false })} ` +
            `päring, tsükliga ${K.requestsTotal({ rowCount: 100, inLoop: true })}`);
on('★★★ tsükkel teeb 101 päringut ühe asemel',
   K.requestsTotal({ rowCount: 100, inLoop: true }), 101);

// ── 4. ★★★ KOORMUSTEST ANNAB KÕVERA ─────────────────────────────────────
const measurements = [
  { load: 10, p95: 45 }, { load: 25, p95: 52 }, { load: 50, p95: 61 },
  { load: 100, p95: 190 }, { load: 200, p95: 940 },
];
const curve = K.findBreakingPoint(measurements);
console.log(`   koormuskõver: alus p95 ${curve.baseP95} ms, murdepunkt ` +
            `${curve.breakingPoint} kasutajat, tipp ${curve.peak}`);
on('★★★ murdepunkt on sada kasutajat, mitte kakssada', curve.breakingPoint, 100);
on('★★ tulemus 940 ms on AEGLANE',
   K.readResult({ p95: 940, errorRatePercent: 0 }).state, 'SLOW');
// ★ readResult(...).state on üks neist: 'ok', 'SLOW', 'FAILING'.
cellOk('★★★ koormustesti tulemus', 'p95 120, vigu 4%',
       K.readResult({ p95: 120, errorRatePercent: 4 }).state, '8fae553434d1');
on('★ korras olek on korras', K.readResult({ p95: 120, errorRatePercent: 0 }).state,
   'ok');
on('★★★ ja kõige levinum koormustesti viga on mõõta vahemälu',
   K.LOAD_TEST_TRAP.includes('mõõdab vahemälu'), true);

await conn.end();
const cleanup = await mysql.createConnection(SETTINGS);
await cleanup.query('DROP DATABASE piletikassa_load');
await cleanup.end();

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
