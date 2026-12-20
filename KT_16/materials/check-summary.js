// C16 Ex6 — ETTE ANTUD proovijooks.  node check-summary.js
//
// ★★ VIIMANE MÕÕTMINE KOGU KURSUSEL: üks päring läbi KAHE kihi (server ja
//    andmebaas) ja tema aja JAOTUS. Just see jaotus ütleb, mida optimeerida.
import { createServer } from 'node:http';
import mysql from 'mysql2/promise';
import * as K from '../runtime/summary.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 120000);
const watchdog = setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`); process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ TAASTEHARJUTUS ───────────────────────────────────────────────
const healthy = K.recoveryDrill({ daysSinceLastDrill: 30, measuredRtoMin: 20,
                                  allowedRtoMin: 60, backupAgeHours: 6 });
const badly = K.recoveryDrill({ daysSinceLastDrill: 400, measuredRtoMin: 180,
                                    allowedRtoMin: 60, backupAgeHours: 72 });
console.log(`   taasteharjutus: korras seisul ${healthy.findings.length} leidu, ` +
            `unarusse jäänud seisul ${badly.findings.length}`);
on('★ korras olek on korras', healthy.ok, true);
on('★★★ üle kolme kuu proovimata varukoopia EI OLE varukoopia',
   badly.findings[0].includes('EI OLE varukoopia'), true);
on('★★ mõõdetud RTO üle lubatu on eraldi leid',
   badly.findings[1].includes('180 min > lubatud 60 min'), true);
on('★★ ja vana varukoopia kolmas', badly.findings.length, 3);

// ── 2. ★★★ ÜHE PÄRINGU TEE — PÄRISELT MÕÕDETUNA ─────────────────────────
// allowPublicKeyRetrieval: ainult oma konteineri jaoks aadressil 127.0.0.1. Värskelt
// käivitatud MySQL kontrollib ilma TLS-ita parooli serveri avaliku võtmega; lipp
// lubab kliendil võtme küsida. Võõra serveri vastu ühenda TLS-iga.
const SETTINGS = { host: '127.0.0.1', port: 3309, user: 'root', password: 'kursus',
                   database: 'piletikassa', allowPublicKeyRetrieval: true };
const conn = await mysql.createConnection(SETTINGS);

let baseDbMs = 0;
const server = createServer(async (p, v) => {
  const t0 = performance.now();
  const [read] = await conn.query('SELECT id, name FROM event LIMIT 10');
  baseDbMs = performance.now() - t0;
  // ★ „Rakenduse töö“: vastuse koostamine ja pakkimine (Ex4).
  const body = JSON.stringify(read.map((r) => ({ ...r, link: `/api/events/${r.id}` })));
  v.setHeader('content-type', 'application/json');
  v.end(body);
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

await fetch(`http://127.0.0.1:${port}/api`).then((v) => v.text());   // soojendus
const t0 = performance.now();
const response = await fetch(`http://127.0.0.1:${port}/api`);
const body = await response.text();
const sumMs = performance.now() - t0;
server.close();
await conn.end();

const appAndNetwork = Math.max(0, sumMs - baseDbMs);
const share = Math.round((baseDbMs / sumMs) * 100);
console.log(`   ÜKS päring läbi kahe kihi: kokku ${Math.round(sumMs * 100) / 100} ms, ` +
            `sellest andmebaas ${Math.round(baseDbMs * 100) / 100} ms (${share}%), ` +
            `rakendus ja võrk ${Math.round(appAndNetwork * 100) / 100} ms`);
on('★ päring õnnestus', [response.status, body.startsWith('[')], [200, true]);
on('★★★ aeg JAGUNEB kihtide vahel ja mõlemad on mõõdetud',
   baseDbMs > 0 && appAndNetwork > 0, true);
on('★★ ja osad kokku annavad terviku', Math.round(baseDbMs + appAndNetwork),
   Math.round(sumMs));

const e = K.budget();
console.log(`   aja-eelarve: ${e.steps} sammu, kokku ${e.total} ms, ` +
            `suurim üksik samm „${e.largest}“ ${e.largestMs} ms`);
on('★★ tee on kaheksa sammu pikk', e.steps, 8);
on('★★★ eelarve kokku on 200 ms', e.total, 200);
on('★★ ja igal sammul on loeng juures', K.PATH.every((s) => Boolean(s.lecture)), true);

const narrow = K.fitsBudget({ dns: 40, proxy: 8, route: 4, db: 420,
                                   response: 12 }, 200);
console.log(`   mõõdetud jaotus: kokku ${narrow.total} ms — mahub ` +
            `${narrow.fits ? 'JAH' : 'EI'}, parandada tuleb „${narrow.placeToFix}“ ` +
            `(${narrow.placeMs} ms)`);
on('★★★ üle eelarve minnes nimetatakse SUURIM osa', narrow.placeToFix, 'db');
on('★★ ja tema aeg on kirjas', narrow.placeMs, 420);
on('★ eelarvesse mahtudes ei ole midagi parandada',
   K.fitsBudget({ a: 50, b: 40 }, 200).placeToFix, null);

// ── 3. ★★ EDASINE TEE ───────────────────────────────────────────────────
on('★ viis suunda on kirjeldatud', Object.keys(K.FURTHER).length, 5);
on('★★★ mikroteenused toovad KÕIK Ex3 probleemid korraga',
   K.FURTHER.microservices.price.includes('Ex3'), true);
on('★★ ORM-i hind on N+1', K.FURTHER.orm.price.includes('N+1'), true);
on('★★★ tööriist ilma probleemita annab ainult hinna',
   K.needsTool({ tool: 'orm', problem: 'meil ei ole probleemi' }).advice,
   'not yet');
on('★★ nimetatud probleemi juures soovitatakse kaaluda',
   K.needsTool({ tool: 'iac', problem: 'korratav' }).advice, 'consider');
on('★ tundmatu tööriist VISKAB',
   (() => { try { K.needsTool({ tool: 'magic' }); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');
on('★★★ ja kursuse viimane lause on kirjas',
   K.LAST_SENTENCE.includes('kell kolm öösel'), true);

clearTimeout(watchdog);
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
