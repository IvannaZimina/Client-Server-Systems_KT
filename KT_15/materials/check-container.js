// C15 Ex3 — ETTE ANTUD proovijooks.  node check-container.js
//
// ★★ SIIN EHITATAKSE PÄRIS KUJUTISED ja mõõdetakse nende SUURUS. Jooks
//    võtab paar minutit ja vajab Dockerit ning võrku.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, readFile, cp, readdir, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { join, relative } from 'node:path';
import * as K from '../deploy/container.js';

const run = promisify(execFile);
let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 240000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. STAATILINE OSA: KIHTIDE JÄRJEKORD JA npm ci ──────────────────────
on('★★ naiivsel Dockerfile’il on neli viga', K.NAIVE_FLAWS.length, 4);
on('★★★ kood ENNE paigaldust tühistab vahemälu',
   K.layerOrder(K.NAIVE.split('\n')).ok, false);
// ★ `?? ''` on siin selleks, et VIGANE lahendus annaks NIMETATUD leiu, mitte
//   krahhi: null.includes(...) katkestaks kogu jooksu ja lugeja ei näeks,
//   MIS kukkus.
on('   ja põhjus on nimetatud',
   (K.layerOrder(K.NAIVE.split('\n')).reason ?? '').includes('tühistab vahemälu'),
   true);
on('★★★ mitmeastmelisel on järjekord korras',
   K.layerOrder(K.MULTISTAGE.split('\n')).ok, true);
on('★★ ja teine aste algab uue FROM-iga',
   K.MULTISTAGE.split('\n').filter((r) => r.startsWith('FROM')).length, 2);
on('★★ käitusaste võtab ehitusastmest valmis tulemuse',
   K.MULTISTAGE.includes('COPY --from=build'), true);
const runtime = K.MULTISTAGE.split(/^FROM /m).at(-1);
on('★★★ käitusaste ei paigalda midagi: npm-i seal ei ole', /\bnpm\b/.test(runtime), false);

const fast = K.buildTime({ installS: 40, copyS: 2, codeChange: true,
                               orderOk: true });
const slow = K.buildTime({ installS: 40, copyS: 2, codeChange: true,
                                 orderOk: false });
console.log(`   üks koodirida muutus: õige järjekord ${fast.seconds} s, ` +
            `vale järjekord ${slow.seconds} s`);
on('★★★ vale järjekord maksab iga koodimuudatuse juures paigalduse hinna',
   [fast.seconds, slow.seconds], [2, 42]);
on('★ muutuseta ehitus on null', K.buildTime({ installS: 40, copyS: 2,
                                                  codeChange: false }).seconds, 0);

on('★★★ npm ci NÕUAB lukustusfaili', K.CI_VS_INSTALL['npm ci'].repeatable, true);
on('★★ npm install võib teda MUUTA', K.CI_VS_INSTALL['npm install'].repeatable, false);
on('★★★ ilma lukustusfailita ei ole ehitus korratav',
   K.isRepeatable({ lockFileExists: false, cmd: 'npm ci' }).repeatable, false);
on('   ja põhjus ütleb, miks',
   K.isRepeatable({ lockFileExists: false, cmd: 'npm ci' }).reason.includes('juhus'), true);

// ── 2. ★★★ EHITUSE KONTEKST ─────────────────────────────────────────────
// KRIITILINE: `.pathname` on PROTSENTKODEERITUD -- `ö` -> `%C3%B6`,
//   tühik -> `%20`. Kaustanimi on `Kontrolltööd/C15. Juurutamine ja
//   CI-CD`, seega jõudis `fs`-ini tee, mida ei ole olemas. Vana rida
//   võttis maha ainult juhtiva kaldkriipsu. `fileURLToPath` dekodeerib.
const APP = fileURLToPath(new URL('./app/', import.meta.url));
const totalFiles = [];
const whole = async (dir) => {
  for (const record of await readdir(dir, { withFileTypes: true })) {
    const path = join(dir, record.name);
    if (record.isDirectory()) await whole(path);
    else totalFiles.push({ path: relative(APP, path).replaceAll('\\', '/'),
                           bytes: (await stat(path)).size });
  }
};
await whole(APP);
// ★ Lisame konteksti selle, mis päris kaustas ka oleks: node_modules ja .git.
const pretend = [...totalFiles,
                 { path: 'node_modules/express/index.js', bytes: 2_400_000 },
                 { path: '.git/objects/pack/pack-1.pack', bytes: 1_100_000 },
                 { path: 'server.log', bytes: 320_000 }];
