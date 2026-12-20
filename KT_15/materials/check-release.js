// C15 Ex6 — ETTE ANTUD proovijooks.  node check-release.js
//
// ★★ SIIN PANNAKSE PÄRIS NGINX rakenduse ette (Docker) ja mõõdetakse KAKS
//    asja: kas päised jõuavad kohale ja mida rakendus arvab kliendi
//    IP-aadressist. Teine neist on see, mis vaikselt katki läheb.
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import express from 'express';
import * as V from '../deploy/release.js';

const run = promisify(execFile);
let ok = 0; const broken = [];
const on = (t, a, b) => { (JSON.stringify(a) === JSON.stringify(b)) ? ok++
  : broken.push(`${t}: sain ${JSON.stringify(a)}, ootasin ${JSON.stringify(b)}`); };

const WATCHDOG_MS = Number(process.env.WATCHDOG_MS ?? 180000);
const watchdog = setTimeout(() => {
  console.log(`   !! JOOKS RIPUB üle ${WATCHDOG_MS / 1000} s.`); process.exit(1);
}, WATCHDOG_MS);

// ── 1. SEADISTUSE KONTROLL ──────────────────────────────────────────────
// ★ Seadistused, mida auditProxy loeb. Esimesed kaks on loengu slaidi
//   „Pöördproxy ja HTTPS“ kaks kuju, ülejäänud on ühe vea võrra teistsugused.
const conf = (port80, tlsBody) => [
  'server {', '  listen 80;', '  server_name piletikassa.ee;', ...port80, '}',
  'server {', '  listen 443 ssl;', '  server_name piletikassa.ee;',
  '  ssl_certificate     /etc/letsencrypt/live/piletikassa.ee/fullchain.pem;',
  '  ssl_certificate_key /etc/letsencrypt/live/piletikassa.ee/privkey.pem;',
  ...tlsBody, '}',
].join('\n');
const PASS = ['  location / {', '    proxy_pass http://127.0.0.1:3000;', '  }'];
const REDIRECT = ['  return 301 https://$host$request_uri;'];
const HEADERS = (forwardedFor = '$proxy_add_x_forwarded_for') => [
  '  proxy_set_header Host $host;',
  `  proxy_set_header X-Forwarded-For ${forwardedFor};`,
  '  proxy_set_header X-Forwarded-Proto $scheme;',
];
const inLocation = ['  location / {', '    proxy_pass http://127.0.0.1:3000;',
  ...HEADERS().map((h) => `  ${h}`), '  }'];
const ALL = ['redirect', 'host', 'forwardedFor', 'forwardedProto'];

const bad = V.auditProxy(conf(PASS, PASS));
const good = V.auditProxy(conf(REDIRECT, [...HEADERS(), ...PASS]));
console.log(`   seadistuse kontroll: loengu ✗ kuju -> puudu ${bad.missing.length} ` +
            `(${bad.missing.join(', ')}); ✓ kuju -> puudu ${good.missing.length}`);
on('★★★ ✗ kujus puudub ümbersuunamine ja kõik kolm edastuspäist', bad.missing, ALL);
on('★★ ja iga puuduja juures on kirjas, mida ta lõhub', bad.breaks.length, ALL.length);
on('★★★ ✓ kuju läbib kontrolli', [good.ok, good.missing], [true, []]);
on('★★ päised location-ploki sees on sama head',
   V.auditProxy(conf(REDIRECT, inLocation)).missing, []);
on('★★★ $http_x_forwarded_for annab edasi kliendi enda päise — see ei ole edastus',
   V.auditProxy(conf(REDIRECT, [...HEADERS('$http_x_forwarded_for'), ...PASS])).missing,
   ['forwardedFor']);
on('★★ päised on, aga port 80 annab sisu välja: puudu on ainult ümbersuunamine',
   V.auditProxy(conf(PASS, [...HEADERS(), ...PASS])).missing, ['redirect']);
on('★ protokolli puudumine nimetab Secure-küpsise',
   V.auditProxy(conf(REDIRECT, [...HEADERS().slice(0, 2), ...PASS])).breaks.join(' ')
     .includes('Secure'), true);

// ── 2. ★★★ PÄRIS NGINX RAKENDUSE EES ────────────────────────────────────
// ★ Rakendus kuulab hostis; nginx jookseb konteineris ja pöördub tagasi.
const makeApp = (trustProxy) => {
  const app = express();
  if (trustProxy) app.set('trust proxy', 1);
  app.get('/who', (p, v) => v.json({
    ip: p.ip,
    forwardedFor: p.headers['x-forwarded-for'] ?? null,
    protocolName: p.protocol,
  }));
  return app;
};

