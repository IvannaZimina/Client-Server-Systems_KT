// C14 Ex4 — ETTE ANTUD proovijooks.  node check-blob.js
//
// ★★ JOOKSEB PÄRIS AZURITE VASTU. Iga ligipääsuväide on mõõdetud HTTP
//    vastusega, mitte seletatud.
import { makeService, clearContainers, sasLink, ENDPOINT, CONNECTION_STRING }
  from './azurite.js';
import { createHash } from 'node:crypto';
import * as B from '../cloud/blob.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

// ★ Otsus on siin SÕRMEJÄLJENA, mitte kirjas: see fail on sul käes, ja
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

await clearContainers();
const service = makeService();

// ── 1. ★★★ LIGIPÄÄSUTASE ON MÕÕDETAV ────────────────────────────────────
const privateBox = service.getContainerClient('trial-private');
await privateBox.createIfNotExists();
await privateBox.getBlockBlobClient('ticket.txt').upload('PILET 42', 8);

const publicBox = service.getContainerClient('trial-public');
await publicBox.createIfNotExists({ access: 'blob' });
await publicBox.getBlockBlobClient('cover.txt').upload('KAANEPILT', 9);

const lister = service.getContainerClient('trial-listing');
await lister.createIfNotExists({ access: 'container' });
await lister.getBlockBlobClient('a.txt').upload('A', 1);

const state = (v) => v.status;
const privateRead = await fetch(`${ENDPOINT}/trial-private/ticket.txt`).then(state);
const publicRead = await fetch(`${ENDPOINT}/trial-public/cover.txt`).then(state);
const publicListing = await fetch(`${ENDPOINT}/trial-public?restype=container&comp=list`)
  .then(state);
const listerLists = await fetch(`${ENDPOINT}/trial-listing?restype=container&comp=list`)
  .then(state);

console.log(`   ANONÜÜMNE päring: privaatne ${privateRead}, avalik fail ` +
            `${publicRead}, avaliku konteineri LOETELU ${publicListing}, ` +
            `tasemel „konteiner“ loetelu ${listerLists}`);
on('★★★ privaatne konteiner ei anna anonüümselt midagi', privateRead, 403);
on('★★ tasemel „blob“ saab faili KÄTTE, kui nime teab', publicRead, 200);
on('★★★ aga LOETELU on sealt ikka keelatud', publicListing, 403);
on('★★★ tasemel „konteiner“ saab ka LOETELU — nimi ei kaitse enam',
   listerLists, 200);
on('★ ja lõks on kirjas', B.LISTING_TRAP.includes('nimi ei kaitse'), true);
on('★ vaikimisi on konteiner privaatne', B.ACCESS_LEVELS.privateBox.byDefault, true);
on('★ avalik fail ilma loeteluta -> tase blob', B.pickTier({ publicBox: true }), 'blob');
on('★ ilma avalikkuseta -> privateBox', B.pickTier({}), 'privateBox');

// ── 2. ★★★ SAS AEGUB — JA SEE ON KOGU VAHE C13-ga ───────────────────────
const valid = sasLink({ container: 'trial-private', blob: 'ticket.txt', minutes: 5 });
const expired = sasLink({ container: 'trial-private', blob: 'ticket.txt', minutes: 5,
                          from: new Date(Date.now() - 60 * 60 * 1000) });
const writer = sasLink({ container: 'trial-private', blob: 'fresh.txt',
                           minutes: 5, permissions: 'cw' });

const freshState = await fetch(valid).then(state);
const staleState = await fetch(expired).then(state);
const readerWrites = await fetch(valid, { method: 'PUT',
  headers: { 'x-ms-blob-type': 'BlockBlob' }, body: 'RÜNNAK' }).then(state);
const writerWrites = await fetch(writer, { method: 'PUT',
  headers: { 'x-ms-blob-type': 'BlockBlob' }, body: 'fresh' }).then(state);

