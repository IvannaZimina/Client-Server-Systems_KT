// C15 Ex4 — ETTE ANTUD proovijooks.  node check-ci.js
//
// ★★★ SIIN MÕÕDETAKSE SEDA, MIDA KEEGI EI USU: kujutisse ehitatud saladus
//     on `docker history` abil välja loetav. Ehitame ta ise sisse ja loeme
//     ta ise välja.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, cp, readFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';
import { createHash } from 'node:crypto';
import * as C from '../deploy/ci.js';

const run = promisify(execFile);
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
// ★ Tunnus tekstis: kas mõni sõna (või tema algus) või üksik märk klapib.
const stemOk = (label, key, text, expected) => {
  const tokens = String(text ?? '').toLowerCase().match(/\p{L}+|[^\p{L}\s]/gu) ?? [];
  const hit = tokens.some((w) => [...w].some((_, i) =>
    fingerprint(`${key}:${w.slice(0, i + 1)}`) === expected));
  if (hit) ok++;
  else broken.push(`${label} ${key}: ${JSON.stringify(text)} ei pea paika`);
};

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 240000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ TORU ON VÄRAVATE JADA ────────────────────────────────────────
const all = Object.fromEntries(C.STEPS.map((s) => [s, true]));
const green = C.runPipeline(C.STEPS, all);
const red = C.runPipeline(C.STEPS, { ...all, 'tests (node --test)': false });
console.log(`   toru: kõik rohelised -> ${green.ran.length} sammu; ` +
            `testid punased -> ${red.ran.length} jooksis, ` +
            `${red.skipped} jäi vahele`);
on('★ roheline toru jookseb lõpuni', green.succeeded, true);
on('★★★ punane test peatab toru', [red.succeeded, red.failed],
   [false, 'tests (node --test)']);
on('★★★ ja kolm sammu EI JOOKSE — sh juurutamine', red.skipped, 3);
on('★★ kiired kontrollid on ette pandud', C.STEPS[1], 'lint');

on('★★★ pull request EI juuruta',
   C.doesDeploy({ branch: 'add-search', testsGreen: true }).deploys, false);
on('★★ punased testid EI juuruta',
   C.doesDeploy({ branch: 'main', testsGreen: false }).reason, 'testid ei ole rohelised');
cellOk('★★★ kas juurutab (main, testid rohelised)', 'production, kinnituseta',
       String(C.doesDeploy({ branch: 'main', testsGreen: true, env: 'production' }).deploys),
       '9efe6c6b00aa');
on('★ kinnitusega läheb läbi',
   C.doesDeploy({ branch: 'main', testsGreen: true, env: 'production',
                   approved: true }).deploys, true);
cellOk('★ kas juurutab (main, testid rohelised)', 'staging',
       String(C.doesDeploy({ branch: 'main', testsGreen: true, env: 'staging' }).deploys),
       'c33676308e8a');

// ── 2. ★★ TÖÖVOOG ON ANDMED ─────────────────────────────────────────────
// ★ Töövoog on ETTE ANTUD (ci-workflow.yml); sinu töö on tema kontroll.
const WORKFLOW = await readFile(fileURLToPath(new URL('./ci-workflow.yml', import.meta.url)),
                                'utf8');
on('★★★ ette antud töövoog läbib kontrolli', C.checkWorkflow(WORKFLOW).ok, true);
const incomplete = C.checkWorkflow(WORKFLOW.split('\n')
  .filter((r) => !r.includes('needs:') && !r.includes('environment:')).join('\n'));
console.log(`   töövoost eemaldatud needs ja environment -> ` +
            `${incomplete.errors.length} viga: ` +
            `${incomplete.errors.join('; ')}`);
on('★★★ ilma needs-ita jookseb juurutus PARALLEELSELT ehitusega', incomplete.ok, false);
on('   ja mõlemad vead nimetatakse', incomplete.errors.length, 2);
on('★★ keskkonnakaitse hoiab kinnitajaid ja saladusi',
   C.WORKFLOW_RULES.environment.includes('kinnitajad'), true);

// ── 3. ★★★ SALADUS KUJUTISES ON LOETAV — MÕÕDAME ÄRA ────────────────────
const SECRET_VALUE = 'saladus-mida-ei-tohiks-olla-42';
const root = await mkdtemp(join(tmpdir(), 'c15-ci-'));
// KRIITILINE: `.pathname` on PROTSENTKODEERITUD -- `ö` -> `%C3%B6`,
//   tühik -> `%20`. Kaustanimi on `Kontrolltööd/C15. Juurutamine ja
//   CI-CD`, seega jõudis `fs`-ini tee, mida ei ole olemas. Vana rida
//   võttis maha ainult juhtiva kaldkriipsu. `fileURLToPath` dekodeerib.
const APP = fileURLToPath(new URL('./app/', import.meta.url));
await cp(APP, root, { recursive: true });

