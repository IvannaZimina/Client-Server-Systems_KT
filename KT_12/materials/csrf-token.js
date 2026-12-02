// C12 Ex3 — ETTE ANTUD CSRF-märk. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Parandatud server (vulnerable-server.js) kasutab
//   sama algoritmi: juhuslik osa ja HMAC üle „sessioon.juhuslik“. Sinu töö on
//   järgmine kiht: SALADUSE VAHETUS. Saladus, mida kunagi ei vahetata, kehtib
//   igavesti ka siis, kui ta on lekkinud.
//
// ★ check-csrf.js loeb KÕIKE sinu security/csrf.js-ist: ekspordi sealt
//   `makeCsrfToken` ja `checkCsrfToken` edasi.

import crypto from 'node:crypto';

// Märk on seotud sessiooniga: ründaja oma sessiooni märk ohvri omaga ei klapi.
export function makeCsrfToken(sessionId, secret) {
  const random = crypto.randomBytes(16).toString('base64url');
  const signature = crypto.createHmac('sha256', secret)
    .update(`${sessionId}.${random}`).digest('base64url');
  return `${random}.${signature}`;
}

export function checkCsrfToken(token, sessionId, secret) {
  const parts = String(token).split('.');
  if (parts.length !== 2) return false;
  const [random, signature] = parts;
  const expected = crypto.createHmac('sha256', secret)
    .update(`${sessionId}.${random}`).digest('base64url');
  const a = Buffer.from(expected), b = Buffer.from(signature);
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
