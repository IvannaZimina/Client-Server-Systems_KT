// C14 Ex2 — ETTE ANTUD proovijooks.  node check-resources.js
import * as R from '../cloud/resources.js';

let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 60000);
setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`);
  process.exit(1);
}, WATCHDOG_MS);

// ── 1. TASUTA KONTO ON PIIR ─────────────────────────────────────────────
on('★★ tudengikonto ei nõua pangakaarti', R.STUDENT_ACCOUNT.card.includes('EI OLE'), true);
on('★★★ ja krediidi lõppedes teenused PEATUVAD, arvet ei tule',
   R.STUDENT_ACCOUNT.atEnd.includes('PEATUVAD'), true);
on('★ tasuta astmeid on neli', R.STUDENT_ACCOUNT.free_tiers.length, 4);

// ── 2. ★★★ RESSURSIRÜHM ON KUSTUTAMISE ÜHIK ─────────────────────────────
const RESOURCES = [{ name: 'app-piletikassa-prod-neu' }, { name: 'stpiletikassaprodneu' },
                   { name: 'kv-piletikassa-prod-neu' }, { name: 'mysql-piletikassa-prod' },
                   { name: 'appi-piletikassa-prod' }];

const byHand = R.makeGroup(RESOURCES);
const left = byHand.deleteOneByOne(['app-piletikassa-prod-neu', 'stpiletikassaprodneu',
                                       'kv-piletikassa-prod-neu', 'mysql-piletikassa-prod']);
const withGroup = R.makeGroup(RESOURCES);
const leftWithGroup = withGroup.deleteGroup();

console.log(`   viis ressurssi: käsitsi neli kustutatud -> jäi ${left.length} ` +
            `(${left.join(', ')}); rühma kustutades jäi ${leftWithGroup.length}`);
on('★★★ käsitsi kustutades jääb see, mis ununes', left, ['appi-piletikassa-prod']);
on('★★★ rühma kustutamine ei jäta midagi', leftWithGroup.length, 0);
on('   ja loendur nõustub', withGroup.aliveCount(), 0);
on('★★ rühma piirkond on ainult metaandmete koht',
   R.GROUP.region.includes('METAANDMETE'), true);
on('★★ reegel: üks katsetus, üks rühm', R.GROUP.rule.includes('üks katsetus'), true);

// ── 3. ★★★ NIMEREEGLID ON MÄRGIREEGLID ──────────────────────────────────
const cases = [
  ['storageAccount', 'stpiletikassaprodneu', true],
  ['storageAccount', 'st-piletikassa-prod', false],     // sidekriips keelatud
  ['storageAccount', 'STPiletikassa', false],           // suurtähed keelatud
  ['storageAccount', 'st', false],                      // liiga lühike
  ['storageAccount', 'st' + 'a'.repeat(30), false],     // liiga pikk
  ['resourceGroup', 'rg-piletikassa-prod-neu', true],
  ['webApp', 'app-piletikassa-prod-neu', true],
  ['webApp', 'app-piletikassa-', false],                // lõpeb sidekriipsuga
  ['keyVault', 'kv-piletikassa-prod-neu', true],
];
const answers = cases.map(([t, n]) => R.checkName(t, n).ok);
console.log(`   ${cases.length} nimekatset: läbis ${answers.filter(Boolean).length}, ` +
            `kukkus ${answers.filter((x) => !x).length}`);
on('★★★ iga katse annab oodatud vastuse', answers, cases.map(([, , o]) => o));
on('★★ ja põhjus on nimetatud',
   R.checkName('storageAccount', 'st-piletikassa').errors, ['lubamatu märk']);
on('★ liiga lühike nimi ütleb pikkuse välja',
   R.checkName('storageAccount', 'st').errors[0].includes('pikkus 2'), true);
on('★★★ salvestuskonto nimi on GLOBAALSELT unikaalne',
   R.NAME_RULES.storageAccount.global, true);
on('   sest ta on osa domeenist', R.NAME_RULES.storageAccount.why.includes('domeenist'), true);
on('★ ressursirühm on unikaalne ainult tellimuse sees',
   R.NAME_RULES.resourceGroup.global, false);

const reg = R.makeRegistry(['stpiletikassaprodneu']);
on('★★★ võetud nimi ei ole vaba', reg.attempt('stpiletikassaprodneu').free, false);
on('★ vaba nimi läheb läbi', reg.attempt('stpiletikassatestneu').free, true);
on('★★ ja teist korda enam mitte', reg.attempt('stpiletikassatestneu').free, false);

// ── 4. NIMETAMISE KOKKULEPE ANNAB KAKS ERI KUJU ─────────────────────────
const account = R.makeName({ type: 'storageAccount', project: 'piletikassa',
                          env: 'prod', region: 'north-europe' });
const app = R.makeName({ type: 'webApp', project: 'piletikassa',
                             env: 'prod', region: 'north-europe' });
console.log(`   SAMA kokkulepe: salvestuskonto ${account.name} | veebirakendus ${app.name}`);
on('★★★ salvestuskonto nimi on ilma sidekriipsudeta', account.name, 'stpiletikassaprodneu');
on('★★ veebirakendus sidekriipsudega', app.name, 'app-piletikassa-prod-neu');
on('★ mõlemad läbivad oma reeglid', [account.ok, app.ok], [true, true]);
on('★ piirkond lüheneb kolme täheni', R.ACRONYMS['north-europe'], 'neu');

// ── 5. CLI ON AINUS KORRATAV TEE ────────────────────────────────────────
on('★ rühma loomine nimetab piirkonna',
   R.azCmd('group', { group: 'rg-x', region: 'northeurope' }).includes('--location northeurope'),
   true);
on('★★ salvestuskonto käsk nimetab SKU',
   R.azCmd('storage', { name: 'stx', group: 'rg-x', region: 'northeurope' })
     .includes('Standard_LRS'), true);
on('★★★ seadete käsk EI PANE saladust käsureale',
   R.azCmd('settings', { name: 'app-x', group: 'rg-x', keys: ['DB_PASSWORD'] })
     .includes('@secret'), true);
on('★★★ ja koristuskäsk on olemas',
   R.azCmd('remove', { group: 'rg-x' }), 'az group delete --name rg-x --yes --no-wait');
on('★ tundmatu tegu VISKAB',
   (() => { try { R.azCmd('fly', {}); return 'passed'; }
            catch (e) { return e.constructor.name; } })(), 'RangeError');
on('★★ koristuse reegel on kirjas', R.CLEANUP_RULE.includes('az group delete'), true);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
