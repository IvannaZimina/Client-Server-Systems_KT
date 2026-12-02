// C13 Ex5 — ETTE ANTUD loengu faktid ja firebase.json-i teenuste osa.
// Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 13 näitas need läbi: atomaarne loendur,
//   ühenduse koht mooduli muutujas, Blaze-plaani risk, emulaatorite pordid,
//   emulaatori kaks tuntud erinevust ja firebase.json-i read, mis annavad
//   emulaatoritele reeglid ja lähtekausta. Nende ümberkirjutamine ei ole
//   hindamise väärt — sinu töö on päästik, mis neid KASUTAB, firebase.json,
//   mis tuleb nende pealt, ja oma mõõtmine.
//
// ★ check-functions.js võtab sinu cloud/functions.js-ist `COUNTER`,
//   `CONNECTION_PLACE`, `BLAZE` ja `EMULATORS`; ekspordi nad sealt edasi:
//   `export { COUNTER, CONNECTION_PLACE, BLAZE, EMULATORS } from './functions-base.js'`.

// Loendurit ei liideta lugemisega: increment on atomaarne (C10 Ex5).
export const COUNTER = {
  wrong: 'loe dokument, liida 1, kirjuta tagasi — kaks päästikut kaotavad ühe',
  correct: 'FieldValue.increment(1) — andmebaas liidab ise',
};

export const CONNECTION_PLACE = {
  wrong: 'raske import ja getFirestore() mooduli tipus — jookseb juba laadimisel, ka ilma kutseta',
  correct: 'mooduli muutujas, luuakse laisalt esimesel kutsel — soe eksemplar kasutab sama',
};

// Spark-plaanil funktsioone ei ole; Blaze nõuab kaarti.
export const BLAZE = {
  claim: 'pangakaart',
  free_quota: '2 miljonit kutset kuus',
  risk: 'lõputu tsükkel: päästik kirjutab dokumenti, mis käivitab sama päästiku',
  guard: 'eelarve hoiatus + päästik EI KIRJUTA samasse kollektsiooni',
};

// Kuue emulaatori pordid selle kontrolltöö komplektis (Firestore 8085, mitte
// vaikimisi 8080). firebase.json-i emulaatorite osa ehitad sina nende pealt.
export const EMULATORS = {
  auth: 9099, firestore: 8085, storage: 9199, functions: 5001, hosting: 5000, ui: 4000,
};

// Kaks erinevust, mille loengud 10 ja 13 näitasid. Kolmanda leiad ise.
export const KNOWN_DIFFERS = [
  'komposiitindeksid: emulaator neid EI NÕUA, tootmine nõuab',
  'kvoodid ja hinnad: emulaatoris neid ei ole',
];

// Pordist üksi ei piisa: Firestore ja Storage vajavad oma reeglifaili,
// Functions oma lähtekausta, Hosting oma kausta. Pordid lisad sina.
export function servicesFor({ publicDir = 'public', functionsDir = 'functions' } = {}) {
  return {
    firestore: { rules: 'firestore.rules' },
    storage: { rules: 'storage.rules' },
    functions: [{ source: functionsDir }],
    hosting: { public: publicDir },
  };
}
