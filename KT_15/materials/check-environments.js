// C15 Ex1 — ETTE ANTUD proovijooks.  node check-environments.js
//
// ★★ SIIN MÕÕDETAKSE ÜHTE ASJA, MIDA KEEGI EI USU ENNE, KUI TA SEDA NÄEB:
//    NODE_ENV=production muudab EXPRESSI ENDA käitumist — virna jälg kaob
//    vastusest ära, ilma et sinu koodis oleks ühtki rida selle kohta.
import express from 'express';
import { createHash } from 'node:crypto';
import * as K from '../deploy/environments.js';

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
const watchdog = setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`); process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ NODE_ENV MUUDAB TEEKI, MITTE SINU KOODI ──────────────────────
const makeServer = async (env) => {
  const app = express();
  app.set('env', env);            // Express loeb sedasama NODE_ENV-i
  app.get('/crash', () => { throw new Error('SALADUS ON SIIN VIRNAS'); });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((r) => server.once('listening', r));
  return { server, port: server.address().port };
};

const development = await makeServer('development');
const production = await makeServer('production');
const devResponse = await fetch(`http://127.0.0.1:${development.port}/crash`)
  .then((v) => v.text());
const prodResponse = await fetch(`http://127.0.0.1:${production.port}/crash`)
  .then((v) => v.text());
development.server.close(); production.server.close();

console.log(`   SAMA viga, sama kood: arenduses ${devResponse.length} baiti vastust, ` +
            `tootmises ${prodResponse.length}`);
console.log(`   virna jälg vastuses: arenduses ` +
            `${devResponse.includes('SALADUS ON SIIN VIRNAS') ? 'JAH' : 'ei'}, ` +
            `tootmises ${prodResponse.includes('SALADUS ON SIIN VIRNAS') ? 'JAH' : 'ei'}`);
on('★★★ arenduses tuleb veateade ja virn KLIENDILE',
   devResponse.includes('SALADUS ON SIIN VIRNAS'), true);
on('★★★ tootmises EI TULE — ja seda ei ole sinu koodis kirjas',
   prodResponse.includes('SALADUS ON SIIN VIRNAS'), false);
on('★★ vastus on tootmises lühem', prodResponse.length < devResponse.length, true);
on('★★ ja mõju on kirjas', K.NODE_ENV_EFFECT.length, 3);
on('★ esimene rida nimetab Expressi', K.NODE_ENV_EFFECT[0].includes('Express'), true);

// ── 2. ★★ SEADISTUS TULEB KESKKONNAST ───────────────────────────────────
const full = { DB_URL: 'mysql://x', SESSION_SECRET: 'abc', NODE_ENV: 'production' };
const settings = K.readEnvConfig(full);
on('★ tootmises loetakse seadistus', settings.env, 'production');
on('★★ ja käitumine tuleb ANDMETEST, mitte if-lausetest',
   [settings.cache, settings.err], ['on', 'ainult id, mitte virn']);
on('★ arenduses on vahemälu väljas',
   K.readEnvConfig({ ...full, NODE_ENV: 'development' }).cache, 'off');
on('★ port tuleb keskkonnast', K.readEnvConfig({ ...full, PORT: '8080' }).port, 8080);

const incomplete = (() => {
  try { K.readEnvConfig({ DB_URL: 'x', NODE_ENV: 'production' }); return 'passed'; }
  catch (err) { return err.message; }
})();
on('★★★ puuduv saladus KUKUTAB käivituse', incomplete.includes('SESSION_SECRET'), true);
on('★ tundmatu NODE_ENV VISKAB',
   (() => { try { K.readEnvConfig({ ...full, NODE_ENV: 'almost' }); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');

on('★★★ saladusel EI OLE vaikeväärtust', K.isAllowedDefault('SESSION_SECRET'), false);
on('   ka mitte paroolil ega võtmel',
   [K.isAllowedDefault('DB_PASSWORD'), K.isAllowedDefault('API_KEY')],
   [false, false]);
on('★ aga pordil ja logitasemel on', K.isAllowedDefault('PORT'), true);

// ── 3. ★★★ MAJUTUSE VALIK ON NIMEKIRI TÖÖDEST ───────────────────────────
const vps = K.jobsForYou('vps');
const paas = K.jobsForYou('paas');
const edge = K.jobsForYou('edge');
console.log(`   samast üheksast tööst jääb sinule: VPS ${vps.jobCount}, ` +
            `PaaS ${paas.jobCount}, serv ${edge.jobCount}`);
console.log(`   ★ PaaS võtab ära ${vps.jobCount - paas.jobCount} tööd üheksast`);
on('★★★ VPS-il on kõik üheksa tööd sinu omad', vps.jobCount, 9);
on('★★ PaaS jätab sulle kaks', paas.jobCount, 2);
on('★★ serv ühe', edge.jobCount, 1);
cellOk('★ kas töö jääb sinule (PaaS, VPS)', 'backups',
       JSON.stringify([K.HOSTING.paas.yours.includes('backups'),
                       K.HOSTING.vps.yours.includes('backups')]), '9fef7cefe215');
on('★ tundmatu valik VISKAB',
   (() => { try { K.jobsForYou('cloud'); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');

// ★ adviseHosting tagastab ühe HOSTING-u võtmetest: 'paas', 'vps' või 'edge'.
cellOk('★★ majutus', 'learningGoal', K.adviseHosting({ learningGoal: true }), '8e4f2c88e831');
cellOk('★★ majutus', 'team 1', K.adviseHosting({ team: 1 }), '6398a40f6895');
cellOk('★ majutus', 'team 1, needsFilesystem',
       K.adviseHosting({ team: 1, needsFilesystem: true }), '015eb89a7a4f');
cellOk('★★ majutus', 'team 3', K.adviseHosting({ team: 3 }), '93096c3a0790');

clearTimeout(watchdog);
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
