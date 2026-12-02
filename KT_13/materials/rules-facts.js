// C13 Ex3 — ETTE ANTUD kaks reeglikeele fakti. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 13 näitas mõlemad: reegel ei filtreeri
//   päringut, ja `resource` ning `request.resource` on kaks eri dokumenti.
//   Nende ümberkirjutamine ei ole hindamise väärt — sinu töö on esimene
//   MÕÕTA: sama päring filtriga ja ilma ning mõlema vastus.
//
// ★ check-rules.js võtab sinu cloud/rules.js-ist `RULE_DOES_NOT_FILTER` ja
//   `TWO_RESOURCE`; ekspordi nad sealt edasi:
//   `export { RULE_DOES_NOT_FILTER, TWO_RESOURCE } from './rules-facts.js'`.

// Päring PEAB ise piirama nii, et ta ei küsigi keelatut:
//   VALE:  collection('orders').get()                 -> permission-denied
//   ÕIGE:  collection('orders').where('userId', '==', uid).get()
export const RULE_DOES_NOT_FILTER =
  'päring peab ise piirama; reegel ainult ütleb jah või ei kogu päringule';

// create juures `resource` on NULL (dokumenti ei ole veel);
// delete juures `request.resource` on NULL (midagi ei kirjutata).
export const TWO_RESOURCE = {
  'resource.data': 'mis on JUBA andmebaasis — create juures NULL',
  'request.resource.data': 'mis KIRJUTATAKSE — delete juures NULL',
  commonMistake: 'create-reeglis resource.data — ta on null ja reegel ei kehti kunagi',
};
