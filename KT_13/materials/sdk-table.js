// C13 Ex1 — ETTE ANTUD SDK-tabel. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 13 näitas kaks SDK-d kõrvuti: kus kumbki
//   jookseb, mis teda piirab, mis on tema võti ja mis juhtub, kui võti lekib.
//   Ka sama kirjutus võõrasse dokumenti mõlema SDK-ga on ette mõõdetud:
//   check-db.js trükib selle rea, ja sinu aruanne tsiteerib teda. Sinu töö on
//   turvavõrk, mis Admin SDK-l puudub (`makeAdminGuard`), ja tema mõõtmine.
//
// ★ check-db.js võtab sinu cloud/db.js-ist `SDK` ja `ADMIN_RULE`; ekspordi nad
//   sealt edasi: `export { SDK, ADMIN_RULE } from './sdk-table.js'`.

export const SDK = {
  client: {
    bundle: 'firebase/...',
    where: 'BRAUSERIS, kasutaja nimel',
    limits: 'TURVAREEGLID (Ex3)',
    key: 'apiKey on AVALIK — ta ei ole saladus, ta on projekti aadress',
    ifLeaked: 'mitte midagi: reeglid kehtivad ikka',
  },
  admin: {
    bundle: 'firebase-admin/...',
    where: 'SERVERIS, teenusekonto nimel',
    limits: 'MITTE MISKI — ta läheb reeglitest MÖÖDA',
    key: 'teenusekonto JSON on SALADUS (C12 Ex4)',
    ifLeaked: 'kogu andmebaas, kõik kasutajad, kõik failid',
  },
};

// Loengu reegel, mis tabelist järeldub: reeglid ei kontrolli Admin SDK-d.
export const ADMIN_RULE =
  'iga Admin SDK kutse juures kontrolli ISE, kes küsis ja mida ta tohib';
