// C12 — ETTE ANTUD mõõteriist. Kaks serverit kõrvuti: HAAVATAV ja PARANDATUD.
//
// ★★ MIKS KAKS. Turvaparandust ei saa „näidata“ — teda saab ainult MÕÕTA
//    vahena. Üks server teeb vea, teine mitte, ja sina jooksutad sama
//    rünnaku mõlema vastu. Number, mis nende vahel erineb, ONGI vastus.
//
// ★ HAAVATAV SERVER ON TAHTLIK. Ta ei ole „halb näide“ — ta on mõõteriist.
//   Ära kopeeri temast ridu; kopeeri parandatud poolelt.
//
//   node vulnerable-server.js    -> haavatav 3121, parandatud 3122
import express from 'express';
import crypto from 'node:crypto';
import { escapeHtml } from './escape.js';
import { makeCsrfToken, checkCsrfToken } from './csrf-token.js';

export const VULNERABLE_PORT = Number(process.env.VULNERABLE_PORT ?? 3121);
export const FIXED_PORT = Number(process.env.FIXED_PORT ?? 3122);

// ── Jagatud „andmebaas“: kommentaarid ja sessioonid ─────────────────────
export function makeData() {
  return {
    comments: [],
    sessions: new Map([['s-mari', { userId: 'k1' }]]),
    orders: [],
  };
}

const readCookie = (row, name) => {
  for (const part of String(row ?? '').split(';')) {
    const [k, ...v] = part.trim().split('=');
    if (k === name) return v.join('=');
  }
  return null;
};

// ══════════════════ HAAVATAV ════════════════════════════════════════════
export function vulnerableApp(data) {
  const app = express();
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  // ★ 1. PEEGELDATUD XSS: sisend läheb otse vastusesse.
  app.get('/search', (request, response) => {
    const q = String(request.query.q ?? '');
    response.type('html').send(`<h1>Otsing: ${q}</h1><ul></ul>`);
  });

  // ★ 2. SALVESTATUD XSS: kommentaar salvestatakse ja väljastatakse toorelt.
  app.post('/comments', (request, response) => {
    data.comments.push(String(request.body?.text ?? ''));
    response.status(201).json({ ok: true });
  });
  app.get('/comments', (request, response) => {
    response.type('html').send(
      '<ul>' + data.comments.map((k) => `<li>${k}</li>`).join('') + '</ul>');
  });

  // ★ 3. CSRF: ainus tõend on küpsis.
  app.post('/api/orders', (request, response) => {
    const id = readCookie(request.headers.cookie, 'session');
    const s = data.sessions.get(id);
    if (!s) return response.status(401).json({ err: 'sisse logimata' });
    data.orders.push({ userId: s.userId, seatId: request.body?.seatId });
    return response.status(201).json({ ok: true, orders: data.orders.length });
  });

  // ★ 4. Turvapäised puuduvad ja X-Powered-By on alles.
  app.get('/health', (_p, response) => response.json({ ok: true }));

  // ★ 5. Sageduspiirangut ei ole.
  app.post('/api/session', (request, response) => {
    const ok = request.body?.password === 'right-password';
    response.status(ok ? 200 : 401).json({ ok });
  });

  return app;
}

// ══════════════════ PARANDATUD ══════════════════════════════════════════
export function fixedApp(data, { secret = crypto.randomBytes(32) } = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.urlencoded({ extended: false }));
  app.use(express.json());

  const escape = escapeHtml;

  app.use((_p, response, next) => {
    response.set({
      'Content-Security-Policy':
        "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'",
      'X-Content-Type-Options': 'nosniff',
      'X-Frame-Options': 'DENY',
      'Referrer-Policy': 'strict-origin-when-cross-origin',
      'Strict-Transport-Security': 'max-age=31536000; includeSubDomains',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
    });
    next();
  });

  app.get('/search', (request, response) => {
    response.type('html').send(`<h1>Otsing: ${escape(request.query.q ?? '')}</h1><ul></ul>`);
  });

  app.post('/comments', (request, response) => {
    data.comments.push(String(request.body?.text ?? ''));
    response.status(201).json({ ok: true });
  });
  app.get('/comments', (_p, response) => {
    response.type('html').send(
      '<ul>' + data.comments.map((k) => `<li>${escape(k)}</li>`).join('') + '</ul>');
  });

  const csrfToken = (id) => makeCsrfToken(id, secret);
  app.get('/api/csrf', (request, response) => {
    const id = readCookie(request.headers.cookie, 'session');
    if (!data.sessions.has(id)) return response.status(401).json({ err: 'sisse logimata' });
    return response.json({ token: csrfToken(id) });
  });

  app.post('/api/orders', (request, response) => {
    const id = readCookie(request.headers.cookie, 'session');
    const s = data.sessions.get(id);
    if (!s) return response.status(401).json({ err: 'sisse logimata' });
    if (!checkCsrfToken(request.headers['x-csrf-token'] ?? '', id, secret)) {
      return response.status(403).json({ err: 'CSRF-märk puudub või ei klapi' });
    }
    data.orders.push({ userId: s.userId, seatId: request.body?.seatId });
    return response.status(201).json({ ok: true, orders: data.orders.length });
  });

  app.get('/health', (_p, response) => response.json({ ok: true }));

  const attempts_ = new Map();
  app.post('/api/session', (request, response) => {
    const key = `${request.ip}|${request.body?.email ?? ''}`;
    const now = Date.now();
    const rows = (attempts_.get(key) ?? []).filter((t) => t > now - 900_000);
    if (rows.length >= 5) {
      response.set('Retry-After', '900');
      return response.status(429).json({ err: 'liiga palju katseid' });
    }
    rows.push(now);
    attempts_.set(key, rows);
    const ok = request.body?.password === 'right-password';
    return response.status(ok ? 200 : 401).json({ ok });
  });

  return app;
}

// ── Käivitamine ─────────────────────────────────────────────────────────
export async function start(data = makeData()) {
  const listen = (app, port) => new Promise((r) => {
    const s = app.listen(port, () => r(s));
  });
  const h = await listen(vulnerableApp(data), VULNERABLE_PORT);
  const p = await listen(fixedApp(data), FIXED_PORT);
  return {
    data,
    vulnerable: `http://127.0.0.1:${VULNERABLE_PORT}`,
    fixed: `http://127.0.0.1:${FIXED_PORT}`,
    close: () => Promise.all([new Promise((r) => h.close(r)),
                             new Promise((r) => p.close(r))]),
  };
}

const invokedPath = process.argv[1]?.replaceAll('\\', '/');
if (invokedPath && decodeURIComponent(import.meta.url).endsWith(invokedPath)) {
  const s = await start();
  console.log('haavatav   ', s.vulnerable);
  console.log('parandatud ', s.fixed);
}
