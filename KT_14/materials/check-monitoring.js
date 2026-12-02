// C14 Ex6 — ETTE ANTUD proovijooks.  node check-monitoring.js
import * as S from '../cloud/monitoring.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ PROOVIVÕTT VALETAB, KUI TEDA TAGASI EI KORRUTA ───────────────
const s = S.sampling({ eventCount: 100_000, percent: 5 });
console.log(`   100 000 päringut, proovivõtt 5%: salvestatud ${s.still}; ` +
            `naiivne loend ${s.naiveList}, itemCount-iga ${s.scaledList}`);
on('★ viis protsenti sajast tuhandest on viis tuhat', s.still, 5_000);
on('★★★ naiivne loend eksib kogu ülejäänu võrra', s.naiveList, 5_000);
on('★★★ itemCount-iga korrutatud loend on ÕIGE', s.scaledList, 100_000);
on('★★ ja viga on üheksakümmend viis protsenti',
   S.countingError({ eventCount: 100_000, percent: 5 }), 95);
on('★ proovivõtuta andmetel viga puudub',
   S.countingError({ eventCount: 100_000, percent: 100 }), 0);
on('★★★ vead jäävad proovivõtust VÄLJA',
   S.SAMPLING_RULE.includes('vead ja hoiatused hoia täies mahus'), true);

// ── 2. ★★★ AUTOMAATSKALEERIMISE REEGEL: VEAD ON NÄHA ENNE KOORMUST ──────
// Eeldus: eksemplar käivitub 3 minutiga, igal eksemplaril on 10 ühendusega
// kogum, andmebaas lubab 50 ühendust.
on('★ reviewScaleRule on olemas', typeof S.reviewScaleRule, 'function');
const review = typeof S.reviewScaleRule === 'function' ? S.reviewScaleRule
  : () => ({ ok: false, problems: [] });
const env = { startMin: 3, poolSize: 10, dbConnections: 50 };
const careless = review({ min: 1, max: undefined, outCooldownMin: 0, inCooldownMin: 0 }, env);
const careful = review({ min: 2, max: 4, outCooldownMin: 5, inCooldownMin: 10 }, env);
const wide = review({ min: 2, max: 6, outCooldownMin: 5, inCooldownMin: 10 }, env);
const has = (r, word) => r.problems.some((p) => p.includes(word));

console.log(`   reegel ilma jahtumise ja piirideta: ${careless.problems.length} viga; ` +
            `jahtumise ja piiridega: ${careful.problems.length}; ` +
            `sama max 6-ga: ${wide.problems.length}`);
on('★★★ jahtumiseta ja piirideta reeglis on NELI viga', careless.problems.length, 4);
on('★★★ jahtumine lühem kui käivitus: reegel lisab üle', has(careless, 'käivitus'), true);
on('★★ sisse-skaleerimine peab olema aeglasem', has(careless, 'sisse-skaleerimine'), true);
on('★★ miinimum 1 tähendab seisakut', has(careless, 'seisak'), true);
on('★★ maksimumita kasvab ka arve', has(careless, 'arve'), true);
on('★★★ jahtumise ja piiridega reegel on korras', [careful.ok, careful.problems.length],
   [true, 0]);
on('★★ kuus eksemplari kümne ühendusega ei mahu baasi',
   [wide.problems.length, has(wide, 'ühendused')], [1, true]);
on('★ jahtumine, mis võrdub käivitusega, ei ole viga',
   review({ min: 2, max: 4, outCooldownMin: 3, inCooldownMin: 10 }, env).ok, true);
const ceiling = typeof S.maxMonthCost === 'function'
  ? S.maxMonthCost({ max: 4, eurPerInstanceDay: 0.4 }) : null;
console.log(`   maksimum 4 eksemplari, 0,40 EUR päevas: kuni ${ceiling} EUR kuus`);
on('★★ maksimum on ka kulupiir', ceiling, 48);