// ★ VALE VIIS: saladus läheb kujutisse.
await writeFile(join(root, 'Dockerfile.bad'), [
  'FROM node:22-alpine',
  'WORKDIR /app',
  `ENV SESSION_SECRET=${SECRET_VALUE}`,
  'COPY package.json package-lock.json ./',
  'RUN npm ci --omit=dev',
  'COPY server.js ./',
  'CMD ["node", "server.js"]',
].join('\n'));

// ★ ÕIGE VIIS: sama kujutis ILMA saladuseta; saladus tuleb käivitusel.
await writeFile(join(root, 'Dockerfile.good'), [
  'FROM node:22-alpine',
  'ENV NODE_ENV=production',
  'WORKDIR /app',
  'COPY package.json package-lock.json ./',
  'RUN npm ci --omit=dev',
  'COPY server.js ./',
  'CMD ["node", "server.js"]',
].join('\n'));

const build = (file, tag) => run('docker',
  ['build', '-q', '-f', join(root, file), '-t', tag, root],
  { maxBuffer: 16 * 1024 * 1024 });
await build('Dockerfile.bad', 'piletikassa:with-secret');
await build('Dockerfile.good', 'piletikassa:clean');

const history = async (tag) => (await run('docker',
  ['history', '--no-trunc', '--format', '{{.CreatedBy}}', tag],
  { maxBuffer: 16 * 1024 * 1024 })).stdout;
const investigation = async (tag) => (await run('docker',
  ['image', 'inspect', tag, '--format', '{{json .Config.Env}}'])).stdout;

const wrongHistory = await history('piletikassa:with-secret');
const wrongEnv = await investigation('piletikassa:with-secret');
const cleanHistory = await history('piletikassa:clean');
const cleanEnv = await investigation('piletikassa:clean');

console.log(`   saladus KUJUTISES: docker history näeb ` +
            `${wrongHistory.includes(SECRET_VALUE) ? 'JAH' : 'ei'}, ` +
            `docker inspect näeb ${wrongEnv.includes(SECRET_VALUE) ? 'JAH' : 'ei'}`);
console.log(`   sama kujutis ILMA saladuseta: history ` +
            `${cleanHistory.includes(SECRET_VALUE) ? 'JAH' : 'ei'}, ` +
            `inspect ${cleanEnv.includes(SECRET_VALUE) ? 'JAH' : 'ei'}`);
on('★★★ kujutisse ehitatud saladus on docker history abil LOETAV',
   wrongHistory.includes(SECRET_VALUE), true);
on('★★★ ja docker inspect näitab teda samuti', wrongEnv.includes(SECRET_VALUE), true);
on('★★★ puhtas kujutises teda EI OLE', cleanHistory.includes(SECRET_VALUE), false);
on('   ka keskkonnamuutujates mitte', cleanEnv.includes(SECRET_VALUE), false);

// ★★ OMA NIMI JA OMA KORISTUS ETTE. Koristus on selle faili LÕPUS, seega
//    katkestatud jooks (ajalõpp, Ctrl+C) jätab konteineri porti hoidma ja
//    JÄRGMINE jooks kukub „port is already allocated“ peale — veateatega, mis
//    osutab sinu koodile, mitte eelmisele jooksule. Nimi on MEIE oma, seega
//    `rm -f` tema peale ei saa kunagi tappa kellegi teise konteinerit.
const NAME = 'c15-ci-trial';
await run('docker', ['rm', '-f', NAME]).catch(() => {});
// ★★ JA ÕIGE VIIS TÖÖTAB: saladus tuleb KÄIVITUSEL, mitte ehitusel.
const container = (await run('docker',
  ['run', '-d', '--name', NAME, '-p', '3601:3000', '-e', `SESSION_SECRET=${SECRET_VALUE}`,
   '-e', 'DB_URL=mysql://x', 'piletikassa:clean'])).stdout.trim();
