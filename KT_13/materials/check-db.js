// C13 Ex1 — ETTE ANTUD proovijooks.  node check-db.js
//
// ★★ SIIN ON KOGU C13 TÄHTSAIM MÕÕTMINE: sama kirjutus võõrasse
//    dokumenti, kliendi SDK-ga ja Admin SDK-ga.
import { makeAdmin, makeClient, clearAll, setRules, closeAll }
  from './firebase-emulator.js';
import { signInWithCustomToken } from 'firebase/auth';
import { doc, setDoc } from 'firebase/firestore';
import * as B from '../cloud/db.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 90000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. MIDA PLATVORM TEEB JA MILLE EEST SA MAKSAD ───────────────────────
on('★ platvorm teeb viis asja', B.DOES_IT.length, 5);
on('★★ ja hind ei ole raha, vaid SÕLTUVUS', B.PAYS.length, 5);
on('★★ turvaloogika elab REEGLIKEELES — teda ei saa kaasa võtta',
   B.PAYS.some((x) => x.includes('REEGLIKEELES')), true);
on('★★ ja hind kasvab LUGEMISTE arvuga',
   B.PAYS.some((x) => x.includes('LUGEMISTE')), true);

// ── 2. ★★★ KAKS SDK-d, KAKS TURVAMUDELIT ────────────────────────────────
on('★★ kliendi SDK-d PIIRAVAD reeglid', B.SDK.client.limits.includes('REEGLID'), true);
on('★★★ Admin SDK-d EI PIIRA MITTE MISKI',
   B.SDK.admin.limits.includes('MITTE MISKI'), true);
on('★★ apiKey EI OLE saladus', B.SDK.client.key.includes('AVALIK'), true);
on('★★★ teenusekonto JSON ON saladus', B.SDK.admin.key.includes('SALADUS'), true);
on('★ brauserisse käib kliendi SDK', B.suitableSdk({ where: 'browser' }), 'client');
on('★ serverisse admin', B.suitableSdk({ where: 'server', what: 'report' }), 'admin');

// ★★★ JA NÜÜD PÄRISELT, EMULAATORI VASTU.
await clearAll();
const a = makeAdmin();
await a.auth.createUser({ uid: 'k-mari' });
await a.auth.createUser({ uid: 'k-jaan' });
await setRules(`rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /users/{uid} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }
  }
}`);

const k = makeClient();
await signInWithCustomToken(k.auth, await a.auth.createCustomToken('k-mari'));

const allows = (l) => l.then(() => 'ALLOWED', () => 'DENIED');
const clientOwn = await allows(setDoc(doc(k.db, 'users', 'k-mari'), { name: 'Mari' }));
const clientForeign = await allows(setDoc(doc(k.db, 'users', 'k-jaan'), { name: 'X' }));
const adminOnForeign = await allows(a.db.collection('users').doc('k-jaan').set({ name: 'X' }));

console.log(`   SAMA kirjutus võõrasse dokumenti:  kliendi SDK ${clientForeign}  |  ` +
            `Admin SDK ${adminOnForeign}`);
on('★ kliendi SDK oma dokumenti: lubatud', clientOwn, 'ALLOWED');
on('★★★ kliendi SDK VÕÕRASSE: KEELATUD', clientForeign, 'DENIED');
on('★★★ Admin SDK SAMASSE dokumenti: LUBATUD — reeglid ei kehti temale',
   adminOnForeign, 'ALLOWED');
on('★★ ja seepärast on Admin SDK reegel kirjas',
   B.ADMIN_RULE.includes('kontrolli ISE'), true);

// ── 3. SPARK-PLAAN ──────────────────────────────────────────────────────
on('★★ Cloud Functions EI OLE Spark-plaanil', B.SPARK.functions.includes('EI OLE'), true);
on('★★ ka Cloud Storage EI OLE Spark-plaanil — ta vajab Blaze-plaani',
   [B.SPARK.storage.includes('EI OLE'), B.SPARK.storage.includes('Blaze')], [true, true]);
on('★ Firestore\'i päevane lugemiste kvoot on kirjas',
   B.SPARK.firestore.includes('50 000'), true);

// ★★ „50 000 lugemist“ ei ole palju — ARVUTAME.
const one = B.readsPerDay({ listenerCount: 1, docCount: 100,
                               changesPerHourPerDoc: 60 });
console.log(`   ÜKS kuulaja 100 dokumendil, iga dokument muutub kord minutis: ` +
            `${one.total} lugemist päevas (kvoot 50 000)`);