const trusting = makeApp(true).listen(3611, '0.0.0.0');
const untrusted = makeApp(false).listen(3612, '0.0.0.0');
await Promise.all([trusting, untrusted].map((s) =>
  new Promise((r) => (s.listening ? r() : s.once('listening', r)))));

const root = await mkdtemp(join(tmpdir(), 'c15-nginx-'));
await writeFile(join(root, 'proxy.conf'), [
  'server {',
  '  listen 8080;',
  '  add_header X-Content-Type-Options nosniff always;',
  '  add_header X-Frame-Options DENY always;',
  '  location /trusting/ {',
  '    proxy_pass http://host.docker.internal:3611/;',
  '    proxy_set_header X-Real-IP $remote_addr;',
  '    proxy_set_header X-Forwarded-For 203.0.113.7;',
  '    proxy_set_header X-Forwarded-Proto https;',
  '  }',
  '  location /untrusting/ {',
  '    proxy_pass http://host.docker.internal:3612/;',
  '    proxy_set_header X-Real-IP $remote_addr;',
  '    proxy_set_header X-Forwarded-For 203.0.113.7;',
  '    proxy_set_header X-Forwarded-Proto https;',
  '  }',
  '}',
].join('\n'));

// ★★ OMA NIMI JA OMA KORISTUS ETTE. Koristus on selle faili LÕPUS, seega
//    katkestatud jooks (ajalõpp, Ctrl+C) jätab konteineri porti hoidma ja
//    JÄRGMINE jooks kukub „port is already allocated“ peale — veateatega, mis
//    osutab sinu koodile, mitte eelmisele jooksule. Nimi on MEIE oma, seega
//    `rm -f` tema peale ei saa kunagi tappa kellegi teise konteinerit.
const NAME = 'c15-nginx-trial';
await run('docker', ['rm', '-f', NAME]).catch(() => {});
const container = (await run('docker', ['run', '-d', '--name', NAME, '-p', '8099:8080',
  '--add-host', 'host.docker.internal:host-gateway',
  '-v', `${root.replaceAll('\\', '/')}/proxy.conf:/etc/nginx/conf.d/default.conf:ro`,
  'nginx:alpine'])).stdout.trim();

const ask = async (path) => {
  // ★★★ IGA KATSE VAJAB OMA AJALÕPPU. Tsükkel on piiratud KORDADE arvuga, aga
  //     mitte AJAGA: Dockeri pordisuunaja VÕTAB ühenduse vastu kohe, ka siis kui
  //     rakendus konteineri sees veel ei kuula. Seega `fetch` ei saa „connection
  //     refused“, vaid jääb vastust ootama — ja ilma signaalita ootab ta minuteid.
  //     MÕÕDETUD 11.09: üks selline ootus hoidis proovijooksu 600 sekundit kinni.
  //     40 katset × (2 s + 0,25 s) = kõige rohkem 90 s, valvurist tublisti allpool.
  for (let i = 0; i < 40; i += 1) {
    const v = await fetch(`http://127.0.0.1:8099${path}`, { signal: AbortSignal.timeout(2000) })
      .catch(() => null);
    if (v && v.ok) return { body: await v.json(), headers: v.headers };
    await new Promise((r) => setTimeout(r, 250));
  }
  return null;
};

const trustingResponse = await ask('/trusting/who');
const untrustedResponse = await ask('/untrusting/who');
await run('docker', ['rm', '-f', container]).catch(() => {});
trusting.close(); untrusted.close();

console.log(`   nginxi taga, SAMA päring: trust proxy SEES -> ip ` +
            `${trustingResponse?.body.ip}, protokoll ${trustingResponse?.body.protocolName}`);
console.log(`                              trust proxy VÄLJAS -> ip ` +
            `${untrustedResponse?.body.ip}, protokoll ${untrustedResponse?.body.protocolName}`);
on('★★★ trust proxy sees: rakendus näeb PÄRIS kliendi IP-d',
   trustingResponse?.body.ip, '203.0.113.7');
on('★★★ trust proxy väljas: kõik kasutajad on ÜHEST aadressist',
   untrustedResponse?.body.ip !== '203.0.113.7', true);
on('★★★ ja protokoll on samuti vale — rakendus arvab, et ta on http peal',
   [trustingResponse?.body.protocolName, untrustedResponse?.body.protocolName], ['https', 'http']);
on('★★ päis jõudis mõlemale kohale', untrustedResponse?.body.forwardedFor, '203.0.113.7');
on('★★ nginx lisas turvapäise', trustingResponse?.headers.get('x-content-type-options'), 'nosniff');
on('★★★ ja lõks on kirjas', V.PROXY_TRAP.includes('sageduspiirang'), true);

