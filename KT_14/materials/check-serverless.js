// C14 Ex5 — ETTE ANTUD proovijooks.  node check-serverless.js
//
// ★★ SIIN MÕÕDETAKSE KAHTE ASJA: paljas Node’i protsessi käivitus (see on
//    külmkäivituse PÕRAND) ja serva latentsivõit Ex1 mudeli peal.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { createHash } from 'node:crypto';
import * as S from '../cloud/serverless.js';
import * as M from '../cloud/models.js';

const start = promisify(execFile);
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

// ── 1. ★★★ SIDUMINE ASENDAB KOODI ───────────────────────────────────────
on('★ päästikuid on täpselt üks', S.BINDING_KINDS.trigger.includes('täpselt üks'), true);
on('★★ väljundsidumine kirjutab SINU tagastatud väärtuse',
   S.BINDING_KINDS.output.includes('tagastad'), true);
console.log(`   sama töö: käsitsi ${S.TWO_SHAPES.byHand.length} sammu, ` +
            `sidumisega ${S.TWO_SHAPES.binding.length}`);
on('★★★ sidumine võtab viis sammu ära ja jätab kaks',
   [S.TWO_SHAPES.byHand.length, S.TWO_SHAPES.binding.length], [5, 2]);

const f = S.makeFunction({ trigger: 'http', inputs: ['event'],
                            outputs: ['order', 'message'] });
on('★ sidumisi kokku neli', f.bindingCount, 4);
const result = await f.start({ seatCount: 2 }, async (input) =>
  ({ order: { seatCount: input.seatCount, state: 'pending' }, message: 'pilet ostetud' }));
on('★★★ ÜKS tagastus kirjutab KAHTE kohta',
   [result.order.state, result.message], ['pending', 'pilet ostetud']);
on('★ puuduv väljund jääb nulliks',
   (await S.makeFunction({ trigger: 'http', outputs: ['log'] })
     .start({}, async () => ({}))).log, null);
