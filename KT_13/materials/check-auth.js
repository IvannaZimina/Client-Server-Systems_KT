// C13 Ex2 — ETTE ANTUD proovijooks.  node check-auth.js
import { createHash } from 'node:crypto';
import { makeAdmin, makeClient, clearAll, closeAll } from './firebase-emulator.js';
import { createUserWithEmailAndPassword, signInAnonymously } from 'firebase/auth';
import * as A from '../cloud/auth.js';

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
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

await clearAll();
const a = makeAdmin();
const k = makeClient();

// ── 1. ★★ ID-MÄRK ON JWT, MILLE ALLKIRJASTAS KEEGI TEINE ────────────────
const creator = await createUserWithEmailAndPassword(k.auth, 'mari@piletikassa.ee', 'parool12345');
const token = await creator.user.getIdToken();
on('★ märgil on kolm osa nagu igal JWT-l (C11 Ex3)', token.split('.').length, 3);
const body = JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString('utf8'));
on('★★ ja sisu on LOETAV ilma ühegi võtmeta', body.email, 'mari@piletikassa.ee');

const checked = await a.auth.verifyIdToken(token);
on('★★ Admin SDK loeb märgist sama uid (emulaatoris allkirja EI kontrollita)',
   checked.uid, creator.user.uid);
on('★ vale märk lükatakse tagasi',
   await a.auth.verifyIdToken('prügi.prügi.prügi').then(() => 'passed', () => 'rejected'),
   'rejected');

// ── 2. VAHEVARA ─────────────────────────────────────────────────────────
const auth = A.makeAuth({ adminAuth: a.auth });
const pathPair = (p) => ({ headers: p ? { authorization: `Bearer ${p}` } : {} });

const p1 = pathPair(token);
await auth(p1, {}, () => {});
on('★ vahevara lisab kasutaja päringule', p1.user.id, creator.user.uid);
on('   koos e-postiga', p1.user.email, 'mari@piletikassa.ee');
on('★ ja rolliks on vaikimisi kasutaja', p1.user.role, 'user');

const p2 = pathPair(null);
await auth(p2, {}, () => {});
on('★★ ilma märgita on kasutaja NULL, mitte undefined', p2.user, null);

const p3 = pathPair('prügi.prügi.prügi');
await auth(p3, {}, () => {});
on('★ vale märk -> kasutaja null', p3.user, null);
on('   ja viga jääb päringule kirja', typeof p3.authError, 'string');

// ── 3. ★★★ KOHANDATUD NÕUDED ────────────────────────────────────────────
await A.setRole(a.auth, creator.user.uid, 'admin');
const oldToken = await creator.user.getIdToken();          // ILMA sunnitud värskenduseta
const oldContent = await a.auth.verifyIdToken(oldToken);
console.log(`   roll seatud „admin“; VANAS märgis on roll: ${oldContent.role ?? '(puudub)'}`);
on('★★★ VANA märk ei tea uuest rollist midagi', oldContent.role, undefined);

const newToken = await creator.user.getIdToken(true);        // SUNNITUD värskendus
const newContent = await a.auth.verifyIdToken(newToken);
on('★★★ alles VÄRSKENDATUD märgis on roll kohal', newContent.role, 'admin');

const p4 = pathPair(newToken);
await auth(p4, {}, () => {});
on('★ ja vahevara loeb ta märgist, mitte andmebaasist', p4.user.role, 'admin');

on('★★ tundmatu roll VISKAB, ei lähe vaikselt läbi',
   await A.setRole(a.auth, creator.user.uid, 'god')
     .then(() => 'passed', (e) => e.constructor.name),
   'RangeError');
on('★★ korraldaja EI OLE globaalne roll — ta on seos sündmusega (Ex3)',
   await A.setRole(a.auth, creator.user.uid, 'organizer')
     .then(() => 'passed', (e) => e.constructor.name),
   'RangeError');