const without = K.contextSize(pretend, []);
const withIgnore = K.contextSize(pretend);
console.log(`   ehituse kontekst: ilma .dockerignore-ta ` +
            `${Math.round(without.bytes / 1024)} kB (${without.fileCount} faili), ` +
            `temaga ${Math.round(withIgnore.bytes / 1024)} kB ` +
            `(${withIgnore.fileCount} faili)`);
on('★★★ .dockerignore jättis kolm suurt asja välja', withIgnore.excluded, 3);
on('★★ ja säästis üle kolme megabaidi', withIgnore.savedBytes > 3_000_000, true);
on('★ ilma temata ei jää midagi välja', without.excluded, 0);

// ── 3. ★★★ PÄRIS EHITUS: KAKS KUJUTIST, KAKS SUURUST ────────────────────
const root = await mkdtemp(join(tmpdir(), 'c15-docker-'));
await cp(APP, root, { recursive: true });
await writeFile(join(root, 'Dockerfile.naive'), K.NAIVE);
await writeFile(join(root, 'Dockerfile'), K.MULTISTAGE);

const build = async (dockerfile, tag) => {
  const t0 = performance.now();
  // ★★★ MITTE `-q`. Meid huvitab, KUST kiht tuli, ja seda ütleb docker ise —
  //     `--progress=plain` paneb sammu kõrvale sõna `CACHED`. Varem seisis siin
  //     ainult KELL ja väide „teine ehitus on kiirem“. Kell on soojal masinal
  //     müra: MÕÕDETUD 11.09 oli esimene ehitus täistabamus vahemälus (1461 ms)
  //     ja teine, mis peab koodikihi üle tegema, paratamatult AEGLASEM
  //     (2221 ms) — väide muutus valeks, ilma et miski oleks katki olnud.
  //     Mõõda seda, mida väidad, mitte tema asendust.
  const v = await run('docker',
    ['build', '--progress=plain', '-f', join(root, dockerfile), '-t', tag, root],
    { maxBuffer: 16 * 1024 * 1024 });
  const log = v.stdout + v.stderr;
  const step = log.split('\n').find((r) => r.includes('RUN npm ci'));
  const nr = step ? step.trim().split(' ')[0] : null;          // nt „#7“
  return { ms: Math.round(performance.now() - t0),
           stepFound: Boolean(nr),
           npmCiFromCache: Boolean(nr) && log.includes(nr + ' CACHED') };
};
const size = async (tag) => Number(await run('docker',
  ['image', 'inspect', tag, '--format', '{{.Size}}']).then((v) => v.stdout.trim()));

const naive = await build('Dockerfile.naive', 'piletikassa:naive');
const many = await build('Dockerfile', 'piletikassa:multistage');
const naiveMb = Math.round(await size('piletikassa:naive') / 1e6);
const manyMb = Math.round(await size('piletikassa:multistage') / 1e6);

console.log(`   MÕÕDETUD kujutise maht: naiivne ${naiveMb} MB, ` +
            `mitmeastmeline ${manyMb} MB`);
console.log(`   ★ mitmeastmeline on ${Math.round(naiveMb / manyMb)} korda väiksem ` +
            `(sama rakendus, sama Node)`);