// ── 3. ★★★ MÄLUS OLEV SEANSS EI SKALEERU (C11) ──────────────────────────
const bad = S.doesScale({ sessionsInMemory: true, filesOnDisk: true });
const good = S.doesScale({});
console.log(`   takistusi: mälus seanss ja kettal failid -> ${bad.obstacles.length}; ` +
            `olekuta rakendus -> ${good.obstacles.length}`);
on('★★★ mälus olev seanss on takistus', bad.scales, false);
on('   ja ta on nimetatud', bad.obstacles[0].includes('ühe eksemplari mälus'), true);
on('★★ kettal olevad failid samuti', bad.obstacles[1].includes('kettal'), true);
on('★ olekuta rakendus skaleerub', good.scales, true);
on('★★ horisontaalne NÕUAB olekuta rakendust',
   S.TWO_DIRECTIONS.horizontal.limit.includes('OLEKUTA'), true);
on('★★ vertikaalne aitab ÜHE aeglase päringu vastu',
   S.TWO_DIRECTIONS.vertical.helps.includes('üks päring'), true);

// ★★ KLEEPUV SEANSS PEIDAB TAKISTUSE, EI EEMALDA TEDA.
on('★ kleepuval seansil on neli hinda', S.STICKY_COST.length, 4);
on('★★★ taaskäivitus logib välja KÕIK selle eksemplari kasutajad',
   S.STICKY_COST.some((x) => x.includes('KÕIK')), true);
on('★★ ja automaatskaleerimine ei aita',
   S.STICKY_COST.some((x) => x.includes('automaatskaleerimine')), true);

// ★★★ ÜKS EKSEMPLAR EI OLE KUNAGI PIISAV — ja põhjus ei ole koormus.
const quiet = S.instancesNeeded({ requestsPerSecond: 1, perInstance: 100 });
const busy = S.instancesNeeded({ requestsPerSecond: 500, perInstance: 100 });
console.log(`   eksemplare: 1 päring/s -> ${quiet}, 500 päringut/s -> ${busy}`);
on('★★★ ka tühjal päeval kaks eksemplari', quiet, 2);
on('★★ koormuse all vajadus + üks varuks', busy, 6);
on('★★ põhjused ei ole koormuses',
   [S.ONE_IS_NEVER_ENOUGH.length, S.ONE_IS_NEVER_ENOUGH.some((x) => x.includes('koormus'))],
   [3, false]);

// ── 4. ★★ EELARVE — SAMA ÕPPETUND, TEINE PILV ───────────────────────────
on('★★★ Azure eelarve EI PEATA teenust', S.BUDGET.does_not.includes('ei peata'), true);
on('★★ päris piir on sinu enda ehitatud', S.BUDGET.real_limit.includes('peatamine'), true);
on('★★ tudengil on piiriks krediit', S.BUDGET.forStudent.includes('krediidi lõppedes'), true);

const spend = S.spendPerMonth({ appServiceEurPerDay: 0.4, dbEurPerDay: 0.5,
                          storageGb: 50, outputGb: 300 });
console.log(`   kuu kulu: teenused ${(0.9 * 30).toFixed(2)} + hoidla ${spend.retention} + ` +
            `väljuv liiklus ${spend.output} = ${spend.total} EUR`);
on('★ hoidla 50 GB maksab alla euro', spend.retention, 0.9);
on('★★★ väljuvast liiklusest on esimesed 100 GB tasuta', spend.output, 16.2);
on('   ja kokku tuleb summa', spend.total, 44.1);
on('★★ ilma väljuva liikluseta on arve väiksem',
   S.spendPerMonth({ appServiceEurPerDay: 0.4, dbEurPerDay: 0.5,
                storageGb: 50, outputGb: 90 }).output, 0);
on('★★★ ja katsetus lõpeb rühma kustutamisega',
   S.TERMINATION_RULE.includes('ressursirühma kustutamisega'), true);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