// ★★ setCustomUserClaims KIRJUTAB ÜLE — meie funktsioon säilitab teised.
await a.auth.setCustomUserClaims(creator.user.uid, { role: 'user', favouriteColour: 'sinine' });
await A.setRole(a.auth, creator.user.uid, 'admin');
const claims = (await a.auth.getUser(creator.user.uid)).customClaims;
console.log(`   sinu setRole pärast nõudeid { role: user, favouriteColour: sinine }: ` +
            `role ${claims.role}, favouriteColour ${claims.favouriteColour ?? '(kadunud)'}`);
on('★★ rolli muutmine EI KUSTUTA teisi nõudeid',
   [claims.role, claims.favouriteColour], ['admin', 'sinine']);
on('★ nõuete piirid on kirjas', A.CLAIM_LIMITS.size.includes('1000'), true);

// ── 4. ★★ ANONÜÜMNE EI OLE „SISSE LOGIMATA“ ─────────────────────────────
const anon = makeClient();
const anonUser = await signInAnonymously(anon.auth);
const anonContent = await a.auth.verifyIdToken(await anonUser.user.getIdToken());
console.log(`   anonüümsel on PÄRIS uid: ${anonContent.uid.slice(0, 8)}, ` +
            `pakkuja: ${anonContent.firebase.sign_in_provider}`);
on('★★ anonüümsel on päris uid ja päris märk', typeof anonContent.uid, 'string');
on('★★★ ja „request.auth != null“ on tema jaoks TÕENE',
   anonContent.uid !== null && anonContent.uid !== undefined, true);
on('★★★ seepärast tuvastatakse ta eraldi',
   A.isStrongEnough(anonContent).ok, false);
on('   ja põhjendus ütleb, MIKS',
   A.isStrongEnough(anonContent).reason.includes('anonüümne'), true);
on('★ päris konto läbib', A.isStrongEnough(checked).ok, true);
on('★★ aga e-posti kinnituse nõudega ei läbi (emulaatoris ei ole kinnitatud)',
   A.isStrongEnough(checked, { requireEmailVerified: true }).ok, false);
on('★ sisse logimata -> ei', A.isStrongEnough(null).ok, false);

// ── 5. PAKKUJAD JA ÕIGUSED ──────────────────────────────────────────────
on('★ viie pakkuja kompromissid on kirjas', Object.keys(A.PROVIDERS).length, 5);
on('★★ anonüümne seob SEADMEGA', A.PROVIDERS.anonymous.binds, 'SEADMEGA');
on('★★ ja anonüümse konto sidumise tee on kirjas', A.ANON_PATH.length, 4);
on('   linkWithCredential säilitab SAMA uid',
   A.ANON_PATH.some((x) => x.includes('SEOB sama uid')), true);

// ★★ Otsus tuleb sellest, mida vahevara PÄRIS märgist päringule pani.
on('★★ Auth ütleb KES; mida sa tohid, on ikka sinu asi',
   A.requireAccess(p1, { role: 'admin' }).code, 403);
on('★ märgita -> 401', A.requireAccess(p2).code, 401);
on('★★ vigane märk -> 401, ja täpne põhjus EI LÄHE vastusesse',
   [A.requireAccess(p3).code, A.requireAccess(p3).err], [401, 'märk ei kehti']);

const p5 = pathPair(await anonUser.user.getIdToken());
await auth(p5, {}, () => {});
on('★★ vahevara paneb pakkuja kirja', p5.user?.provider, 'anonymous');
const anonAccess = A.requireAccess(p5);
cellOk('★★★ ligipääs: kood ja põhjendus', 'anonüümne',
       JSON.stringify([anonAccess.code, String(anonAccess.err).includes('anonüümne')]),
       'ced5b1101d23');

cellOk('★★ ligipääs, kui kinnitust nõutakse: kood', 'kinnitamata e-post',
       String(A.requireAccess(p4, { role: 'admin', requireEmailVerified: true }).code),
       '8d8c887d9d32');
await a.auth.updateUser(creator.user.uid, { emailVerified: true });
const p6 = pathPair(await creator.user.getIdToken(true));
await auth(p6, {}, () => {});
on('★ kinnitatud e-post ja roll nõudest läbivad',
   A.requireAccess(p6, { role: 'admin', requireEmailVerified: true }).ok, true);

await clearAll();
await closeAll();
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