on('★★ päästikuta funktsiooni ei ole',
   (() => { try { S.makeFunction({}); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');
on('★★★ ja sidumine EI TEE funktsiooni idempotentseks (C13 Ex5)',
   S.BINDING_LIMIT.includes('idempotentsus on ikka sinu'), true);

// ── 2. ★★★ ARVE ON KUTSED PLUS MÄLU KORDA AEG ───────────────────────────
const small = S.costPerMonth({ calls: 200_000, lengthMs: 120, memMb: 128 });
const same128 = S.gbSeconds({ calls: 1_000_000, lengthMs: 200, memMb: 128 });
const same512 = S.gbSeconds({ calls: 1_000_000, lengthMs: 200, memMb: 512 });

console.log(`   sama miljon kutset, sama 200 ms: 128 MB -> ${same128} GB-s, ` +
            `512 MB -> ${same512} GB-s (${Math.round(same512 / same128)} korda rohkem)`);
on('★★★ neli korda suurem mälu on neli korda kallim', same512 / same128, 4);
on('★★ väike rakendus mahub tasuta kvooti', small.freeInside, true);
on('   ja maksab null', small.usd, 0);

const big = S.costPerMonth({ calls: 5_000_000, lengthMs: 300, memMb: 512 });
console.log(`   viis miljonit kutset 300 ms 512 MB: ${big.gbs} GB-s, ` +
            `üle kvoodi ${big.gbsOver} GB-s, arve ${big.usd} USD`);
on('★★ üle kvoodi minnes tuleb arve', big.freeInside, false);
on('★ ja ta on nullist suurem', big.usd > 0, true);

on('★★★ 10 ms funktsioon maksab ikka 100 ms eest — ümardus on ülespoole',
   S.gbSeconds({ calls: 1, lengthMs: 10, memMb: 128 }),
   S.gbSeconds({ calls: 1, lengthMs: 100, memMb: 128 }));
on('★★ ja 130 MB maksab 256 MB eest',
   S.gbSeconds({ calls: 1, lengthMs: 100, memMb: 130 }),
   S.gbSeconds({ calls: 1, lengthMs: 100, memMb: 256 }));

// ── 3. ★★ KÜLMKÄIVITUSE PÕRAND ──────────────────────────────────────────
const measurements = [];
for (let i = 0; i < 5; i += 1) {
  const t0 = performance.now();
  await start(process.execPath, ['-e', '0']);
  measurements.push(performance.now() - t0);
}
measurements.sort((a, b) => a - b);
const nodeStart = Math.round(measurements[2]);
console.log(`   MÕÕDETUD: paljas Node’i protsess käivitub ${nodeStart} ms — ja see on ` +
            `PÕRAND, mitte päris külmkäivitus (sinna lisandub platvorm ja sinu paketid)`);
on('★ protsessi käivitus on mõõdetav ja nullist suurem', nodeStart > 0, true);
on('★★★ V8-isolaat servas on teine suurusjärk',
   S.EDGE.start.includes('millisekundid'), true);
on('★★ tarbimisplaanil skaleerub teenus NULLINI — sellest tuleb külmkäivitus',
   S.COLD_START_CURE.always_ready.includes('maksab kogu aeg'), true);
on('★ väiksem pakett aitab (C12 Ex5)',
   S.COLD_START_CURE.smaller_bundle.includes('vähem sõltuvusi'), true);

// ── 4. ★★★ SERV ON NELJAS MUDEL ─────────────────────────────────────────
on('★★★ servas ei ole failisüsteemi', S.EDGE.missing.includes('fs ja failisüsteem'), true);
on('★★ ega toorest TCP-d', S.EDGE.missing.some((x) => x.includes('net-pesad')), true);
on('★ R2 müügiargument on väljundliiklus', S.EDGE_STORE.r2.includes('väljundliikluse'), true);
on('★★ D1 on SQLite serva peal', S.EDGE_STORE.d1.includes('SQLite'), true);

// ★ suitableRuntime tagastab ühe neist neljast sõnest:
//     'Node — App Service or Functions', 'edge — V8 isolate near the user',
//     'Functions on consumption plan', 'App Service'
cellOk('★★★ käitusaeg', 'needsFile',
       S.suitableRuntime({ needsFile: true }), 'c504b9c2273d');
cellOk('★★★ käitusaeg', 'cpuMs 400',
       S.suitableRuntime({ cpuMs: 400 }), 'efb1c0b99e9b');
cellOk('★★ käitusaeg', 'cpuMs 5, usersWorldwide',
       S.suitableRuntime({ cpuMs: 5, usersWorldwide: true }), 'e6f5e84e6c54');
cellOk('★ käitusaeg', 'cpuMs 5, requestsPerSecond 0.2',
       S.suitableRuntime({ cpuMs: 5, requestsPerSecond: 0.2 }), 'ebb9f32c5fca');

// ★★★ JA SIIN ON SERVA VÕIT ARVUS — Ex1 mudeli peal, mitte jutuna.
const dublin = M.REGIONS['north-europe'];
const dublinRtt = M.minRttMs(dublin.km);
const edgeRtt = M.minRttMs(30);          // lähim serva-punkt, ligikaudu Tallinnas
const everything = 3;                                  // TLS + päring + vastus
console.log(`   ${everything} edasi-tagasi käiku: Dublini kaudu ` +
            `${Math.round(dublinRtt * everything * 10) / 10} ms, servast ` +
            `${Math.round(edgeRtt * everything * 10) / 10} ms — vahe ` +
            `${Math.round((dublinRtt - edgeRtt) * everything * 10) / 10} ms`);
// ★ Silt EI KANNA arvu, sest arv tuleb mudelist ja muutub piirkonnaga —
//   trükitud rida ülal on see, mis ta praegu on.
on('★★★ serv võidab kolme käigu peal kümneid millisekundeid',
   (dublinRtt - edgeRtt) * everything > 45, true);
on('★★★ AGA andmed jäävad sinna, kus nad on',
   S.EDGE_LIMIT.includes('andmed jäävad'), true);

console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
