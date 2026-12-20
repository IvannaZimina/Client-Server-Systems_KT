// C15 Ex5 — ETTE ANTUD proovijooks.  node check-migration.js
//
// ★★ JOOKSEB PÄRIS MySQL-i vastu (sama konteiner, mis C09 ja C14 Ex3),
//    aga OMAS andmebaasis piletikassa_deploy — juurutuskatse ei puuduta
//    kellegi teise andmeid.
import mysql from 'mysql2/promise';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import * as M from '../deploy/migration.js';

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

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 120000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// allowPublicKeyRetrieval: ainult oma konteineri jaoks aadressil 127.0.0.1. Värskelt
// käivitatud MySQL kontrollib ilma TLS-ita parooli serveri avaliku võtmega; lipp
// lubab kliendil võtme küsida. Võõra serveri vastu ühenda TLS-iga.
const SETTINGS = { host: '127.0.0.1', port: 3309, user: 'root', password: 'kursus',
                 multipleStatements: false, allowPublicKeyRetrieval: true };
const root = await mysql.createConnection(SETTINGS);
await root.query('DROP DATABASE IF EXISTS piletikassa_deploy');
await root.query('CREATE DATABASE piletikassa_deploy');
await root.end();

const connection = await mysql.createConnection({ ...SETTINGS, database: 'piletikassa_deploy' });
const request = async (sql, arg = []) => (await connection.query(sql, arg))[0];
const messages = [];
const applier = M.makeApplier({ request, log: (t) => messages.push(t) });

const ORIGINAL = await readFile(new URL('./schema/01_initial.sql', import.meta.url), 'utf8');
// ★ Kommentaarid VÄLJA ENNE poolkooloni järgi tükeldamist. Ma tegin selle
//   esimesel korral valesti — kommentaar jäi esimese lause ETTE ja kogu
//   „CREATE TABLE customer“ visati koos temaga minema. Viga tuli välja alles
//   JÄRGMISE lause peal: „Failed to open the referenced table 'customer'“.
const toSentences = (sql) => sql
  .split(/\r?\n/)
  .filter((row) => !row.trim().startsWith('--'))
  .join(' ')
  .split(';')
  .map((sentence) => sentence.trim())
  .filter(Boolean);
const MIGRATIONS = [
  { number: 1, name: 'algne skeem',
    up: toSentences(ORIGINAL),
    down: ['DROP TABLE IF EXISTS orders', 'DROP TABLE IF EXISTS customer'] },
  { number: 2, name: 'lisa telefon (LAIENDAV)',
    up: ['ALTER TABLE customer ADD COLUMN phone VARCHAR(30) NULL'],
    down: ['ALTER TABLE customer DROP COLUMN phone'] },
];

// ── 1. ★★★ MIGRATSIOON JOOKSEB ÜKS KORD ─────────────────────────────────
const first = await applier.apply(MIGRATIONS);
// ★ Teine jooks EI TOHI viga anda. Kui ta annab, on see NIMETATUD leid, mitte
//   krahh — vigane lahendus prooviks siin sama versiooni teist korda kirja
//   panna ja saaks duplikaadi vea.
const second = await applier.apply(MIGRATIONS)
  .catch((err) => ({ applied: [`VIGA: ${err.code ?? err.message}`],
                      skippedOnes: -1 }));
console.log(`   esimene jooks: rakendatud ${first.applied.length}; ` +
            `TEINE jooks samade failidega: rakendatud ${second.applied.length}, ` +
            `vahele jäetud ${second.skippedOnes}`);
on('★★ esimene jooks rakendab mõlemad', first.applied, [1, 2]);
on('★★★ teine jooks ei tee MIDAGI — juurutus võib korduda', second.applied, []);
on('   ja jätab mõlemad vahele', second.skippedOnes, 2);
on('★★ olek on ANDMEBAASIS kirjas', await applier.done(), [1, 2]);
on('★ ja logi ütles, mis tehti', messages.length, 2);

await request("INSERT INTO customer (name, email) VALUES ('Mari', 'mari@piletikassa.ee')");
const clientCount = await request('SELECT COUNT(*) AS n FROM customer');
on('★ andmed on olemas', Number(clientCount[0].n), 1);

// ── 2. ★★★ LAIENDAV MUUDATUS EI KATKESTA VANA KOODI ─────────────────────
// ★ „Vana kood“ on siin see päring, mida vana versioon teeb.
const oldCodeRequest = async () => request('SELECT name, email FROM customer');
const newCodeRequest = async () => request('SELECT name, email, phone FROM customer');

