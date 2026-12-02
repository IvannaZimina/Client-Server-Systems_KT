// C12 Ex4 — ETTE ANTUD proovijooks.  node check-headers.js
import { start } from './vulnerable-server.js';
import * as P from '../security/headers.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★ PÄRIS PÄISED KAHE SERVERI PEALT ───────────────────────────────
const s = await start();
const vulnHeaders = (await fetch(`${s.vulnerable}/health`)).headers;
const fixedHeaders = (await fetch(`${s.fixed}/health`)).headers;

const reads = (h, n) => h.get(n);
console.log(`   X-Powered-By: haavatav „${reads(vulnHeaders, 'x-powered-by')}“, ` +
            `parandatud „${reads(fixedHeaders, 'x-powered-by')}“`);
on('★★★ HAAVATAV server ÜTLEB, mis tarkvara ta on', reads(vulnHeaders, 'x-powered-by'), 'Express');
on('★★★ PARANDATUD ei ütle', reads(fixedHeaders, 'x-powered-by'), null);
on('★★ nosniff on ainult parandatud serveril',
   [reads(vulnHeaders, 'x-content-type-options'), reads(fixedHeaders, 'x-content-type-options')],
   [null, 'nosniff']);
on('★★ HSTS samuti', Boolean(reads(fixedHeaders, 'strict-transport-security')), true);
on('★ ja Referrer-Policy', reads(fixedHeaders, 'referrer-policy'),
   'strict-origin-when-cross-origin');

// ── 2. PÄISTE NIMEKIRI ──────────────────────────────────────────────────
const p = P.securityHeaders({ csp: "default-src 'self'" });
on('★ kuus päist on kirjeldatud', Object.keys(P.HEADERS).length, 6);
on('★★ nosniff on kohal — ilma temata on üleslaaditud „pilt“ XSS-i kanal',
   p['X-Content-Type-Options'], 'nosniff');
on('★ HSTS on aasta ja katab alamdomeenid',
   p['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains');
on('★★ HSTS-i saab lühemaks seada, sest ta on PÖÖRDUMATU',
   P.securityHeaders({ hstsSeconds: 300 })['Strict-Transport-Security']
     .includes('max-age=300'), true);
on('★ Permissions-Policy sulgeb kaamera ja mikrofoni',
   p['Permissions-Policy'].includes('camera=()'), true);

on('★ täielik komplekt läbib hindaja', P.gradeHeaders(p).ok, true);
on('★★ PARANDATUD server saadab kõik kuus tabeli päist',
   Object.keys(P.HEADERS).filter((n) => !fixedHeaders.get(n)), []);
on('★★ puuduv päis nimetatakse ära',
   P.gradeHeaders({ 'X-Content-Type-Options': 'nosniff' }).missing.length, 5);
on('★★★ ja X-Powered-By olemasolu on ISE leid',
   P.gradeHeaders({ ...p, 'X-Powered-By': 'Express' }).tooMuch, ['X-Powered-By']);

// ── 3. ★★ SAGEDUSPIIRANG: KOLM ERI PIIRI ────────────────────────────────
on('★ piire on kolm, mitte üks', Object.keys(P.LIMITS).length, 3);
on('★★ sisselogimine lubab 60 korda vähem katseid (15 korda pikemas aknas)',
   P.LIMITS.browsing.allowed / P.LIMITS.signIn.allowed, 60);
on('★★★ ja ta käib IP + KASUTAJANIMI kaupa, mitte ainult IP järgi',
   P.LIMITS.signIn.per_what.includes('kasutajanimi'), true);

let clock = 1_700_000_000_000;
const limiter = P.makeRateLimiter({ window: 60_000, allowed: 3, now: () => clock });
const results = [1, 2, 3, 4].map(() => limiter.check('1.2.3.4').allowed);
on('★ kolm esimest läbivad, neljas mitte', results, [true, true, true, false]);
on('★ teine võti ei mõjuta esimest', limiter.check('5.6.7.8').allowed, true);
on('★★ Retry-After tuleb kaasa — ilma temata proovib klient kohe uuesti',
   limiter.check('1.2.3.4').retryAfter > 0, true);
clock += 61_000;
on('★★ aken libiseb: minut hiljem on jälle vaba', limiter.check('1.2.3.4').allowed, true);

// ★★ KONTO LUKUSTAMINE ON KAHE TERAGA
on('★ neli katset ei lukusta', P.lockMs(4), 0);
on('★★ viies lukustab minutiks', P.lockMs(5), 60_000);
on('★★ ja lukk KASVAB', P.lockMs(7), 240_000);
on('★★★ aga tal on LAGI — muidu on ta teenusetõkestus', P.lockMs(50), 3_600_000);

// ★ PÄRIS SERVER: kuues sisselogimiskatse saab 429.
const trial = async (base) => {
  let last = 0;
  for (let i = 0; i < 6; i += 1) {
    const v = await fetch(`${base}/api/session`, {
      method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ email: 'mari@ex.ee', password: 'wrong' }) });
    last = v.status;
  }
  return last;
};
const vSixth = await trial(s.vulnerable);
const fSixth = await trial(s.fixed);
console.log(`   kuues vale parool: haavatav ${vSixth}, parandatud ${fSixth}`);
on('★★★ haavatav server lubab lõputult proovida', vSixth, 401);
on('★★★ parandatud vastab 429', fSixth, 429);

// ── 4. SALADUSED ────────────────────────────────────────────────────────
on('★ nimekirjas on viis asja, mis ei kuulu giti', P.NEVER_IN_GIT.length, 5);
on('★★ .env on nende hulgas', P.NEVER_IN_GIT[0].includes('.env'), true);
on('★ näidisfail on sama kuju ILMA saladusteta — saladuseta vaikeväärtus jääb',
   P.makeExample({ DB_HOST: 'x', DB_PASSWORD: 'y' }), 'DB_HOST=x\nDB_PASSWORD=');

on('★ terve seadistus läbib',
   P.requireSecrets({ A: '1', B: '2' }, ['A', 'B']), { A: '1', B: '2' });
on('★★ puuduv saladus VISKAB käivitusel',
   (() => { try { P.requireSecrets({ A: '1' }, ['A', 'B']); return 'did not throw'; }
            catch (e) { return e.message.includes('B') ? 'threw and named' : 'threw'; } })(),
   'threw and named');
on('★★ tühi sõne loetakse puuduvaks',
   (() => { try { P.requireSecrets({ A: '' }, ['A']); return false; } catch { return true; } })(),
   true);

await s.close();
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
