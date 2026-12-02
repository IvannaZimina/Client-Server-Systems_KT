// C13 Ex5 — ETTE ANTUD proovijooks.  node check-functions.js
import { makeAdmin, clearAll, closeAll } from './firebase-emulator.js';
import * as F from '../cloud/functions.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. KAKS PÄÄSTIKUT ───────────────────────────────────────────────────
on('★ kaks päästikulaadi on kirjeldatud', Object.keys(F.TRIGGERS).length, 2);
on('★★ HTTP sobib sellele, mida reeglid EI SAA teha',
   F.TRIGGERS.http.fits.includes('EI SAA'), true);
on('★★ ja lugemine, mida klient ise saab, on lisatasu ilma kasuta',
   F.TRIGGERS.http.badFor.includes('lisatasu'), true);
on('★★★ päästik EI SAA halba kirjutust ära hoida — ta jookseb PÄRAST',
   F.TRIGGER_LIMIT.includes('PÄRAST'), true);
on('   ja ennetamine on reeglite töö', F.TRIGGER_LIMIT.includes('reeglite'), true);

// ── 2. ★★★ IDEMPOTENTSUS: märk ja päästik päris Firestore'i vastu, osa 6 ──
on('★ märkide kollektsioon on nimetatud', typeof F.MARKERS, 'string');
on('★★ ja loendurit ei liideta lugemisega', F.COUNTER.correct.includes('increment'), true);
on('   kaks päästikut kaotaks ühe', F.COUNTER.wrong.includes('kaotavad'), true);

// ── 3. KÜLMKÄIVITUS ─────────────────────────────────────────────────────
on('★ kolm asja teevad külmkäivituse hullemaks', F.COLD_START.increases.length, 3);
on('★★ suur sõltuvuste puu on üks neist (C12 Ex5)',
   F.COLD_START.increases.some((x) => x.includes('sõltuvuste')), true);
on('★★★ ühendus hoitakse mooduli muutujas ja luuakse laisalt esimesel kutsel',
   [F.CONNECTION_PLACE.correct.includes('mooduli muutujas'),
    F.CONNECTION_PLACE.correct.includes('laisalt')], [true, true]);
on('   ja vale variant teeb raske töö juba mooduli tipus',
   F.CONNECTION_PLACE.wrong.includes('mooduli tipus'), true);

// ── 4. EMULAATORID ──────────────────────────────────────────────────────
on('★ kuue emulaatori pordid on kirjas', Object.keys(F.EMULATORS).length, 6);
on('★★ kolm asja on emulaatoris TEISITI', F.EMULATOR_DIFFERS.length, 3);
on('★★★ komposiitindeksid on nende hulgas (C10 Ex4 leidis selle)',
   F.EMULATOR_DIFFERS.some((x) => x.includes('Komposiitindeksid') ||
                                  x.includes('komposiitindeksid')), true);
on('★★ ja kolmas, külmkäivitus, on sinu mõõtmisest lisatud',
   F.EMULATOR_DIFFERS.some((x) => x.includes('lmkäivitus')), true);
on('★ andmeid saab eksportida ja importida',
   [F.DATA.exportCmd.includes('export'), F.DATA.importCmd.includes('import')], [true, true]);

// ── 5. ★★★ BLAZE JA LÕPUTU TSÜKKEL ──────────────────────────────────────
on('★★ Functions vajab kaarti', F.BLAZE.claim, 'pangakaart');
on('★★★ ja kõige kallim viga on LÕPUTU TSÜKKEL',
   F.BLAZE.risk.includes('Lõputu') || F.BLAZE.risk.includes('lõputu'), true);

const cycle = F.isCycle({ triggerPath: 'events/{id}',
                               writePath: 'events/{id}' });
on('★★★ päästik, mis kuulab ja kirjutab SAMASSE kollektsiooni, on tsükkel',
   cycle.cycle, true);
on('   ja põhjendus nimetab kollektsiooni ära',
   cycle.reason.includes('events'), true);
on('★★ teise kollektsiooni kirjutamine ei ole tsükkel',
   F.isCycle({ triggerPath: 'orders/{id}', writePath: 'events/{id}' }).cycle, false);
on('★ ja põhjendust siis ei ole',
   F.isCycle({ triggerPath: 'a/{id}', writePath: 'b/{id}' }).reason, null);
on('★★ alamkollektsiooni päästik, mis kirjutab VANEMASSE, ei ole tsükkel (loengu bookingCounter)',
   F.isCycle({ triggerPath: 'events/{id}/seats/{seatId}', writePath: 'events/{id}' }).cycle, false);
on('★★ aga kirjutus SAMASSE alamkollektsiooni on',
   F.isCycle({ triggerPath: 'events/{id}/seats/{seatId}', writePath: 'events/s1/seats/r1' }).cycle,
   true);


