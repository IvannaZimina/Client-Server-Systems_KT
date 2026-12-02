// C13 Ex4 — ETTE ANTUD proovijooks.  node check-storage.js
import { createHash } from 'node:crypto';
import { makeAdmin, makeClient, clearAll, closeAll, STORAGE_HOST, PROJECT }
  from './firebase-emulator.js';
import { signInWithCustomToken } from 'firebase/auth';
import { ref, uploadBytes, getDownloadURL, deleteObject } from 'firebase/storage';
import * as H from '../cloud/storage.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

// ★ Otsus on siin SÕRMEJÄLJENA, mitte kirjas: see fail on sul käes, ja
//   otsus on sinu teha. Vale lahtri korral ütleb kontroll, MIS lahter.
const fingerprint = (s) => createHash('sha256').update(s).digest('hex').slice(0, 12);
// ★ Tunnus tekstis: kas mõni sõna (või tema algus) või üksik märk klapib.
const stemOk = (label, key, text, expected) => {
  const tokens = String(text ?? '').toLowerCase().match(/\p{L}+|[^\p{L}\s]/gu) ?? [];
  const hit = tokens.some((w) => [...w].some((_, i) =>
    fingerprint(`${key}:${w.slice(0, i + 1)}`) === expected));
  if (hit) ok++;
  else broken.push(`${label} ${key}: ${JSON.stringify(text)} ei pea paika`);
};

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 90000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

const setStorageRules = async (rules) => {
  const v = await fetch(`http://${STORAGE_HOST}/internal/setRules`, {
    method: 'PUT', headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ rules: { files: [{ name: 'storage.rules', content: rules }] } }) });
  if (!v.ok) throw new Error(`hoidla reeglid: ${v.status} ${await v.text()}`);
};

await clearAll();
const a = makeAdmin();
// Kaks korraldajat: kumbki korraldab OMA sündmust. Korraldaja on seos
// sündmusega (`organizerId` Firestore'is), mitte roll märgis.
await a.auth.createUser({ uid: 'k-organizer' });
await a.auth.createUser({ uid: 'k-basic' });
await a.db.collection('events').doc('s1')
  .set({ name: 'Sügiskontsert', organizerId: 'k-organizer' });
await a.db.collection('events').doc('s2').set({ name: 'Teine', organizerId: 'k-basic' });
await setStorageRules(H.STORAGE_RULES);

const signIn = async (uid) => {
  const k = makeClient();
  await signInWithCustomToken(k.auth, await a.auth.createCustomToken(uid));
  return k;
};
const uOrganizer = await signIn('k-organizer');
const uNormal = await signIn('k-basic');

const allows = (l) => l.then(() => 'ALLOWED', () => 'DENIED');
const image = new Uint8Array([0x89, 0x50, 0x4e, 0x47, ...new Array(200).fill(0)]);
const big = new Uint8Array(3 * 1024 * 1024);

// ── 1. ★★★ REEGLID KONTROLLIVAD SUURUST JA TÜÜPI ────────────────────────
const organizerImage = await allows(uploadBytes(
  ref(uOrganizer.storage, H.PATHS.eventImage('s1', 'cover.png')), image,
  { contentType: 'image/png' }));
const normalImage = await allows(uploadBytes(
  ref(uNormal.storage, H.PATHS.eventImage('s1', 'cover2.png')), image,
  { contentType: 'image/png' }));
const tooBig = await allows(uploadBytes(
  ref(uOrganizer.storage, H.PATHS.eventImage('s1', 'big.png')), big,
  { contentType: 'image/png' }));
const wrongType = await allows(uploadBytes(
  ref(uOrganizer.storage, H.PATHS.eventImage('s1', 'evil.html')), image,
  { contentType: 'text/html' }));

const ownEventImage = await allows(uploadBytes(
  ref(uNormal.storage, H.PATHS.eventImage('s2', 'cover.png')), image,
  { contentType: 'image/png' }));

console.log(`   sündmuse pilt: korraldaja ${organizerImage}, teise sündmuse korraldaja ` +
            `${normalImage}, 3 MB ${tooBig}, text/html ${wrongType}`);
on('★★ sündmuse korraldaja laeb pildi üles', organizerImage, 'ALLOWED');
on('★★★ TEISE sündmuse korraldaja EI SAA (IDOR)', normalImage, 'DENIED');
on('★★ aga oma sündmusele saab — korraldaja loetakse Firestore\'ist', ownEventImage, 'ALLOWED');
on('★★★ 3 MB fail keeldub — SUURUS on reeglis, mitte kliendis', tooBig, 'DENIED');
on('★★★ text/html keeldub — sisutüüp on reeglis', wrongType, 'DENIED');

// Kustutamisel request.resource puudub: suuruse ja tüübi kontroll ei tohi
// keelata korraldaja enda kustutust.
const foreignDelete = await allows(deleteObject(
  ref(uOrganizer.storage, H.PATHS.eventImage('s2', 'cover.png'))));
const ownDelete = await allows(deleteObject(
  ref(uNormal.storage, H.PATHS.eventImage('s2', 'cover.png'))));
console.log(`   sündmuse pildi kustutamine: teise sündmuse korraldaja ${foreignDelete}, ` +
            `oma sündmuse korraldaja ${ownDelete}`);
on('★★★ TEISE sündmuse pilti EI SAA kustutada', foreignDelete, 'DENIED');
on('★★ oma sündmuse pildi kustutab korraldaja ise', ownDelete, 'ALLOWED');

const ownFile = await allows(uploadBytes(
  ref(uNormal.storage, H.PATHS.userFile('k-basic', 'x.png')), image,
  { contentType: 'image/png' }));
