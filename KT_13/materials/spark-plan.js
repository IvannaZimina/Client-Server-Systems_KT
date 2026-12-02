// C13 Ex1 — ETTE ANTUD Spark-plaani piirid. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 13 näitas tasuta plaani piirid: päevased
//   kvoodid ja kaks teenust, mis vajavad Blaze-plaani ehk kaarti. Need on
//   hinnakirja faktid. Sinu töö on arvutus nende peal: mitu lugemist teeb üks
//   kuulaja päevas (`readsPerDay`) ja kas see mahub kvooti (`fitsSpark`).
//
// ★ check-db.js võtab sinu cloud/db.js-ist `SPARK`; ekspordi ta sealt edasi:
//   `export { SPARK } from './spark-plan.js'`.

export const SPARK = {
  firestore: '50 000 lugemist ja 20 000 kirjutust päevas, 1 GiB',
  auth: 'piiramatu e-post/parool; SMS on tasuline',
  storage: 'EI OLE — vajab Blaze-plaani (alates 03.02.2026 ka vanad ämbrid); '
    + 'Blaze annab tasuta 5 GB ja 100 GB allalaadimist kuus USA piirkonnas',
  hosting: '10 GB, 360 MB päevas',
  functions: 'EI OLE — vajab Blaze-plaani (kaart, aga tasuta kvoodiga)',
};
