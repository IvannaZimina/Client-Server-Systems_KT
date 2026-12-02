// C13 Ex2 — ETTE ANTUD kohandatud nõuete piirid. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 13 nimetas need piirid: nõuete maht,
//   reserveeritud nimed ja hetk, mil nõue jõustub. Viimane rida on ka ette
//   mõõdetud: check-auth.js trükib vana ja värske märgi rolli, ja sinu aruanne
//   tsiteerib teda. Sinu töö on `setRole`, mis EI KUSTUTA teisi nõudeid, ja
//   tema mõõtmine.
//
// ★ check-auth.js võtab sinu cloud/auth.js-ist `CLAIM_LIMITS`; ekspordi ta
//   sealt edasi: `export { CLAIM_LIMITS } from './claim-limits.js'`.

export const CLAIM_LIMITS = {
  size: '1000 baiti kokku',
  reserved: ['iss', 'aud', 'sub', 'exp', 'iat', 'auth_time', 'firebase'],
  takesEffect: 'alles JÄRGMISES märgis — vana kehtib kuni tund aega',
};
