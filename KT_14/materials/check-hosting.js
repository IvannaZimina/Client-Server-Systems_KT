// C14 Ex3 — ETTE ANTUD proovijooks.  node check-hosting.js
//
// ★★ VARUNDUS MÕÕDETAKSE PÄRIS ANDMEBAASI PEAL (sama konteiner, mis C09):
//    tõmmis -> taastamine UUDE baasi -> ridade võrdlus. Azure teeb sama:
//    taastamine loob UUE serveri, mitte ei kirjuta vana üle.
import { execFile, spawn } from 'node:child_process';
import { promisify } from 'node:util';
import * as A from '../cloud/hosting.js';
import { makeSlots } from './slots.js';

const start = promisify(execFile);
let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 120000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ PUUDUV SEADE KUKUTAB KÄIVITUSE ───────────────────────────────
const full = { DB_HOST: 'h', DB_USER: 'u', DB_PASSWORD: 'p', DB_NAME: 'piletikassa' };
on('★ täielik seadistus loetakse',
   A.readSettings(full, ['DB_HOST', 'DB_NAME']), { DB_HOST: 'h', DB_NAME: 'piletikassa' });
const incomplete = (() => {
  try { A.readSettings({ DB_HOST: 'h' }, ['DB_HOST', 'DB_PASSWORD']); return 'passed'; }
  catch (err) { return err.message; }
})();
on('★★★ puuduv seade VISKAB, ei lähe vaikselt edasi', incomplete.includes('DB_PASSWORD'), true);
on('   ja teade ütleb, et käivitus katkeb', incomplete.includes('käivitus katkeb'), true);
on('★★ saladus elab Key Vaulti viitena, mitte seadete väärtusena',
   A.SETTINGS_PLACE.secret.includes('KeyVault'), true);

// ── 2. ★★ PESADE VAHETUS: EELVAADE ENNE, VAHETUS PÄRAST ─────────────────
const before = {
  production: { VERSION: 'v1', DB_HOST: 'prod.mysql', DB_NAME: 'piletikassa', ENVIRONMENT: 'prod' },
  staging: { VERSION: 'v2', DB_HOST: 'test.mysql', DB_NAME: 'piletikassa_test',
              ENVIRONMENT: 'test' },
};
on('★ swapPreview on olemas', typeof A.swapPreview, 'function');
const preview = typeof A.swapPreview === 'function' ? A.swapPreview : () => [];
const lines = (list) => list.map((c) => `${c.setting}: ${c.from} -> ${c.to}`);
const withSticky = lines(preview(before, A.STICKY ?? []));
const withoutSticky = lines(preview(before, []));
const stickyList = withSticky.join('; ');
console.log(`   eelvaade: kleepuvatega ${withSticky.length} muutus(t) (${stickyList}), ` +
            `ilma ${withoutSticky.length}`);
on('★★★ kleepuvate seadetega muutub tootmises ainult KOOD', withSticky, ['VERSION: v1 -> v2']);
on('★★★ ilma kleepuvateta läheks tootmine testbaasi',
   withoutSticky.includes('DB_HOST: prod.mysql -> test.mysql'), true);
on('   ja muutusi oleks neli', withoutSticky.length, 4);
on('★ võrdne seade ei ole muutus',
   lines(preview({ production: { A: '1', B: 'x' }, staging: { A: '1', B: 'y' } }, [])),
   ['B: x -> y']);
on('★★ seade, mis on ainult lavastuses, liigub samuti tootmisse',
   lines(preview({ production: {}, staging: { FEATURE: 'on' } }, [])),
   ['FEATURE: undefined -> on']);

// Ette antud pesamudel teeb päris vahetuse SINU kleepuvate seadetega.
const slots = makeSlots(before, A.STICKY ?? []);
const after = slots.swap();
console.log(`   vahetus: tootmises on nüüd ${after.VERSION}, ` +
            `aga andmebaas ${after.DB_HOST} (${after.ENVIRONMENT})`);
const changed = Object.keys(after).filter((k) => after[k] !== before.production[k]);
on('★★★ eelvaade ennustas vahetuse täpselt',
   withSticky.map((x) => x.split(':')[0]), changed);
on('★★★ KLEEPUV seade jäi pessa — tootmine ei hakka testbaasi kirjutama',
   [after.DB_HOST, after.DB_NAME, after.ENVIRONMENT],
   ['prod.mysql', 'piletikassa', 'prod']);