on('★★★ ÜKS kuulaja sööb päevase kvoodi üle', B.fitsSpark(one.total), false);
on('   ja esimene teade üksi on 100 lugemist', one.first, 100);
on('★★ arv klapib kommentaariga: 100 + 100 × 60 × 24', one.total, 144_100);
on('★ väike kasutus mahub',
   B.fitsSpark(B.readsPerDay({ listenerCount: 1, docCount: 10,
                                    changesPerHourPerDoc: 2 }).total), true);

// ── 4. MIS EI KAO, VAID KOLIB ───────────────────────────────────────────
on('★ kuus C06-C12 teemat on uue koha saanud', Object.keys(B.WHERE_IT_WENT).length, 6);
on('★★ õigused kolivad reeglitesse — ja SAMA viga on seal võimalik',
   B.WHERE_IT_WENT['permissions and IDOR (C11 Ex5)'].includes('SAMA viga'), true);
on('★★ sageduspiirang EI OLE enam sinu kood',
   B.WHERE_IT_WENT['rate limiting (C12 Ex4)'].includes('MITTE sinu kood'), true);


// ── 5. ★★★ ADMIN SDK VAJAB OMA TURVAVÕRKU ───────────────────────────────
// ★★ Sama kirjutus, mille reegel kliendi käest keelas, tuleb serveris ISE
//    keelata — ja siin on mõlemad kõrvuti ühe ja sama andmestiku peal.
await a.db.collection('orders').doc('o-1').set(
  { userId: 'k-mari', eventId: 's-avapidu', seats: 2, state: 'pending', cost: 24 });

const guard = B.makeAdminGuard({ adminDb: a.db });
const own = await guard.read({ collectionName: 'orders', id: 'o-1', askerUid: 'k-mari' });
const foreign = await guard.read({ collectionName: 'orders', id: 'o-1', askerUid: 'k-jaan' });
const asAdmin = await guard.read({ collectionName: 'orders', id: 'o-1',
                                    askerUid: 'k-jaan', askerRole: 'admin' });
const withoutGuard = (await a.db.collection('orders').doc('o-1').get()).exists;

console.log(`   SAMA dokument Admin SDK-ga: kaitseta ${withoutGuard ? 'LOETUD' : 'ei leitud'} | ` +
            `kaitsega omanik ${own.ok ? 'ALLOWED' : own.code} | ` +
            `võõras ${foreign.ok ? 'ALLOWED' : foreign.code}`);
on('★★★ ilma kaitseta LOEB Admin SDK võõra ostu ilma ühegi küsimuseta',
   withoutGuard, true);
on('★ kaitsega loeb omanik oma ostu', [own.ok, own.data.seats], [true, 2]);
on('★★★ ja VÕÕRAS saab 404 nagu olematu (loeng 11) — reeglid siia ei ulatu, kood ulatub',
   foreign.code, 404);
on('★★ tõestatud admin näeb kõike', asAdmin.ok, true);
on('★ olematu dokument on 404',
   (await guard.read({ collectionName: 'orders', id: 'missing', askerUid: 'k-mari' })).code, 404);

// ★★★ JA KIRJUTUS ON OHTLIKUM: ka OMANIK ei tohi kõiki välju muuta.
const allowed = await guard.modify({ collectionName: 'orders', id: 'o-1', askerUid: 'k-mari',
                                     change: { seats: 3 }, allowedFields: ['seats'] });
const bulk = await guard.modify({ collectionName: 'orders', id: 'o-1', askerUid: 'k-mari',
                                       change: { seats: 3, cost: 0, state: 'paid' },
                                       allowedFields: ['seats'] });
console.log(`   massiline omistamine (hind ja seis kaasa): ` +
            `${bulk.ok ? 'LÄBI' : bulk.code} — keelatud välju ` +
            `${bulk.denied?.length ?? 0}`);
on('★ lubatud väli muutub', allowed.ok, true);
on('★★★ hind ja seis kaasa -> 400 (massiline omistamine, C12 Ex3)',
   [bulk.ok, bulk.code], [false, 400]);
on('★★ ja veateade NIMETAB keelatud väljad', bulk.denied, ['cost', 'state']);
on('★★ võõras ei saa muuta ka lubatud välja',
   (await guard.modify({ collectionName: 'orders', id: 'o-1', askerUid: 'k-jaan',
                         change: { seats: 9 }, allowedFields: ['seats'] })).code, 404);
const adminModify = await guard.modify({ collectionName: 'orders', id: 'o-1', askerUid: 'k-jaan',
                                         askerRole: 'admin', change: { seats: 4 },
                                         allowedFields: ['seats'] });
on('★★ tõestatud admin muudab ka võõra ostu lubatud välja',
   [adminModify.ok, (await a.db.collection('orders').doc('o-1').get()).data().seats], [true, 4]);
on('★★ ja lõks on kirjas', B.ADMIN_TRAP.includes('IDOR'), true);

await clearAll();
await closeAll();
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
