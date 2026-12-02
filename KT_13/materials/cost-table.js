// C13 Ex6 — ETTE ANTUD hinnatabel. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 13 pani arve kokku: mille eest Firebase
//   võtab raha ja et ka tühi päring maksab. Nende ümberkirjutamine ei ole
//   hindamise väärt — sinu töö on nende pealt ARVUTADA: kuu lugemised, hind
//   eurodes ja kahe andmemudeli vahe.
//
// ★ check-choice.js võtab sinu cloud/choice.js-ist `COST`; ekspordi ta sealt
//   edasi: `export { COST } from './cost-table.js'`.

export const COST = {
  firestore_read: 'ISE dokument, mitte päring — 50 dokumenti = 50 lugemist',
  firestore_write: 'iga dokument eraldi; pakktoiming EI ole odavam',
  firestore_delete: 'ka kustutamine maksab',
  listener: 'esimene teade = kõik dokumendid; iga muutus = üks lugemine',
  storage: 'salvestatud maht + ALLALAADIMINE (see üllatab)',
  functions: 'kutsed + protsessori aeg + võrk välja',
  hosting: 'maht + allalaadimine, CDN on hinna sees',
};

// Tühi päring maksab ühe lugemise: päring, mis ei leia midagi, ei ole tasuta.
export const MIN_READS_PER_QUERY = 1;
