// C13 Ex3 — ETTE ANTUD reeglite alus. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loengu 13 näide (firestore.rules) näitas need
//   läbi: abifunktsioonid, oma profiil ja ainult omaniku dokumendid. Sinu
//   töö on see, mida loengu reeglites ei olnud — KORRALDAJA: ta ei ole roll
//   märgis, vaid seos sündmusega, ja reegel loeb selle teisest dokumendist.
//
// ★ check-rules.js võtab sinu cloud/rules.js-ist `TICKETS`; pane ta kokku
//   nii: `export const TICKETS = ticketsRules(EVENT_RULES)`.

export function ticketsRules(eventRules) {
  return `rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {

    function signedIn() {
      return request.auth != null;
    }
    function owner(uid) {
      return signedIn() && request.auth.uid == uid;
    }
    // Kohandatud nõue ainult GLOBAALSELE rollile: süsteemihaldur.
    function isAdmin() {
      return signedIn() && 'role' in request.auth.token && request.auth.token.role == 'admin';
    }

    // Kasutaja profiil: ainult tema ise.
    match /users/{uid} {
      allow read, write: if owner(uid);
    }

    // Ostud: ainult oma. Loomisel peab omanik olema SINA.
    match /orders/{id} {
      allow read: if owner(resource.data.userId);
      allow create: if owner(request.resource.data.userId);
      // Ostu EI MUUDETA ega kustutata — ta on raamatupidamise kirje.
      allow update, delete: if false;
    }
${eventRules}
  }
}`;
}
