// C15 Ex2 — ETTE ANTUD proovijooks.  node check-strategy.js
//
// ★★ GIT-PÕHINE JUURUTUS TEHAKSE SIIN PÄRISELT ÄRA: paljas hoidla, push,
//    töökausta väljavõte. Täpselt see, mida platvorm sinu eest teeb.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile, readFile, mkdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import * as S from '../deploy/strategy.js';

const run = promisify(execFile);
let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 90000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ VÄLJALASKE STRATEEGIA ON PLAHVATUSRAADIUS ────────────────────
const USERS = 10_000;
const bang = S.release({ userCount: USERS, strategy: 'big bang' });
const blue = S.release({ userCount: USERS, strategy: 'blue-green',
                             detectedAt: 1, totalTime: 10 });
const canary = S.release({ userCount: USERS, strategy: 'canary',
                              canaryPercent: 5 });

console.log(`   SAMA katkine versioon, ${USERS} kasutajat:`);
console.log(`   suur pauk ${bang.touched} (${bang.share}%) | ` +
            `sinine-roheline ${blue.touched} (${blue.share}%) | ` +
            `kanaarilind ${canary.touched} (${canary.share}%)`);
console.log(`   ★ kanaarilind puudutab ${Math.round(bang.touched / canary.touched)} ` +
            `korda vähem kasutajaid kui suur pauk`);
on('★★★ suur pauk puudutab KÕIKI', [bang.touched, bang.share], [10_000, 100]);
on('★★ sinine-roheline ainult neid, kes jõuavad enne tagasivahetust',
   [blue.touched, blue.share], [1_000, 10]);
