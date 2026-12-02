// C13 Ex3 — ETTE ANTUD proovijooks.  node check-rules.js
//
// ★★ JOOKSEB PÄRIS EMULAATORI VASTU. Reeglikomplekt pannakse peale, siis
//    proovitakse teda LUBATUD ja KEELATUD juhuga — mõlemaga.
import { makeAdmin, makeClient, clearAll, setRules, closeAll }
  from './firebase-emulator.js';
import { signInAnonymously, signInWithCustomToken } from 'firebase/auth';
import { doc, setDoc, getDoc, getDocs, collection, query, where }
  from 'firebase/firestore';
import { createHash } from 'node:crypto';
import * as R from '../cloud/rules.js';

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

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 90000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s — kas emulaator töötab?`);
  process.exit(1);
}, WATCHDOG_MS);

const allows = (promise) => promise.then(() => 'ALLOWED', () => 'DENIED');

await clearAll();
const a = makeAdmin();

// Kolm kasutajat. Korraldaja EI OLE roll — ta on seos sündmusega
// (`organizerId`), nii et „k-organizer“ ja „k-basic“ on tavalised kontod.
// Kohandatud nõue on ainult globaalsel süsteemihalduril.
await a.auth.createUser({ uid: 'k-organizer', email: 'k@piletikassa.ee' });
await a.auth.createUser({ uid: 'k-basic', email: 't@piletikassa.ee' });
await a.auth.createUser({ uid: 'k-admin', email: 'h@piletikassa.ee' });
await a.auth.setCustomUserClaims('k-admin', { role: 'admin' });

const signIn = async (uid) => {
  const k = makeClient();
  await signInWithCustomToken(k.auth, await a.auth.createCustomToken(uid));
  return k;
};
const uOrganizer = await signIn('k-organizer');
const uNormal = await signIn('k-basic');
const uAdmin = await signIn('k-admin');
const uAnon = makeClient();
await signInAnonymously(uAnon.auth);

// ── 1. ★★★ „KÕIK LUBATUD“ — KÕIGE LEVINUM VIGA ──────────────────────────
await setRules(R.ALL_ALLOWED);
const out = makeClient();          // MITTE sisse logitud
const allReads = await allows(getDoc(doc(out.db, 'users', 'k-basic')));
const allWrites = await allows(setDoc(doc(out.db, 'users', 'k-basic'),
                                           { name: 'RÜNDAJA' }));
console.log(`   „kõik lubatud“: sisse logimata lugemine ${allReads}, ` +
            `kirjutamine ${allWrites}`);
on('★★★ „if true“ lubab SISSE LOGIMATA lugeda', allReads, 'ALLOWED');
on('★★★ ja ka KIRJUTADA võõrasse dokumenti', allWrites, 'ALLOWED');

// ── 2. ★★ „AINULT SISSELOGITUD“ EI OLE PALJU PAREM ──────────────────────
await setRules(R.ONLY_SIGNED_IN);
const anonWrote = await allows(setDoc(doc(uAnon.db, 'users', 'k-basic'),
                                           { name: 'ANONÜÜM' }));
console.log(`   „if request.auth != null“: ANONÜÜMNE kirjutas võõrasse: ${anonWrote}`);
on('★★★ anonüümne sisselogimine annab „sisselogitu“ õigused', anonWrote, 'ALLOWED');
on('★ ja sisse logimata ikkagi ei saa',
   await allows(setDoc(doc(out.db, 'users', 'x'), { a: 1 })), 'DENIED');

// ── 3. ★★ ÕIGED REEGLID ─────────────────────────────────────────────────
await setRules(R.TICKETS);

on('★ oma profiil: LUBATUD',
   await allows(setDoc(doc(uNormal.db, 'users', 'k-basic'), { name: 'Tavaline' })),
   'ALLOWED');
on('★★★ VÕÕRAS profiil: KEELATUD',
   await allows(setDoc(doc(uNormal.db, 'users', 'k-organizer'), { name: 'X' })),
   'DENIED');
on('★★ ka anonüümne ei pääse võõrasse profiili',
   await allows(setDoc(doc(uAnon.db, 'users', 'k-basic'), { name: 'X' })),
   'DENIED');

on('★★ sisseloginu loob sündmuse ja on selle korraldaja',
   await allows(setDoc(doc(uOrganizer.db, 'events', 's1'),
     { name: 'Sügiskontsert', organizerId: 'k-organizer' })), 'ALLOWED');
on('★★★ sündmust EI SAA luua TEISE inimese nimele',
   await allows(setDoc(doc(uOrganizer.db, 'events', 's2'),
     { name: 'X', organizerId: 'someone-else' })), 'DENIED');
on('★★ ka teine kasutaja loob oma sündmuse — rolli ei ole vaja',
   await allows(setDoc(doc(uNormal.db, 'events', 's3'),
     { name: 'Teine', organizerId: 'k-basic' })), 'ALLOWED');
cellOk('★ sündmuse lugemine', 'sündmus, sisse logimata',
       await allows(getDoc(doc(out.db, 'events', 's1'))), '54befdcb1baf');
on('★★★ TEISE sündmuse korraldaja EI MUUDA võõrast sündmust (IDOR)',
   await allows(setDoc(doc(uNormal.db, 'events', 's1'),
     { name: 'ÜLE VÕETUD', organizerId: 'k-basic' })), 'DENIED');
on('★ süsteemihaldur (nõue admin) muudab mis tahes sündmust',
   await allows(setDoc(doc(uAdmin.db, 'events', 's1'),
     { name: 'Sügiskontsert (parandatud)', organizerId: 'k-organizer' })), 'ALLOWED');

on('★★ alamkollektsioon vajab OMA plokki — korraldaja kirjutab kohti',
   await allows(setDoc(doc(uOrganizer.db, 'events/s1/seats', 'r1n1'),
     { row: 1, number: 1, changed: false })), 'ALLOWED');
on('★★★ TEISE sündmuse korraldaja EI KIRJUTA selle kohti (IDOR)',
   await allows(setDoc(doc(uNormal.db, 'events/s1/seats', 'r1n2'),
     { row: 1, number: 2 })), 'DENIED');

await setDoc(doc(uNormal.db, 'orders', 'o1'), { userId: 'k-basic', amount: 24 });
cellOk('★★★ ostu muutmine', 'oma ost, muutmine',
       await allows(setDoc(doc(uNormal.db, 'orders', 'o1'),
         { userId: 'k-basic', amount: 1 })), '826adff51512');
on('★★ ja võõrast ostu ei saa lugeda',
   await allows(getDoc(doc(uOrganizer.db, 'orders', 'o1'))), 'DENIED');

// ── 4. ★★★ REEGEL EI OLE FILTER ─────────────────────────────────────────
const allOrders = await allows(getDocs(collection(uNormal.db, 'orders')));
const ownOrders = await allows(getDocs(query(collection(uNormal.db, 'orders'),
                                           where('userId', '==', 'k-basic'))));
console.log(`   päring KÕIGI ostude peale: ${allOrders}  |  ` +
            `OMA ostude peale: ${ownOrders}`);
on('★★★ filtrita päring KUKUB TERVIKUNA, mitte ei jäta ridu välja',
   allOrders, 'DENIED');
on('★★★ ja sama päring OMA filtriga läheb läbi', ownOrders, 'ALLOWED');

on('★ ja seda saab ette kontrollida',
   R.queryMatchesRule({ collectionName: 'orders', filters: [], userId: 'k1' }).ok, false);
on('★ oma filtriga sobib',
   R.queryMatchesRule({ collectionName: 'orders', userId: 'k1',
     filters: [{ field: 'userId', op: '==', value: 'k1' }] }).ok, true);

// ── 5. resource JA request.resource ─────────────────────────────────────
on('★★ create juures on resource NULL',
   R.TWO_RESOURCE['resource.data'].includes('create juures NULL'), true);
on('★★ delete juures on request.resource NULL',
   R.TWO_RESOURCE['request.resource.data'].includes('delete juures NULL'), true);
on('★ ja levinud viga on kirjas', R.TWO_RESOURCE.commonMistake.includes('create'), true);

// ── 6. TESTIJUHUD JA KATVUS ─────────────────────────────────────────────
const cases = R.testCases({ path: 'users/k1', ownerUid: 'k1', foreignUid: 'k2' });
on('★★ iga reegli kohta on VIIS juhtu, mitte üks', cases.length, 5);
on('★★★ ja neist KOLM on KEELATUD-ootusega',
   cases.filter((j) => j.expected === 'DENIED').length, 3);

const uncovered = R.uncoveredBlocks(R.TICKETS, ['/users/{uid}']);
on('★★ katmata plokid leitakse üles', uncovered.length, 3);
on('   ja puudutatud plokk ei ole nende hulgas',
   uncovered.includes('/users/{uid}'), false);
on('★★★ pesas plokk loetakse TÄISTEEGA — ilma vanemata „/seats/…“ teda ei kata',
   R.uncoveredBlocks(R.TICKETS,
     ['/users/{uid}', '/events/{id}', '/orders/{id}', '/seats/{seatId}']),
   ['/events/{id}/seats/{seatId}']);
on('★ kõigi puudutamisel jääb nimekiri tühjaks — kohtade tee on see, kuhu ülal kirjutati',
   R.uncoveredBlocks(R.TICKETS,
     ['/users/{uid}', '/events/{id}', '/events/s1/seats/r1n1', '/orders/{id}']).length, 0);
on('★★ tasane reegel sama tee peal on sama plokk, ja kõrvuti plokid ei lähe pessa',
   R.uncoveredBlocks(`rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /events/{id} { allow read: if true; }
    match /events/{id}/seats/{seatId} { allow read: if true; }
  }
}`, ['/events/s1', '/events/s1/seats/r1n1']).length, 0);


// ── 7. ★★★ ANDMEKIHT: REAALAEG ILMA ÜHEGI SERVERITA ─────────────────────
const wait = async (condition, ms = 5000) => {
  const end = Date.now() + ms;
  while (!condition() && Date.now() < end) await new Promise((r) => setTimeout(r, 40));
  return condition();
};

await setRules(R.TICKETS);
const layer = R.makeDataLayer(uNormal.db, { userId: 'k-basic' });
const messages = [];
const stop = layer.listenMyOrders((message) => messages.push(message));
on('★ kuulaja saab esimese teate ilma ühegi päringuta',
   await wait(() => messages.length >= 1), true);

// ★★ ESIMENE TEADE ON TÄISSEIS — kõik sobivad dokumendid korraga, ja
//    seepärast ongi ta kõige kallim teade (Ex1, Ex6).
// ★ Vigane päring EI TOHI siin krahhi anda — ta peab olema NIMETATUD
//   kontroll, muidu ei tea lugeja, mis kukkus.
on('★★★ esimene teade ei ole viga', messages[0].err ?? null, null);
const initialDocs = messages[0].all?.length ?? -1;
console.log(`   esimene teade tõi ${initialDocs} dokumenti (täisseis), ` +
            `muutusi ${messages[0].changeCount}`);
on('★★ ja esimeses teates on muutusi täpselt nii palju kui dokumente',
   messages[0].changeCount, initialDocs);
on('★ teade ütleb, kas andmed tulid vahemälust', typeof messages[0].fromCache, 'boolean');

// ★★★ VEATEE: päring võõraste ostude peale on reegli järgi keelatud. Kuulaja
//     peab selle ütlema NIMETATUD teatena, mitte vaikima ega krahhima.
const foreignMessages = [];
const stopForeign = R.makeDataLayer(uNormal.db, { userId: 'k-organizer' })
  .listenMyOrders((message) => foreignMessages.push(message));
on('★★★ keelatud päring tuleb VEATEELT nimetatud veana',
   await wait(() => foreignMessages.length >= 1) && foreignMessages[0].err, 'permission-denied');
stopForeign();

const beforeBuy = messages.length;
const buyResult = await layer.buy('s-avapidu', 2).then(() => 'ALLOWED',
                                                       (err) => err.code ?? 'ERROR');
on('★ oma ost kirjutub — reegel nõuab, et userId oleks sinu oma',
   buyResult, 'ALLOWED');
on('★★★ ja KIRJUTUS jõuab kuulajani ise — see on kogu reaalaeg',
   await wait(() => messages.length > beforeBuy), true);
on('★★ viimane teade kannab ÜHTE muutust, mitte tervet nimekirja',
   messages.at(-1).changeCount, 1);
on('★ ja nimekirjas on üks ost rohkem', messages.at(-1).all?.length ?? -1, initialDocs + 1);

// ★★★ LÕPETAMATA KUULAJA ON KORRAGA MÄLULEKE JA ARVE.
stop();
const afterStop = messages.length;
await layer.buy('s-other', 1).catch(() => {});
await new Promise((r) => setTimeout(r, 800));
console.log(`   kuulaja sai ${afterStop} teadet; pärast LÕPETAMIST ja veel üht ostu ` +
            `${messages.length} — vahe ${messages.length - afterStop}`);
on('★★★ lõpetatud kuulaja ei saa enam teateid ega loe enam',
   messages.length, afterStop);
on('★★ aga andmed on ikka olemas — kuulaja lõpetamine ei kustuta midagi',
   await layer.myOrders().then((x) => x.length, (err) => err.code ?? 'ERROR'),
   initialDocs + 2);
on('★★ ja hind on kirjas: esimene teade = kõik dokumendid',
   R.LISTENER_COST.includes('kõik dokumendid'), true);

await clearAll();
await closeAll();
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
