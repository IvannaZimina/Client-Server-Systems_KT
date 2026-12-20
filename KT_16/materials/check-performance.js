// C16 Ex4 — ETTE ANTUD proovijooks.  node check-performance.js
//
// ★★ PAKKIMINE MÕÕDETAKSE BAITIDES: sama vastus kolmel kujul.
import { gzipSync, brotliCompressSync } from 'node:zlib';
import { randomBytes, createHash } from 'node:crypto';
import * as J from '../runtime/performance.js';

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
const watchdog = setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`); process.exit(1);
}, WATCHDOG_MS);

// ── 1. ★★★ PAKKIMINE PÄRIS ANDMETE PEAL ─────────────────────────────────
const events = Array.from({ length: 200 }, (_, i) => ({
  id: i + 1,
  name: `Sügiskontsert nr ${i + 1}`,
  venue: 'Piletikassa suur saal, Tallinn',
  date: '2026-10-12T19:00:00.000Z',
  price: 24.5,
  seats: 300,
  description: 'Klassikaline kontsert kahes osas, vaheajaga.',
}));
const body = JSON.stringify(events);
const gzip = gzipSync(body);
const brotli = brotliCompressSync(body);

console.log(`   sama JSON: pakkimata ${Buffer.byteLength(body)} B, gzip ${gzip.length} B ` +
            `(${Math.round((1 - gzip.length / body.length) * 100)}% väiksem), ` +
            `brotli ${brotli.length} B`);
on('★★★ gzip vähendab JSON-i kordades', body.length / gzip.length > 3, true);
on('★★ brotli on gzipist väiksem või sama', brotli.length <= gzip.length, true);

// ★ Juba pakitud sisu on JUHUSLIKU moodi — just seepärast ei anna
//   teistkordne pakkimine midagi. Nullidest tehtud puhver pakiks kokku
//   99% ja jätaks vale mulje; siin on päris entroopia.
const image = randomBytes(50_000);
const imageGzip = gzipSync(image);
console.log(`   juba pakitud sisu (näiteks JPEG): ${image.length} B -> ` +
            `${imageGzip.length} B pakituna — pakkimine EI ANNA midagi`);
on('★★★ juba pakitud sisu ei lähe pakkides väiksemaks',
   imageGzip.length >= image.length * 0.98, true);
on('★ JSON on pakitav', J.shouldCompress('application/json', body.length).compress, true);
on('★★★ pilti EI PAKITA — ta on juba pakitud',
   J.shouldCompress('image/png', 50_000).reason, 'juba pakitud vorming');
// ★ Sama sisutüüp neljas suuruses: 300 B, 900 B, 1500 B ja 5000 B.
cellOk('★★ kas pakkida, neli suurust', 'application/json',
       JSON.stringify([300, 900, 1500, 5000]
         .map((bytes) => J.shouldCompress('application/json', bytes).compress)),
       '972f18eb2fba');

// ── 2. ★★★ KEHTETUKS TEGEMINE ───────────────────────────────────────────
on('★★ räsi nimes jõustub KOHE', J.INVALIDATE.hash_in_name.takesEffect, 'KOHE');
on('★★★ CDN-i puhastus jõustub minutitega',
   J.INVALIDATE.purge.takesEffect.includes('minutites'), true);
on('★★★ HTML-i ei saa räsiga nimetada',
   J.pickStrategy({ assetKind: 'html' }), 'short lifetime + validation');
on('★ JS ja CSS saavad', J.pickStrategy({ assetKind: 'js' }), 'hash in name');

const cdn = J.requestsToServer({ requests: 100_000, hitRate: 0.92 });
console.log(`   CDN 92% tabamusega: sinu serverini jõuab ${cdn.toServer} ` +
            `päringut 100 000-st (säästetud ${cdn.savedRequests})`);
on('★★★ 92% tabamus jätab serverile kaheksa tuhat päringut', cdn.toServer, 8_000);
on('★★ ja säästab 92 000', cdn.savedRequests, 92_000);
on('★★★ aga CDN vahemälustab ka KATKISE vastuse',
   J.CDN_TRAP.includes('katkise vastuse'), true);

clearTimeout(watchdog);
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