const oldWorks = await oldCodeRequest().then(() => 'WORKS', () => 'BROKEN');
const newWorks = await newCodeRequest().then(() => 'WORKS', () => 'BROKEN');
console.log(`   pärast LAIENDAVAT migratsiooni: vana kood ${oldWorks}, ` +
            `uus kood ${newWorks}`);
on('★★★ vana kood töötab edasi', oldWorks, 'WORKS');
on('★★ ja uus samuti', newWorks, 'WORKS');

// ★★★ NÜÜD AHENDAV MUUDATUS: nimetame veeru ümber — üks lause, ja vana
//     kood on SAMAL HETKEL katki.
await request('ALTER TABLE customer RENAME COLUMN email TO email_address');
const oldAfterRename = await oldCodeRequest()
  .then(() => 'WORKS', (err) => err.code);
console.log(`   pärast veeru ÜMBERNIMETAMIST: vana kood ${oldAfterRename}`);
on('★★★ ümbernimetamine katkestab vana koodi KOHE',
   oldAfterRename, 'ER_BAD_FIELD_ERROR');
await request('ALTER TABLE customer RENAME COLUMN email_address TO email');
on('★ ja tagasi nimetades töötab ta jälle',
   await oldCodeRequest().then(() => 'WORKS', () => 'BROKEN'), 'WORKS');

on('★★★ ümbernimetamine ei ole juurutuse ajal ohutu',
   M.isSafeDuringDeploy('ALTER TABLE customer RENAME COLUMN email TO email_address').safe, false);
on('★★ veeru lisamine on', M.isSafeDuringDeploy(
  'ALTER TABLE customer ADD COLUMN phone VARCHAR(30) NULL').safe, true);
cellOk('★★★ kas juurutuse ajal ohutu', 'ADD COLUMN NOT NULL',
       String(M.isSafeDuringDeploy(
         'ALTER TABLE customer ADD COLUMN code VARCHAR(9) NOT NULL').safe), 'fb3ceee9a74b');
on('★ ja põhjus on nimetatud', M.isSafeDuringDeploy('DROP TABLE customer').reasons[0]
  .includes('tabelit, mida ei ole'), true);
on('★★ laienda-ahenda on neljasammuline', M.EXPAND_CONTRACT.length, 4);

// ── 3. ★★★ TAGASITEE JA ANDMED ──────────────────────────────────────────
await request("UPDATE customer SET phone = '5123456' WHERE name = 'Mari'");
const beforeRollback = await request('SELECT phone FROM customer');
on('★ telefon on täidetud', beforeRollback[0].phone, '5123456');

await applier.rollback(MIGRATIONS[1]);
on('★★ tagasipööramine eemaldas versiooni', await applier.done(), [1]);
await applier.apply([MIGRATIONS[1]]);
const afterRollback = await request('SELECT phone FROM customer');
console.log(`   veerg tagasi pööratud ja uuesti lisatud: telefon = ` +
            `${JSON.stringify(afterRollback[0].phone)}`);
on('★★★ struktuur tuli tagasi, ANDMED MITTE', afterRollback[0].phone, null);

on('★★★ DROP COLUMN-iga migratsiooni tagasitee on OSALINE',
   M.rollbackKind({ up: ['ALTER TABLE customer DROP COLUMN phone'],
                     down: ['ALTER TABLE customer ADD COLUMN phone VARCHAR(30) NULL'] }),
   'PARTIAL — structure comes back, data does not');
on('★★ ilma alla-osata migratsioonil tagasiteed ei ole',
   M.rollbackKind({ up: ['ALTER TABLE customer ADD COLUMN x INT'] }),
   'NONE — the only way is forward');
on('★ lisav migratsioon on täielikult tagasi pööratav',
   M.rollbackKind(MIGRATIONS[1]), 'FULL');
on('★★★ ja koodi tagasipööramine EI tühista migratsiooni',
   M.CODE_ROLLBACK_LIMIT.includes('ei tühista migratsiooni'), true);
on('★★ laiendav migratsioon käib ENNE koodi',
   M.deployOrder({ migrationHasExpand: true }), ['migration', 'new code']);

const withoutRollback = await applier.rollback({ number: 9, up: ['x'] })
  .then(() => 'passed', (err) => err.message);
on('★★ tagasiteeta migratsioon VISKAB', withoutRollback.includes('ei ole tagasiteed'), true);

await connection.end();
const cleanup = await mysql.createConnection(SETTINGS);
await cleanup.query('DROP DATABASE piletikassa_deploy');
await cleanup.end();

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