on('★★★ mitmeastmeline kujutis on väiksem', manyMb < naiveMb, true);
on('★★★ ja vahe on kordades, mitte protsentides', naiveMb / manyMb > 3, true);
on('★ mõlemad ehitati päriselt', [naive.ms > 0, many.ms > 0], [true, true]);
const modules = (await run('docker', ['run', '--rm', '--entrypoint', 'sh', 'piletikassa:multistage',
  '-c', 'find / -type d -name node_modules -path "*/app/*" | head -1'])).stdout.trim();
console.log(`   node_modules lõppkujutises: ${modules || 'ei ole'}`);
on('★★★ lõppkujutises ei ole rakenduse node_modules’it', modules, '');

// ★★ VAHEMÄLU: muudame AINULT koodi ja ehitame uuesti.
await writeFile(join(root, 'server.js'),
                (await readFile(join(root, 'server.js'), 'utf8')) + '\n// muudatus\n');
const second = await build('Dockerfile', 'piletikassa:multistage2');
console.log(`   MÕÕDETUD: esimene ehitus ${many.ms} ms, ` +
            `sama kujutis pärast ÜHE koodirea muutust ${second.ms} ms`);
console.log(`   ★ ja docker ISE ütleb, kust npm ci kiht tuli: ` +
            `${second.npmCiFromCache ? 'CACHED' : 'ehitati uuesti'}`);
on('★★ ehituse sammud on nähtavad (ilma -q)', second.stepFound, true);
on('★★★ npm ci kiht tuli VAHEMÄLUST — seda ütleb docker, mitte kell',
   second.npmCiFromCache, true);

// ★★ OMA NIMI JA OMA KORISTUS ETTE. Koristus on selle faili LÕPUS, seega
//    katkestatud jooks (ajalõpp, Ctrl+C) jätab konteineri porti hoidma ja
//    JÄRGMINE jooks kukub „port is already allocated“ peale — veateatega, mis
//    osutab sinu koodile, mitte eelmisele jooksule. Nimi on MEIE oma, seega
//    `rm -f` tema peale ei saa kunagi tappa kellegi teise konteinerit.
const NAME = 'c15-container-trial';
await run('docker', ['rm', '-f', NAME]).catch(() => {});
// ★★ Ja kujutis JOOKSEB — suurus üksi ei ole tõend.
const containerId = (await run('docker',
  ['run', '-d', '--name', NAME, '-p', '3599:3000', '-e', 'VERSION=v-container',
   'piletikassa:multistage'])).stdout.trim();
let response = null;
// ★★★ IGA KATSE VAJAB OMA AJALÕPPU. Tsükkel on piiratud KORDADE arvuga, aga
//     mitte AJAGA: Dockeri pordisuunaja VÕTAB ühenduse vastu kohe, ka siis kui
//     rakendus konteineri sees veel ei kuula. Seega `fetch` ei saa „connection
//     refused“, vaid jääb vastust ootama — ja ilma signaalita ootab ta minuteid.
//     MÕÕDETUD 11.09: üks selline ootus hoidis proovijooksu 600 sekundit kinni.
//     40 katset × (2 s + 0,25 s) = kõige rohkem 90 s, valvurist tublisti allpool.
for (let i = 0; i < 40 && !response; i += 1) {
  response = await fetch('http://127.0.0.1:3599/health', { signal: AbortSignal.timeout(2000) })
    .then((v) => v.json()).catch(() => null);
  if (!response) await new Promise((r) => setTimeout(r, 250));
}
await run('docker', ['rm', '-f', containerId]);
console.log(`   konteineri /health vastas: ${JSON.stringify(response)}`);
on('★★★ kujutis JOOKSEB ja tervisekontroll vastab', response?.state, 'ok');
on('★★ versioon tuli keskkonnamuutujast', response?.version, 'v-container');
on('★★★ ja NODE_ENV on kujutises tootmine', response?.env, 'production');

for (const tag of ['piletikassa:naive', 'piletikassa:multistage',
                    'piletikassa:multistage2']) {
  await run('docker', ['rmi', '-f', tag]).catch(() => {});
}

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