let settings = null;
// ★★★ IGA KATSE VAJAB OMA AJALÕPPU. Tsükkel on piiratud KORDADE arvuga, aga
//     mitte AJAGA: Dockeri pordisuunaja VÕTAB ühenduse vastu kohe, ka siis kui
//     rakendus konteineri sees veel ei kuula. Seega `fetch` ei saa „connection
//     refused“, vaid jääb vastust ootama — ja ilma signaalita ootab ta minuteid.
//     MÕÕDETUD 11.09: üks selline ootus hoidis proovijooksu 600 sekundit kinni.
//     40 katset × (2 s + 0,25 s) = kõige rohkem 90 s, valvurist tublisti allpool.
for (let i = 0; i < 40 && !settings; i += 1) {
  settings = await fetch('http://127.0.0.1:3601/settings', { signal: AbortSignal.timeout(2000) })
    .then((v) => v.json()).catch(() => null);
  if (!settings) await new Promise((r) => setTimeout(r, 250));
}
await run('docker', ['rm', '-f', container]);
console.log(`   käivitusel antud saladusega konteiner: ${JSON.stringify(settings)}`);
on('★★★ käivitusel antud saladus JÕUAB rakenduseni', settings?.secret, true);
on('★★ ja andmebaasi URL samuti', settings?.database, true);

const found = C.secretsInDockerfile([
  'FROM node:22-alpine',
  'ENV SESSION_SECRET=abc',
  'ARG NPM_TOKEN=xyz',
  'ENV PORT=3000',
].join('\n'));
console.log(`   Dockerfaili kandidaadid: ${found.length} ` +
            `(read ${found.map((l) => l.row).join(', ')})`);
on('★★★ muster leiab KAKS kandidaati, mitte porti', found.length, 2);
on('   ja read on õiged', found.map((l) => l.row), [2, 3]);
on('★★ ARG on sama halb kui ENV', C.SECRET_PLACE.asBuildArg.estimate.includes('VALE'), true);
stemOk('★★★ hoidlas olev saladus: hinnang', 'inRepo',
       C.SECRET_PLACE?.inRepo?.estimate, 'c45937936386');

on('★★★ hoidlast lekkinud saladust EI PÄÄSTA kustutamine',
   C.leakSteps({ whereLeaked: 'repo' }).some((s) => s.includes('EI aita')), true);
on('★★ esimene samm on ALATI vahetus', C.leakSteps({ whereLeaked: 'image' })[0],
   'vaheta saladus');
on('★ elutsükkel on viiesammuline', C.LIFECYCLE.length, 5);

// ── 5. ★★★ FUNKTSIOONILIPUD: SEADE, MITTE JUURUTUS ──────────────────────
// Loeng 15 õpetab, et lipu sisselülitamine ei ole juurutus ja väljalülitamine
// on kiirem kui tagasipööramine. Siin mõõdetakse kaks asja, mida slaid ei saa
// jõustada: kas kanaarilind on PÄRISELT osakaal ja kas sama kasutaja saab
// alati sama vastuse.
const USERS = 1000;
const inside = [...Array(USERS).keys()]
  .filter((i) => C.flagDecision({ flag: 'new_checkout', userId: `k${i}` })).length;
console.log(`   kanaarilind 10%: ${USERS} kasutajast ${inside} sees`);
on('★★★ kümne protsendi lipp puudutab umbes kümnendikku',
   inside > USERS * 0.05 && inside < USERS * 0.16, true);

// ★★★ SEE ON SELLE ÜLESANDE TÄHTSAIM KONTROLL. Math.random() läbiks ülemise
//     kontrolli mängleva kergusega ja oleks ikka kasutu: rühm vahetuks iga
//     lehelaadimisega, liides vilguks ja kanaarilind ei mõõdaks midagi.
const persistent = [...Array(200).keys()].every((i) =>
  C.flagDecision({ flag: 'new_checkout', userId: `k${i}` })
  === C.flagDecision({ flag: 'new_checkout', userId: `k${i}` }));
on('★★★ sama kasutaja saab ALATI sama vastuse', persistent, true);
on('★★ sada protsenti on kõigile sees',
   C.flagDecision({ flag: 'dark_theme', userId: 'anything' }), true);
on('★★ null protsenti on kõigile väljas',
   C.flagDecision({ flag: 'new_search', userId: 'anything' }), false);
on('★ tundmatu lipp VISKAB, mitte ei väida vaikselt vale',
   (() => { try { C.flagDecision({ flag: 'nonexistent', userId: 'x' }); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');

// ★★ UNUSTATUD LIPP ON VÕLG: tähtaeg on ANDMED, mitte lubadus kommentaaris.
const expired = C.staleFlags(C.FLAGS, new Date('2026-10-15'));
console.log(`   tähtaja ületanud lippe: ${expired.length}`);
on('★★★ tähtaja ületanud lipud tulevad nimekirjana välja', expired.length, 2);
on('★★ ja iga rida nimetab OMANIKU', expired.every((r) => r.includes('omanik')), true);

for (const tag of ['piletikassa:with-secret', 'piletikassa:clean']) {
  await run('docker', ['rmi', '-f', tag]).catch(() => {});
}

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