console.log(`   SAS: kehtiv ${freshState}, TUND AEGA VANA ${staleState}; ` +
            `lugemismärgiga kirjutamine ${readerWrites}, kirjutusmärgiga ` +
            `${writerWrites}`);
on('★★ kehtiv SAS avab privaatse faili', freshState, 200);
on('★★★ aegunud SAS EI AVA — C13 allalaadimislink ei aegunud kunagi',
   staleState, 403);
on('★★★ lugemisõigusega märgiga ei saa KIRJUTADA', readerWrites, 403);
on('★★ kirjutusõigusega saab', writerWrites, 201);

on('★★ allalaadimise poliitika on ainult lugemine ja viis minutit',
   B.makeSasPolicy({ activity: 'download' }).permissions, 'r');
on('★ ja kestus on minutites', B.makeSasPolicy({ activity: 'download' }).lengthMin, 5);
on('★★ üleslaadimine saab loomise ja kirjutamise õiguse',
   B.makeSasPolicy({ activity: 'upload' }).permissions, 'cw');
on('★★ suur fail saab pikema akna',
   B.makeSasPolicy({ activity: 'upload', fileSizeMb: 40 }).lengthMin, 20);
on('★ tundmatu tegevus VISKAB',
   (() => { try { B.makeSasPolicy({ activity: 'fly' }); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');
on('★★★ kontovõtit ei anta kliendile MITTE KUNAGI',
   B.THREE_WAYS.accountKey.toWhom.includes('mitte kunagi'), true);
on('★★ ja SAS-i tühistamine nõuab võtme vahetust',
   B.SAS_REVOCATION.includes('vahetada konto võti'), true);

// ── 3. ★★ SALVESTUSTASE ON HINNAVAHETUS ─────────────────────────────────
on('★ aktiivne fail kuulub kuuma tasemele',
   B.pickStorageTier({ requestsPerMonth: 30, ageInDays: 5 }), 'hot');
on('★★ aasta vana ja puutumata -> archive',
   B.pickStorageTier({ requestsPerMonth: 0, ageInDays: 400 }), 'archive');
on('★★★ arhiiv EI OLE odav ketas — ta on TUNNID',
   B.STORAGE_TIERS.archive.latency.includes('TUNDE'), true);

const penalty = B.actualRetention('cool', 2);
console.log(`   fail elab 2 päeva jahedal tasemel: arveldatakse ` +
            `${penalty.billed} päeva (trahv: ${penalty.penalty ? 'JAH' : 'ei'})`);
on('★★★ kaks päeva jahedal tasemel maksab kolmkümmend', penalty.billed, 30);
on('   ja see on trahv', penalty.penalty, true);
on('★ kuum tase trahvi ei tee', B.actualRetention('hot', 2).penalty, false);

// ── 4. ★★★ SALADUS, MIDA EI OLE ─────────────────────────────────────────
on('★ nelja astet on kirjeldatud', B.CONNECTION_LEVELS.length, 4);
on('★★★ ja parimal astmel on saladusi NULL',
   B.CONNECTION_LEVELS.find((a) => a.level === 4).secrets, 0);
on('★★ Azure sees valitakse hallatud identiteet',
   B.bestConnection({ azureInside: true }).how, 'hallatud identiteet');
on('★★★ väljaspool Azure’i ei ole seda valikut — saladus tuleb tagasi',
   B.bestConnection({ azureInside: false, keyVault: true }).secrets, 1);
cellOk('★ parim aste', 'väljaspool Azure’i, Key Vault',
       String(B.bestConnection({ azureInside: false, keyVault: true }).level), '3a1f32a20aab');

const masked = B.maskSecret(CONNECTION_STRING);
console.log(`   logisse minev ühendussõne: ${masked.slice(0, 78)}...`);
on('★★★ võti EI JÕUA logisse', masked.includes('Eby8vdM02xNO'), false);
on('★★ aga konto nimi jääb — tema järgi saab viga otsida',
   masked.includes('devstoreaccount1'), true);
on('★ ja asendus on nähtav', masked.includes('AccountKey=***'), true);

await clearContainers();
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