on('★★★ kanaarilind viit protsenti', [canary.touched, canary.share], [500, 5]);
on('★ tundmatu strateegia VISKAB',
   (() => { try { S.release({ userCount: 1, strategy: 'hope' }); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');
on('★★ kiirem avastamine vähendab puudutatuid',
   S.release({ userCount: USERS, strategy: 'blue-green',
                 detectedAt: 1, totalTime: 100 }).touched, 100);
on('★★★ ja sinise-rohelise HIND on kaks keskkonda korraga',
   S.BLUE_GREEN_COST.includes('kahekordset arvet'), true);

on('★★ käsitsi juurutus ei ole korratav', S.WAYS.byHand.repeatable, false);
on('★★★ ja tema päris risk on VAHESEIS', S.INTERIM_TRAP.includes('segu vanast ja uuest'), true);
on('★★ konteineri tagasitee on eelmine SILT', S.WAYS.container.back.includes('SILT'), true);

// ── 2. ★★★ GIT-PÕHINE JUURUTUS PÄRISELT ─────────────────────────────────
const root = await mkdtemp(join(tmpdir(), 'c15-git-'));
const local = join(root, 'local');
const bare = join(root, 'piletikassa.git');
const workDir = join(root, 'app');
await mkdir(local); await mkdir(workDir);

const git = (dir, ...arg) => run('git', ['-C', dir, ...arg]).then((v) => v.stdout.trim());

await run('git', ['init', '--bare', '-b', 'main', bare]);
await git(local, 'init', '-b', 'main');
await git(local, 'config', 'user.email', 'tudeng@piletikassa.ee');
await git(local, 'config', 'user.name', 'Tudeng');
await writeFile(join(local, 'version.txt'), 'v1');
await git(local, 'add', '.');
await git(local, 'commit', '-m', 'v1');
await git(local, 'remote', 'add', 'production', bare);
await git(local, 'push', '-q', 'production', 'main');

// ★★ SEE ÜKS RIDA ONGI „JUURUTAMINE“: paljas hoidla kirjutab töökausta üle.
//    Platvormi konks teeb täpselt sama, ainult et sinu eest.
const deploy = () => run('git', ['--git-dir', bare, '--work-tree', workDir,
                                      'checkout', '-f', 'main']);
await deploy();
const first = (await readFile(join(workDir, 'version.txt'), 'utf8')).trim();
const bareState = await run('git', ['--git-dir', bare, 'rev-parse', 'main'])
  .then((v) => v.stdout.trim());
const localState = await git(local, 'rev-parse', 'main');

console.log(`   juurutatud töökausta sisu: ${first}; ` +
            `kommit kohapeal ja serveris sama: ${bareState === localState ? 'JAH' : 'EI'}`);
on('★★★ töökausta ilmus see, mille sa pushisid', first, 'v1');
on('★★ ja serveri kommit on TÄPSELT sinu oma', bareState, localState);

// ★★★ TEINE JUURUTUS: sama kolm sammu, uus sisu.
await writeFile(join(local, 'version.txt'), 'v2');
await git(local, 'commit', '-am', 'v2');
await git(local, 'push', '-q', 'production', 'main');
await deploy();
on('★★ teine push toob teise versiooni',
   (await readFile(join(workDir, 'version.txt'), 'utf8')).trim(), 'v2');

// ★★★ JA TAGASIPÖÖRAMINE ON SAMA KÄSK EELMISE KOMMITIGA — mitte uus ehitus.
const previous = await run('git', ['--git-dir', bare, 'rev-parse', 'main~1'])
  .then((v) => v.stdout.trim());
await run('git', ['--git-dir', bare, '--work-tree', workDir, 'checkout', '-f', previous]);
const back = (await readFile(join(workDir, 'version.txt'), 'utf8')).trim();
console.log(`   tagasipööramine eelmisele kommitile andis: ${back}`);
on('★★★ tagasipööramine on SAMA käsk, teine kommit', back, 'v1');
on('★★ ja sammud on kirjas', S.GIT_STEPS.length, 5);
on('★★★ aga ehitus toimub SERVERIS — seal avastad keskkonnavahe',
   S.GIT_LIMIT.includes('SERVERIS'), true);

// ── 2b. ★★★ HARU, ÜHENDAMINE JA VÄLJALASKE SILT ─────────────────────────
// Loengu 15 töövoog EELDAB haru: `push: { branches: [main] }` ja „punane CI
// peatab ÜHENDAMISE“. Ilma haruta ei ole kumbagi lauset olemas. Siin tehakse
// ta päriselt ära — sama paljas hoidla, sama juurutuskäsk.
await deploy();                        // tagasi main-i peale: töökaustas v2

await git(local, 'checkout', '-q', '-b', 'price-list');
await writeFile(join(local, 'version.txt'), 'v3');
await git(local, 'commit', '-am', 'v3 hinnakiri');
await git(local, 'push', '-q', 'production', 'price-list');
await deploy();                        // juurutus käib ikka main pealt
const afterBranch = (await readFile(join(workDir, 'version.txt'), 'utf8')).trim();
console.log(`   haru pushitud, aga tootmises on endiselt: ${afterBranch}`);
on('★★★ haru push EI jõua tootmisse — juurutus käib main pealt', afterBranch, 'v2');

await git(local, 'checkout', '-q', 'main');
await git(local, 'merge', '--no-ff', '-m', 'ühenda hinnakiri', 'price-list');
await git(local, 'push', '-q', 'production', 'main');
await deploy();
on('★★★ alles ÜHENDAMINE viib muudatuse tootmisse',
   (await readFile(join(workDir, 'version.txt'), 'utf8')).trim(), 'v3');

// ★★ VÄLJALASKE SILT: nimi, mis ei liigu.
await git(local, 'tag', '-a', 'v1.0', '-m', 'esimene väljalase');
await git(local, 'push', '-q', 'production', 'v1.0');
const deployTag = () => run('git', ['--git-dir', bare, '--work-tree', workDir,
                                          'checkout', '-f', 'v1.0']);
await deployTag();
on('★★ sildi peale juurutamine annab sama sisu',
   (await readFile(join(workDir, 'version.txt'), 'utf8')).trim(), 'v3');

// ★★★ JA SIIN ON KOGU SILDI MÕTE: main liigub edasi, silt EI LIIGU.
await writeFile(join(local, 'version.txt'), 'v4');
await git(local, 'commit', '-am', 'v4');
await git(local, 'push', '-q', 'production', 'main');
await deployTag();
const tagContent = (await readFile(join(workDir, 'version.txt'), 'utf8')).trim();
const mainState = await run('git', ['--git-dir', bare, 'rev-parse', 'main'])
  .then((v) => v.stdout.trim());
const tagState = await run('git', ['--git-dir', bare, 'rev-parse', 'v1.0^{commit}'])
  .then((v) => v.stdout.trim());
console.log(`   main on nüüd v4, aga silt v1.0 annab endiselt: ${tagContent}`);
on('★★★ silt on MUUTUMATU: main liikus, silt ei liikunud', tagContent, 'v3');
on('★★ ja need on päriselt eri kommitid', tagState !== mainState, true);
on('★★ haru sammud on kirjas', S.BRANCH_STEPS.length, 5);
on('★★★ ja silt ei ole haru nimi', S.TAG_PROMISE.includes('MUUTUMATU'), true);

// ── 3. MIS TEEB JUURUTUSE VÕIMATUKS ─────────────────────────────────────
const ready = S.isDeployable({ committed: true, remoteBranchExists: true,
                                 lockFile: true, testsGreen: true });
const brokenOne = S.isDeployable({ committed: false, remoteBranchExists: true,
                                  lockFile: false, testsGreen: false });
console.log(`   takistusi: valmis projektil ${ready.obstacles.length}, ` +
            `katkisel ${brokenOne.obstacles.length}`);
on('★ valmis projekt on juurutatav', ready.deployable, true);
on('★★★ katkisel on kolm takistust ja kõik nimetatud', brokenOne.obstacles.length, 3);
on('★★ lukustusfaili puudumine on nende hulgas',
   brokenOne.obstacles.some((x) => x.includes('package-lock.json')), true);

// ── 4. ★★ KÜLMKÄIVITUS PÄRAST SEISAKUT ──────────────────────────────────
on('★★ tasuta aste magab pärast vaikust', S.DOWNTIME_EFFECT.free.includes('magab'), true);
on('★★★ ja pingimine EI OLE lahendus, mille eest sa ei maksa',
   S.DOWNTIME_EFFECT.what_not.includes('kvoodi raiskamine'), true);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
