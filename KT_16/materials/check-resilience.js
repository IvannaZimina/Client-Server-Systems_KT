// C16 Ex3 — ETTE ANTUD proovijooks.  node check-resilience.js
//
// ★★ SEISKAMINE JA KAITSELÜLITI MÕÕDETAKSE PÄRIS SERVERI JA
//    PÄRIS KELLA PEAL — mitte mudelina.
import { createServer, request, Agent } from 'node:http';
import * as T from '../runtime/resilience.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 90000);
const watchdog = setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`); process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ JÄRKJÄRGULINE SEISKAMINE PÄRIS SERVERIL ──────────────────────
let id = 0;
let closedDependencies = false;
const server = createServer(async (p, v) => {
  const myId = ++id;
  const goOn = () => {
    closer.started(myId);
    return new Promise((r) => setTimeout(r, 300)).then(() => {
      v.end(`ready ${myId}`);
      closer.finished(myId);
    });
  };
  await closer.middleware(p, v, goOn);
});
const closer = T.makeShutdown({
  server,
  closeDependencies: async () => { closedDependencies = true; },
  limitMs: 3_000,
  exit: () => {},
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const port = server.address().port;

// ★ Hoiame ÜHE ühenduse lahti (keep-alive), sest just tema kaudu tuleb
//   sulgemise ajal järgmine päring — täpselt nagu koormusjaotur teeb.
const agent = new Agent({ keepAlive: true, maxSockets: 1 });
const ask = (path) => new Promise((done) => {
  const p = request({ host: '127.0.0.1', port, path: path, agent }, (v) => {
    let body = '';
    v.on('data', (t) => { body += t; });
    v.on('end', () => done({ status: v.statusCode, body }));
  });
  p.on('error', (err) => done({ status: 'not connected', body: err.code ?? '' }));
  p.end();
});

await ask('/warmup');                       // ühendus on nüüd LAHTI
const pendingOne = ask('/purchase');
await new Promise((r) => setTimeout(r, 80));
const pendingBefore = closer.pendingCount();
const closing = closer.close();
await new Promise((r) => setTimeout(r, 30));

// ★★★ KAKS ERI KIHTI, KAKS ERI VASTUST:
//     lahtise ühenduse peal jõuab päring vahevarani ja saab 503;
//     UUS ühendus ei jõua kohalegi, sest `server.close()` lõpetas
//     kuulamise. Just seepärast peab koormusjaotur eksemplari VÄLJA
//     võtma (/health/ready, Ex1) ENNE, kui sulgemine algab.
const withOpenConnection = await ask('/purchase2');
const newConnection = await new Promise((done) => {
  const p = request({ host: '127.0.0.1', port, path: '/purchase3', agent: false }, (v) => {
    v.resume();
    done({ status: v.statusCode });
  });
  p.on('error', (err) => done({ status: 'not connected', body: err.code ?? '' }));
  p.end();
});
const oldResponse = (await pendingOne).body;
const value = await closing;
agent.destroy();

console.log(`   sulgemise ajal: pooleliolev päring sai „${oldResponse}“`);
console.log(`   LAHTISE ühenduse uus päring: ${withOpenConnection.status} ` +
            `(„${withOpenConnection.body}“) | UUS ühendus: ${newConnection.status}`);
console.log(`   sulgeja ootas ${value.waitedMs} ms ja jättis pooleli ` +
            `${value.pendingLeft} päringut`);
on('★ pooleliolev päring oli sulgemise alguses arvel', pendingBefore, 1);
on('★★★ pooleliolev päring LÕPETATI', oldResponse.startsWith('ready'), true);
on('★★★ lahtise ühenduse uus päring saab 503, mitte katkise vastuse',
   withOpenConnection.status, 503);
on('★★★ UUS ühendus ei jõua kohalegi — server ei kuula enam',
   newConnection.status, 'not connected');
on('★★ ja sulgeja ootas päris aja', value.waitedMs >= 200, true);
on('★★ mitte ühtegi päringut ei jäänud pooleli', value.pendingLeft, 0);
on('★★★ sõltuvused suleti PÄRAST päringute lõppu', closedDependencies, true);
on('★ teine sulgemiskutse ei tee midagi', (await closer.close()).already, true);
on('★★ taaskäivitus ei paranda viga, ta ostab aega',
   T.RESTART.rule.includes('ostab aega'), true);

// ── 2. ★★★ KAITSELÜLITI VASTAB KOHE ─────────────────────────────────────
const breaker = T.makeCircuitBreaker({ threshold: 3, openMs: 500 });
const slowBroken = async () => {
  await new Promise((r) => setTimeout(r, 120));
  throw new Error('sõltuvus maas');
};

const durations = [];
for (let i = 0; i < 4; i += 1) {
  const start = performance.now();
  await breaker.call(slowBroken).catch(() => {});
  durations.push(Math.round(performance.now() - start));
}
console.log(`   neli kutset maas sõltuvusele: ${durations.join(' ms, ')} ms ` +
            `(lüliti on nüüd ${breaker.state()})`);
on('★★★ kolm esimest ootasid ajalõpu ära', durations.slice(0, 3).every((m) => m >= 100),
   true);
on('★★★ NELJAS vastas KOHE — lüliti on avatud', durations[3] < 20, true);
on('★★ ja lüliti olek on avatud', breaker.state(), 'open');

const err = await breaker.call(async () => 'ei jõua siia').catch((v) => v.code);
on('★★ avatud lüliti annab oma vea koodi', err, 'OPEN');

// ── 3. ★★ OSALINE TÖÖ ON PARIM VASTUS ───────────────────────────────────
const page = T.partiallyWorking({ events: [{ id: 1 }], recommendations: null,
                                 prices: [{ id: 1 }] });
console.log(`   soovituste teenus maas: leht kuvatav ${page.shown ? 'JAH' : 'EI'}, ` +
            `puudu ${page.missing.join(', ')}`);
on('★★★ leht on kuvatav ka ilma soovitusteta', page.shown, true);
on('   ja puuduv osa on nimetatud', page.missing, ['recommendations']);
on('★★ kui KÕIK osad puuduvad, ei ole midagi kuvada',
   T.partiallyWorking({ a: null, b: null }).shown, false);

clearTimeout(watchdog);
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