on('★★ ja lavastusse läks vana versioon', slots.state().staging.VERSION, 'v1');
const back = slots.swap();
on('★★★ tagasipööramine on TEINE VAHETUS, mitte uus juurutus', back.VERSION, 'v1');
on('★ tasuta astmel pesasid ei ole', A.SLOTS.cost.includes('EI OLE'), true);

// ── 3. ★★ TULEMÜÜR ─────────────────────────────────────────────────────
const narrow = [{ name: 'office', from: '90.190.10.0', end: '90.190.10.255' },
                { name: 'app', from: '20.50.1.7', end: '20.50.1.7' }];
const open = [{ name: 'all', from: '0.0.0.0', end: '255.255.255.255' }];

on('★ kontori aadress läbib', A.ipAllowed('90.190.10.42', narrow).allowed, true);
on('   ja reegel on nimetatud', A.ipAllowed('90.190.10.42', narrow).rule, 'office');
on('★★★ võõras aadress EI läbi', A.ipAllowed('185.20.7.9', narrow).allowed, false);
on('★★★ „kõik lubatud“ reegel laseb SAMA võõra sisse',
   A.ipAllowed('185.20.7.9', open).allowed, true);
on('★ vigane IP VISKAB',
   (() => { try { A.ipAllowed('90.190.10', narrow); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');
on('★★ „luba Azure teenused“ ei tähenda „ainult minu rakendus“',
   A.AZURE_RULE_TRAP.includes('kõik Azure kliendid'), true);
on('★★ päris lahendus on privaatne otspunkt',
   A.REAL_FIX.includes('ei ole avalikus võrgus'), true);

// ── 4. ★★★ TAASTAMINE LOOB UUE SERVERI ──────────────────────────────────
const mysql = (cmd, db = '') =>
  start('docker', ['exec', 'piletikassa-mysql', 'mysql', '-uroot', '-pkursus',
                     ...(db ? [db] : []), '-N', '-B', '-e', cmd])
    .then((v) => v.stdout.trim());

const list = async (db) => Number(await mysql('SELECT COUNT(*) FROM seat', db));

const originalBefore = await list('piletikassa');
const t0 = performance.now();
const pulled = await start('docker',
  ['exec', 'piletikassa-mysql', 'mysqldump', '-uroot', '-pkursus', 'piletikassa'],
  { maxBuffer: 64 * 1024 * 1024 }).then((v) => v.stdout);
const pullMs = Math.round(performance.now() - t0);

// ★★ TAASTAMINE LÄHEB UUDE BAASI — täpselt nagu Azure loob uue serveri.
await mysql('DROP DATABASE IF EXISTS piletikassa_restore');
await mysql('CREATE DATABASE piletikassa_restore');
// ★★ SISENDIGA KÄSK KÄIB spawn'i KAUDU. `execFile` EI VÕTA `input`-i —
//    see on `execFileSync` oma — ja `docker exec -i` jäi stdin-i ootama:
//    jooks rippus valvurini, ilma ühegi veateateta.
const feed = (cmd, args, input) => new Promise((done, broken2) => {
  const child = spawn(cmd, args);
  let err = '';
  child.stderr.on('data', (t2) => { err += t2; });
  child.on('close', (code) => (code === 0 ? done() : broken2(new Error(err))));
  child.stdin.end(input);
});

const t1 = performance.now();
await feed('docker',
  ['exec', '-i', 'piletikassa-mysql', 'mysql', '-uroot', '-pkursus', 'piletikassa_restore'],
  pulled);
const recoveryMs = Math.round(performance.now() - t1);
const restored = await list('piletikassa_restore');
const originalAfter = await list('piletikassa');

console.log(`   tõmmis ${Math.round(pulled.length / 1024)} kB / ${pullMs} ms; ` +
            `taastamine UUDE baasi ${recoveryMs} ms`);
console.log(`   ridu kohtade tabelis: originaal ${originalBefore}, taastatud ${restored}`);
on('★★★ taastatud baasis on SAMA arv ridu', restored, originalBefore);
on('★★★ ja ORIGINAAL on puutumata — taastamine ei kirjutanud teda üle',
   originalAfter, originalBefore);
on('★ tõmmis ei ole tühi', pulled.length > 1000, true);
on('★★ Azure teeb sama: taastamine loob UUE serveri',
   A.BACKUP.whereTo.includes('UUE serveri'), true);
await mysql('DROP DATABASE piletikassa_restore');
on('★ ja koristus käib kohe', await mysql("SHOW DATABASES LIKE 'piletikassa_restore'"), '');

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