// ── 6. ★★★ PÄÄSTIK PÄRISELT: SAMA SÜNDMUS MITU KORDA ─────────────────────
await clearAll();
const a = makeAdmin();
// ★★ KAKS ISENDIT: platvorm võib korduse anda teisele isendile või
//    külmkäivitusele. Mälus hoitud kaitse ei näe teise isendi sündmusi.
// ★★ Iga ühendus loetakse kokku: päästik saab ühenduse loomise funktsiooni,
//    mitte valmis ühendust.
let connections = 0;
const connect = () => { connections += 1; return a.db; };
const instanceA = F.makeTrigger({ connect });
const instanceB = F.makeTrigger({ connect });
on('★★ päästiku loomine EI ÜHENDA — ühendus luuakse alles esimesel kutsel',
   connections, 0);

const event = { eventId: 'e-1', data: { eventId: 's-avapidu', seats: 2 } };
const first = await instanceA(event);
const second = await instanceA(event);        // SAMA id, sama isend
const third = await instanceB(event);         // SAMA id, TEINE isend
const parallel = await Promise.all([          // uus sündmus, kaks isendit KORRAGA
  instanceA({ eventId: 'e-2', data: { eventId: 's-avapidu', seats: 3 } }),
  instanceB({ eventId: 'e-2', data: { eventId: 's-avapidu', seats: 3 } }),
]);

const state = (await a.db.collection('events').doc('s-avapidu').get()).data();
const markers = (await a.db.collection(F.MARKERS).get()).size;
console.log(`   viis käivitust, kaks eri sündmust, kaks isendit: müüdud kohti ` +
            `${state.changedSeats} (ilma idempotentsuseta oleks ` +
            `${2 + 2 + 2 + 3 + 3}); märke ${markers}; ühendusi ${connections}`);
on('★ esimene kord teeb töö ära', first.done, true);
on('★★★ TEINE kord sama sündmusega ei tee MIDAGI',
   [second.done, second.reason], [false, 'juba nähtud']);
on('★★★ ka TEISE isendi kaudu mitte — kaitse ei ole mälus',
   [third.done, third.reason], [false, 'juba nähtud']);
on('★★★ kahest samaaegsest kutsest teeb töö ÜKS',
   parallel.filter((r) => r.done).length, 1);
on('★★★ ja loendur näitab 5, mitte 12', state.changedSeats, 5);
on('★★ märke on üks sündmuse kohta', markers, 2);
on('★★★ viis käivitust kahes isendis lõid KAKS ühendust, mitte viis — üks isendi kohta',
   connections, 2);

// ★★★ MÄRK JA TÖÖ ON ÜKS TEHING: kukkunud töö ei jäta märki maha.
const failed = await F.applyOnce(a.db, 'e-9', () => { throw new Error('töö kukkus'); })
  .then(() => 'läbi', () => 'kukkus');
const markerAfterFailure = (await a.db.collection(F.MARKERS).doc('e-9').get()).exists;
on('★★★ töö kukkus ja märki EI JÄÄNUD — kordus saab töö ära teha',
   [failed, markerAfterFailure], ['kukkus', false]);
on('★★ ja kordus teebki', await F.applyOnce(a.db, 'e-9', () => {}), true);

// ★★ SAMA ASÜNKROONSE TÖÖGA: töö, mis kukub alles pärast ootamist, kuulub
//    samuti tehingusse — märki ei jää. Ootamata töö viga ei jõua tehinguni;
//    ta tuleb siia nimetatud veana, mitte krahhina.
process.on('unhandledRejection', (err) => {
  broken.push(`★★ töö viga jäi tehingust välja (keegi ei oodanud teda): ${err?.message ?? err}`);
});
const failedLater = await F.applyOnce(a.db, 'e-10', async () => {
  await new Promise((r) => setTimeout(r, 20));
  throw new Error('töö kukkus hiljem');
}).then(() => 'läbi', () => 'kukkus');
const markerAfterLateFailure = (await a.db.collection(F.MARKERS).doc('e-10').get()).exists;
on('★★★ asünkroonne töö kukkus ja märki EI JÄÄNUD',
   [failedLater, markerAfterLateFailure], ['kukkus', false]);

// ★★★ TSÜKLIVALVUR EI LASE PÄÄSTIKUT ÜLDSE LUUA.
let cycleError = null;
try {
  F.makeTrigger({ connect, listens: 'events', writes: 'events' });
} catch (err) { cycleError = err.message; }
on('★★★ päästik, mis kirjutaks omaenda kollektsiooni, EI SÜNNI',
   String(cycleError).includes('LÕPUTU TSÜKKEL'), true);

// ★★ JA SEADISTUS TULEB SAMAST KOHAST, KUS PORDID.
const config = F.makeFirebaseJson();
on('★★ firebase.json pordid tulevad EMULATORS pealt',
   config.emulators.firestore.port, F.EMULATORS.firestore);
on('★ SPA ümberkirjutus on kohal', config.hosting.rewrites[0].destination, '/index.html');
on('★★ ja emulaatorid saavad oma reeglid ja lähtekausta — pordist üksi ei piisa',
   [config.firestore?.rules, config.storage?.rules, config.functions?.[0]?.source],
   ['firestore.rules', 'storage.rules', 'functions']);
on('★ ja konfiguratsioon on päris JSON',
   JSON.parse(JSON.stringify(config)).emulators.auth.port, 9099);

await clearAll();
await closeAll();

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