const foreignFile = await allows(uploadBytes(
  ref(uNormal.storage, H.PATHS.userFile('k-organizer', 'x.png')), image,
  { contentType: 'image/png' }));
on('★ oma kausta saab', ownFile, 'ALLOWED');
on('★★★ võõrasse kausta EI SAA', foreignFile, 'DENIED');

const unknownPath = await allows(uploadBytes(
  ref(uOrganizer.storage, 'random/place/file.png'), image, { contentType: 'image/png' }));
on('★★★ tee, mille juurde keegi ei mõelnud, on KEELATUD', unknownPath, 'DENIED');

// ── 2. ★★ ALLALAADIMISLINK ON SALADUS ───────────────────────────────────
const link = await getDownloadURL(ref(uOrganizer.storage, H.PATHS.eventImage('s1', 'cover.png')));
on('★ link sisaldab märki', link.includes('token='), true);
const out = await fetch(link).then((v) => v.status);
console.log(`   allalaadimislink SISSE LOGIMATA päringuga: HTTP ${out}`);
on('★★★ link töötab SISSE LOGIMATA — ta ON ligipääs', out, 200);
on('★★ ja ta EI AEGU ise', H.LINK_KIND.expires.includes('EI AEGU'), true);
stemOk('★★ arve ja pileti jaoks sobiv link', 'badFor', H.LINK_KIND?.badFor, '1e9e6d692747');
on('★ avaliku pildi jaoks sobib getDownloadURL',
   H.pickLinkKind({ isPublic: true, mustExpire: false }), 'getDownloadURL');
on('★ aeguma pidav link nõuab serverit',
   H.pickLinkKind({ isPublic: true, mustExpire: true }).includes('server'), true);

// ── 3. TEE JA FAILINIMI ─────────────────────────────────────────────────
on('★ sündmuse tee kuju', H.PATHS.eventImage('s1', 'a.png'), 'events/s1/a.png');
on('★★ kasutaja tee kannab uid-d — muidu ei saa reegel omanikku kontrollida',
   H.PATHS.userFile('k1', 'a.png'), 'users/k1/a.png');

const safe = H.safePath('k1', '../../etc/passwd.png', 'abc123');
on('★★★ failinime EI VÕETA kliendilt', safe.path, 'users/k1/abc123.png');
on('★★ algne nimi läheb METAANDMETESSE',
   safe.metadata.customMetadata.originalName, '../../etc/passwd.png');
on('★ tundmatu laiend -> .bin', H.safePath('k1', 'evil.exe', 'x').path, 'users/k1/x.bin');

on('★★ contentType tuleb KLIENDILT ja teda saab valetada',
   H.CONTENT_TYPE_WARNING.includes('kliendilt'), true);

// ── 4. HOSTING ──────────────────────────────────────────────────────────
on('★ HTTPS ja CDN tulevad karbist', H.HOSTING.gets.some((x) => x.includes('HTTPS')), true);
on('★★ WebSocketi serverit Hosting EI ANNA',
   H.HOSTING.cannotDo.some((x) => x.includes('WebSocket')), true);
on('★★ üheleherakenduse ümberkirjutus on kohustuslik',
   H.SPA_REWRITE, { source: '**', destination: '/index.html' });

on('★★ räsitud vara vahemällu aastaks',
   H.cacheHeader('app.a1b2c3d4.js'), 'public, max-age=31536000, immutable');
on('★★ HTML EI lähe vahemällu', H.cacheHeader('index.html'), 'no-cache');
on('★ räsita fail saab lühikese aja', H.cacheHeader('logo.png'), 'public, max-age=3600');

on('★★ tagasipööramine on ÜKS käsk', H.DEPLOY.back.includes('hosting:clone'), true);
on('★ eelvaatekanal annab ajutise URL-i', H.DEPLOY.preview.includes('channel'), true);


// ── 5. ★★★ ÜLESLAADIMINE ÜHES KOHAS ─────────────────────────────────────
// ★ Ka siin: keeld on NIMETATUD kontroll, mitte püüdmata viga.
const uploaded = await H.uploadEventImage(uOrganizer.storage, {
  eventId: 's1', content: image, name: 'Minu Kaanepilt.PNG', type: 'image/png',
  random: 'r7' }).catch((err) => ({ err: err.code ?? String(err) }));
on('★★ tee on MEIE tehtud, laiend kasutaja nimest',
   uploaded.path ?? uploaded.err, 'events/s1/r7.png');
on('★ ja sisutüüp jõudis kohale', uploaded.type ?? uploaded.err, 'image/png');
on('★ link tuleb kohe kaasa', uploaded.link?.includes('token=') ?? uploaded.err, true);

// ★★★ SAMA ÜLESLAADIMINE ILMA sisutüübita: SDK paneb octet-stream ja reegel
//     keeldub — veateade räägib õigusest, aga põhjus on TÜÜP.
const withoutType = await H.uploadEventImage(uOrganizer.storage, {
  eventId: 's1', content: image, name: 'cover.png', type: undefined, random: 'r8' })
  .then(() => 'ALLOWED', () => 'DENIED');
console.log(`   sama fail, sama kasutaja, ainult contentType puudu: ${withoutType}`);
on('★★★ ilma sisutüübita KEELATUD — kolm asja käivad KOOS', withoutType, 'DENIED');
on('★★ ja kontroll on kahes sammus', H.TWO_STEPS.length, 2);
on('★★ päris sisu vaatab alles päästik PÄRAST', H.TWO_STEPS[1].includes('PÄRAST'), true);

await clearAll();
await closeAll();
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
