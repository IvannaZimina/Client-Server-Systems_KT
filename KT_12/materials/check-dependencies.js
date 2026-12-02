// C12 Ex5 — ETTE ANTUD proovijooks.  node check-dependencies.js
import * as S from '../security/dependencies.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. LUKUSTUSFAIL: tabelid on ette antud (materials/dependency-tables.js)

// ── 2. ★★ TARNEAHEL ─────────────────────────────────────────────────────
on('★ ohumärke on kuus', S.RED_FLAGS.length, 6);
on('★★ tüpo-skvottimine on nende hulgas',
   S.RED_FLAGS.some((x) => x.why.includes('skvottimine')), true);
on('★★★ postinstall jookseb SINU õigustega',
   S.RED_FLAGS.some((x) => x.why.includes('sinu õigustega')), true);

on('★ hea pakett läbib',
   S.gradePackage({ ageInDays: 900, postinstall: false, store: 'github.com/x',
                    downloadsPerWeek: 5_000_000, lastReleaseMonthsAgo: 1 }).ok, true);
const suspicious = S.gradePackage({ ageInDays: 3, postinstall: true, store: null,
                                  downloadsPerWeek: 12, lastReleaseMonthsAgo: 0 });
on('★★★ värske + postinstall + hoidlata + vähe kasutajaid = neli leidu',
   [suspicious.ok, suspicious.findings.length], [false, 4]);
on('★★ hüljatud pakett on eraldi leid',
   S.gradePackage({ lastReleaseMonthsAgo: 40 }).findings.includes('abandoned'), true);

// ★★ PÄRIS `npm audit` SELLE PUU PEAL.
// ★ AUDIT VAJAB LUKUSTUSFAILI. Ta ei jookse suvalises kaustas — minu
//   esimene katse jooksis materials seest, sai vea ja andis NULL paketti;
//   kontroll väitis siis „pakette on sadades“ NULLI pealt ja kukkus. Otsime
//   lukustusfaili üles ja ÜTLEME VÄLJA, kui teda ei ole.
const { execFileSync } = await import('node:child_process');
const { existsSync } = await import('node:fs');
const { dirname, join } = await import('node:path');

function findRoot(start) {
  let k = start;
  for (let i = 0; i < 8; i += 1) {
    if (existsSync(join(k, 'package-lock.json'))) return k;
    const up = dirname(k);
    if (up === k) break;
    k = up;
  }
  return null;
}

const root = findRoot(process.cwd());
let report = null;
if (root) {
  try {
    // ★ shell: true on vajalik, sest npm on Windowsis npm.cmd. Ohutu, sest
    //   ükski argument ei tule väljast — Ex1 reegel käib SISENDI kohta.
    //   Audit tagastab exit 1, kui nõrkusi on, seega vea püüame kinni ja
    //   loeme ikkagi väljundi.
    report = JSON.parse(execFileSync('npm', ['audit', '--json'],
      { cwd: root, encoding: 'utf8', shell: true }));
  } catch (e) {
    try { report = JSON.parse(String(e.stdout ?? '')); } catch { report = null; }
  }
}
if (report?.metadata?.dependencies?.total) {
  const a = S.readAudit(report);
  console.log(`   npm audit (${root}): ${a.packages} paketti, ${a.weaknesses} nõrkust ` +
              `(neist raskeid ${a.hard}) — ${a.ratioPercent}%`);
  on('★★ päris puus on pakette SADADES, mitte kümnetes', a.packages > 100, true);
  on('★ audit annab arvud, mitte arvamuse', typeof a.weaknesses, 'number');
  on('★★ ehitus peatub AINULT raske peal', a.breaksBuild, a.hard > 0);
} else {
  // ★★ „EI KOHALDU“ KANNAB PÕHJUSE JA ARVU, mitte lihtsalt vaikust.
  console.log(`   npm audit EI JOOKSNUD: lukustusfaili ei leitud ` +
              `(vaadatud kuni 8 kausta üles alates ${process.cwd()})`);
}

// ★ Ja sama funktsioon fikseeritud aruande peal, et kontroll ei sõltuks võrgust:
const fixed_value = S.readAudit({ metadata: {
  vulnerabilities: { info: 0, low: 0, moderate: 14, high: 0, critical: 0, total: 14 },
  dependencies: { total: 814 } } });
on('★★ MÕÕDETUD: üks arendustööriist tõi 814 paketti',
   fixed_value.packages, 814);
on('★★ ja 14 teadaolevat nõrkust', fixed_value.weaknesses, 14);
on('★★★ aga MITTE ÜKSKI neist ei ole raske — ehitus EI PEATU',
   [fixed_value.hard, fixed_value.breaksBuild], [0, false]);
on('★ suhe tuleb protsendina', fixed_value.ratioPercent, 1.7);
on('★ kriitiline peatab ehituse', S.readAudit({ metadata: {
  vulnerabilities: { critical: 1, total: 1 }, dependencies: { total: 10 } } }).breaksBuild, true);

// ── 3. LOGI ON TÕEND JA KA ANDMELEKE ────────────────────────────────────
on('★ keelatud väljade nimekirjas on vähemalt kaheksa', S.NEVER_LOGGED.length >= 8, true);
const clean = S.scrubForLog({
  userId: 'k1', password: 'secret', email: 'mari@ex.ee',
  request: { authorization: 'Bearer abc', path: '/api/orders' },
});
on('★★ parool eemaldatakse', clean.password, '[eemaldatud]');
on('★★★ ja PESASTATUD authorization samuti', clean.request.authorization, '[eemaldatud]');
on('★ mittesaladus jääb alles', [clean.userId, clean.request.path], ['k1', '/api/orders']);
on('★★ suur- ja väiketäht ei päästa', S.scrubForLog({ PASSWORD: 'x' }).PASSWORD, '[eemaldatud]');
on('★ tühi objekt ei kuku', S.scrubForLog(null), {});

// ── 4. ★★ AI-GA GENEREERITUD KOOD ───────────────────────────────────────
on('★ ülevaatusel on kuus punkti', S.AI_REVIEW.length, 6);
on('★★ igal punktil on KONTROLL, mitte ainult hoiatus',
   S.AI_REVIEW.every((x) => x.check.length > 5), true);
on('★★ väljamõeldud paketinimi on nende hulgas',
   S.AI_REVIEW.some((x) => x.what.includes('paketinimi')), true);
on('★★★ saladused ei kuulu viipasse', S.NOT_IN_PROMPT.some((x) => x.includes('võtmed')), true);
on('★ ega kliendiandmed', S.NOT_IN_PROMPT.some((x) => x.includes('isikuandmed')), true);

const findings = S.reviewPoints(`
  el.innerHTML = user.name;
  exec("convert " + file);
  try { something(); } catch (e) {}
`);
on('★ muster leiab kolm kandidaati', findings.candidateCount, 3);
on('★★★ ja ta ÜTLEB VÄLJA, et need on KANDIDAADID, mitte leiud',
   findings.inToken.includes('KANDIDAADID'), true);
on('★ puhas kood ei anna kandidaate',
   S.reviewPoints('el.textContent = name;').candidateCount, 0);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
