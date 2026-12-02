// C12 Ex6 — ETTE ANTUD proovijooks.  node check-quality.js
import { createHash } from 'node:crypto';
import * as K from '../security/quality.js';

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

// ── 1. KOLM KIHTI ───────────────────────────────────────────────────────
on('★ kihte on kolm', Object.keys(K.LAYERS).length, 3);
on('★★ ühiktest ütleb KUS viga on, aga mitte kas osad sobivad',
   [K.LAYERS.unit.gives, K.LAYERS.unit.not_given.includes('osad')], ['kus VIGA ON', true]);
on('★★ liidestest ütleb, kas LEPING kehtib',
   K.LAYERS.integration.gives.includes('leping'), true);
on('★ käsitsi testimine ei anna kordust',
   K.LAYERS.manual.not_given.includes('kordust'), true);

// ── 2. ★★ KATVUS EI OLE EESMÄRK ─────────────────────────────────────────
on('★★★ „rida jooksis läbi“ ei ole „rida on kontrollitud“',
   K.COVERAGE_TRAP.includes('!='), true);

// ── 3. HEA TEST KONTROLLIB VALET SISENDIT ───────────────────────────────
on('★ nelja liiki juhte', K.CASES.length, 4);
on('★★ ja kolm neist EI OLE tavaline kasutus',
   K.CASES.filter((x) => x !== 'normal').length, 3);

const cases = K.casesFor({ name: 'checkSeats', limits: { min: 1, max: 500 } });
on('★★ kahe piiriga funktsioon annab kuus juhtu', cases.length, 6);
on('★★ nende hulgas on „üle piiri“ MÕLEMAS otsas',
   cases.filter((j) => j.kind === 'out of range').length, 2);
on('★★ ja vale tüüp on alati kaasas',
   cases.some((j) => j.kind === 'wrong type'), true);
on('★ piirideta funktsioon annab kaks juhtu',
   K.casesFor({ name: 'x' }).length, 2);

// ── 4. ★★★ TEST ISE VAJAB TÕESTUST ──────────────────────────────────────
// Ehitame väikese „süsteemi“, mille saab katki teha.
let defect = false;
const join = (a, b) => (defect ? a : a + b);

const good = K.injectAndCheck({
  run: () => ({ ok: join(2, 3) === 5 }),
  injectDefect: () => { defect = true; },
  restore: () => { defect = false; },
});
on('★★★ kontroll, mis defekti NÄEB, on tõestatud', good.ok, true);

const bad = K.injectAndCheck({
  run: () => ({ ok: typeof join === 'function' }),   // ei kontrolli MIDAGI
  injectDefect: () => { defect = true; },
  restore: () => { defect = false; },
});
on('★★★ kontroll, mis defekti EI NÄE, kukub läbi tõestuse',
   [bad.ok, bad.reason.includes('EI NÄINUD')], [false, true]);

const blind = K.injectAndCheck({
  run: () => ({ ok: false }),
  injectDefect: () => {}, restore: () => {},
});
on('★★ ja juba enne süsti katkine test tuvastatakse eraldi',
   blind.reason.includes('enne süsti'), true);

// ★ Tüübikontrolli seadistus on ETTE ANTUD (materials/jsconfig.json); tema
//   jooksutamist see proovijooks ei kontrolli.

// ── 5. LINTER JA VORMINDAJA ─────────────────────────────────────────────
cellOk('★★ kas tööriista otsus on vaieldav', 'formatter',
       String(K.TOOLS.formatter?.debatable), '1bc5c6051e07');
cellOk('★★ kas tööriista otsus on vaieldav', 'linter',
       String(K.TOOLS.linter?.debatable), '62ad49109b1b');
on('★ tüübikontroll otsustab, kas väärtus saab siin olla',
   K.TOOLS.typeCheck.decides.includes('saab siin olla'), true);

// ── 6. ISIKUANDMED ──────────────────────────────────────────────────────
on('★ makseks vajalik väli on nõutud',
   K.isNeeded({ pick: 'name', whatFor: 'payment' }).needed, true);
on('★★★ „äkki läheb kunagi vaja“ EI OLE põhjus',
   K.isNeeded({ pick: 'personalCode', whatFor: 'might need it someday' }).needed, false);
on('   ja põhjendus nimetab välja ÄRA',
   K.isNeeded({ pick: 'personalCode', whatFor: 'statistics' })
     .reason.includes('personalCode'), true);
on('★ seadusest tulenev on vajalik',
   K.isNeeded({ pick: 'amount', whatFor: 'required by law' }).needed, true);

on('★ tähtaegu on viis', Object.keys(K.DEADLINES).length, 5);
on('★★ ostu kirje 7 aastat — raamatupidamise seadus',
   K.DEADLINES.order_record.includes('7 aastat'), true);
on('★ veebiserveri logi 30 päeva', K.DEADLINES.web_server_log.includes('30'), true);

const NOW = 1_700_000_000_000;
const entries = [
  { id: 'a', created: NOW - 40 * 86_400_000 },
  { id: 'b', created: NOW - 10 * 86_400_000 },
];
on('★★ aegunud kirjed leitakse tähtaja järgi',
   K.expired(entries, { now: NOW, deadlineMs: 30 * 86_400_000 }).map((x) => x.id), ['a']);
on('★ värsked jäävad',
   K.expired(entries, { now: NOW, deadlineMs: 365 * 86_400_000 }).length, 0);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