on('★ mudel annab sama vastuse mis päris jooks',
   V.visibleIp({ trustProxy: true, proxyIp: '172.17.0.2', forwardedFor: '203.0.113.7' }),
   '203.0.113.7');
on('★★ ja ilma usalduseta proxy oma',
   V.visibleIp({ trustProxy: false, proxyIp: '172.17.0.2', forwardedFor: '203.0.113.7' }),
   '172.17.0.2');
on('★★★ klient saatis ise päise: usaldatakse proxy lisatud VIIMAST kirjet',
   V.visibleIp({ trustProxy: true, proxyIp: '172.17.0.2',
                 forwardedFor: '203.0.113.66, 198.51.100.4' }),
   '198.51.100.4');

// ── 3. ★★ SERTIFIKAAT ───────────────────────────────────────────────────
on('★ Let’s Encrypti sertifikaat kehtib 90 päeva', V.CERTIFICATE.validity, 90);
on('★★ uuendamine algab 30 päeva enne', V.certificateState(25).state, 'renew');
on('★ 60 päeva juures on korras', V.certificateState(60).state, 'ok');
on('★★★ aegunud sertifikaat EI ANNA hoiatust, vaid suletud saidi',
   V.certificateState(0).action.includes('ei avane'), true);
on('★★ ja proovijooks on ainus tõend, et uuendamine töötab',
   V.CERTIFICATE.trial.includes('dry-run'), true);

// ── 4. ★★★ VÄLJALASKEKONTROLL ON VÄRAV ──────────────────────────────────
const all = Object.fromEntries(V.CHECKLIST.map((r) => [r.id, true]));
const ready = V.check(all);
const partial = V.check({ ...all, backup: false, monitoring: false });
console.log(`   väljalaskekontroll: kõik täidetud -> ${ready.release ? 'LUBATUD' : 'EI'}; ` +
            `kaks puudu -> ${partial.release ? 'LUBATUD' : 'EI'} (${partial.missing.join(', ')})`);
on('★ kõik täidetud lubab välja lasta', ready.release, true);
on('★★★ kaks täitmata punkti PEATAVAD väljalaske', partial.release, false);
on('   ja puuduvad on nimetatud', partial.missing, ['backup', 'monitoring']);
on('★★ nimekirjas on seitse punkti ja igal oma allikas kursusel',
   V.CHECKLIST.length, 7);
on('★★★ varukoopia punkt küsib TAASTAMIST, mitte tegemist',
   V.CHECKLIST.find((r) => r.id === 'backup').ask.includes('TAASTATUD'), true);
on('★★★ ja viimane küsimus on see, mida unustatakse',
   V.LAST_QUESTION.includes('täna öösel kukub'), true);

// ── ★★★ KOLM SERVERIT: KES MILLE EEST VASTUTAB ───────────────────
// Loeng 1 ütles, et sõna „server“ tähendab kolme eri asja. Siin on kaks neist
// PÄRISELT olemas — ja vahe on MÕÕDETAV: turvapäise, mida ülal kontrolliti,
// pani nginx. Rakendus ei seadnud teda kordagi.
console.log(`   kolm serverit: ${Object.keys(V.THREE_SERVERS).join(' | ')}`);
on('★★★ turvapäise pani VEEBISERVER, mitte rakendus',
   V.whoOwns('security headers'), 'webServer');
on('★★ ümbersuunamine on samuti veebiserveri töö',
   V.whoOwns('HTTP -> HTTPS redirect'), 'webServer');
on('★★★ ärireeglid kuuluvad RAKENDUSSERVERISSE',
   V.whoOwns('routes and business rules'), 'appServer');
on('★★★ aga andmete terviklikkust hoiab ANDMEBAASISERVER',
   V.whoOwns('foreign keys and uniqueness'), 'dbServer');
// ★★ Sama ülesanne kahes kohas tähendab, et üks neist on vale koht.
const allTasks = Object.values(V.THREE_SERVERS).flat();
on('★★ ühtki ülesannet ei ole kahes kohas',
   allTasks.length, new Set(allTasks).size);
on('★ tundmatu ülesanne VISKAB, mitte ei vaiki',
   (() => { try { V.whoOwns('something else'); return 'passed'; }
            catch (err) { return err.constructor.name; } })(), 'RangeError');

clearTimeout(watchdog);
console.log(`${ok} kontrolli OK` + (broken.length ? `, ${broken.length} KATKI` : ''));
broken.forEach((x) => console.log('   !! ' + x));
process.exit(broken.length ? 1 : 0);
