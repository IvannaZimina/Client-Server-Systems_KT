// C16 Ex1 — ETTE ANTUD proovijooks.  node check-log.js
//
// ★★ ANDMEBAASI ASEMEL ON KOLM PÄRIS PORTI: üks tervitab, nagu MySQL seda
//    teeb, ühel ei kuula keegi ja üks võtab ühenduse vastu ning vaikib.
import { connect, createServer } from 'node:net';
import { makeHealth } from '../runtime/health.js';
import * as L from '../runtime/log.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. MIS MUUTUB, KUI RAKENDUS ON AVALIK ───────────────────────────────
on('★ viis asja muutub', Object.keys(L.CHANGES).length, 5);
on('★★★ vaikus ei tähenda korrasolekut', L.CHANGES.silence.includes('keegi ei vaata'), true);
on('★★ tõrge ei ole „kui“, vaid „millal“', L.CHANGES.faults.includes('millal'), true);

// ── 2. ★★★ TERVE, KEELDUV JA VAIKIV ANDMEBAAS ───────────────────────────
const LIMIT_MS = 400;       // sinu piir ühele sõltuvusele
const PATIENCE_MS = 1500;   // nii kaua ootab proovijooks, siis loobub

const open = (onSocket) => new Promise((resolve) => {
  const server = createServer(onSocket);
  server.listen(0, '127.0.0.1', () => resolve({ server, port: server.address().port }));
});
const healthy = await open((socket) => socket.end('tere'));
const silent = await open(() => {});
const refusing = await open(() => {});
await new Promise((resolve) => { refusing.server.close(resolve); });

let port = healthy.port;
const dependencies = {
  db: () => new Promise((resolve, reject) => {
    const socket = connect(port, '127.0.0.1');
    socket.once('data', () => { socket.destroy(); resolve(); });
    socket.once('error', reject);
  }),
  queue: async () => {},
};
const without = makeHealth({ dependencies });
const limited = makeHealth({ dependencies: L.withLimit(dependencies, LIMIT_MS) });

async function measure(health) {
  const from = performance.now();
  const answer = await Promise.race([health.ready(), new Promise((resolve) => {
    setTimeout(() => resolve({ code: null, dependencies: null }), PATIENCE_MS);
  })]);
  return { ...answer, alive: health.alive().state, ms: Math.round(performance.now() - from) };
}

const seen = {};
const show = (name, limit, r) => console.log(
  `   andmebaas ${name.padEnd(8)} ${limit.padEnd(12)} alive: ${r.alive}   ready: ` +
  (r.code ? `${r.code}, ${r.ms} ms, db: ${r.dependencies.db}`
          : `${PATIENCE_MS} ms jooksul vastust ei tulnud`));

for (const [name, p] of [['terve', healthy.port], ['keeldub', refusing.port],
                         ['vaikib', silent.port]]) {
  port = p;
  show(name, 'piirita', await measure(without));
  seen[name] = await measure(limited);
  show(name, `piir ${LIMIT_MS} ms`, seen[name]);
}
port = healthy.port;
const recovered = await measure(limited);

on('★ terve andmebaas: piir ei sega', seen.terve.code, 200);
on('★★ keelduv andmebaas: 503 ja nimi',
   [seen.keeldub.code, seen.keeldub.dependencies], [503, { db: 'broken', queue: 'ok' }]);
on('★★★ ka vaikiva andmebaasiga on vastus olemas — kood 503', seen.vaikib.code, 503);
on('★★★ ja ta tuleb õigel ajal', seen.vaikib.ms < LIMIT_MS + 300, true);
on('★★★ ning ütleb, KES vaikib',
   seen.vaikib.dependencies, { db: 'broken', queue: 'ok' });
on('★★ kui andmebaas taastus, on rakendus jälle valmis', recovered.code, 200);
on('★★★ /health/alive ja andmebaas: lõks on sõnastatud',
   L.HEALTH_TRAP.includes('taaskäivituste tormiks'), true);

// ── 3. ★★★ STRUKTUURNE LOGI ─────────────────────────────────────────────
const rows = [];
const log = L.makeLogger({ level: 'info', out: (r) => rows.push(r),
                           at: () => new Date('2026-09-06T21:00:00Z') });

const info = log('info', 'ost tehtud', { requestId: 'r-1', userId: 42, sum: 24 });
on('★★ logirida on JSON', typeof JSON.parse(rows[0]), 'object');
on('★★★ ja kohustuslikud väljad on kohal',
   L.REQUIRED_FIELDS.every((v) => v in info), true);
on('★ at on ISO-kujul', info.at, '2026-09-06T21:00:00.000Z');

const debug = log('debug', 'sisemine samm', { requestId: 'r-1' });
console.log(`   tase info: debug-rida kirjutati ${debug === null ? 'EI' : 'JAH'}, ` +
            `ridu kokku ${rows.length}`);
on('★★ tasemest allpool olev rida EI LÄHE logisse', debug, null);
on('   ja ridu on ikka üks', rows.length, 1);
on('★ arenduses on tase debug', L.adviseLevel('development'), 'debug');
on('★★ tootmises info', L.adviseLevel('production'), 'info');

// ── 4. ★★★ SALADUS EI JÕUA LOGISSE ──────────────────────────────────────
const sensitive = log('error', 'sisselogimine kukkus', {
  requestId: 'r-2',
  user: { email: 'mari@piletikassa.ee', password: 'Suvi2026!' },
  headers: { authorization: 'Bearer abc.def.ghi', 'user-agent': 'curl/8' },
  card: '4111 1111 1111 1111',
});
console.log(`   logisse läks: password=${sensitive.user.password}, ` +
            `authorization=${sensitive.headers.authorization}, card=${sensitive.card}`);
on('★★★ parool on eemaldatud', sensitive.user.password, '[eemaldatud]');
on('★★★ ka pesastatud päisest', sensitive.headers.authorization, '[eemaldatud]');
on('★★★ ja kaardinumber', sensitive.card, '[eemaldatud]');
on('★★ ka e-post eemaldatakse — viga otsitakse kasutaja id järgi',
   sensitive.user.email, '[eemaldatud]');
on('★ user-agent samuti', sensitive.headers['user-agent'], 'curl/8');
on('★★ keelatud välju on üheksa', L.FORBIDDEN_FIELDS.length, 9);

// ★★ Ja eemaldamine EI TOHI jääda ainult ühte kohta: sama logija käib
//    kõigi ridade peal, seega ei sõltu ta sellest, kes teda kutsub.
const second = log('warn', 'proov', { requestId: 'r-3', data: { token: 'x' } });
on('★★★ sama kaitse töötab ka teises kutses', second.data.token, '[eemaldatud]');

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
