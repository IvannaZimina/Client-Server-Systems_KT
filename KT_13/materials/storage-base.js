// C13 Ex4 — ETTE ANTUD hoidla reeglite alus. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loengu 13 näide (storage.rules) näitas need
//   läbi: suurus ja tüüp reeglis, omaniku kaust, kõik muu keelatud. Sinu
//   töö on see, mida loengu reeglites ei olnud — SÜNDMUSE PILT: korraldaja
//   ei ole tee osa, vaid organizerId sündmusel Firestore'is (Ex3), ja hoidla
//   reegel loeb ta TEISEST teenusest.
//
// ★ check-storage.js võtab sinu cloud/storage.js-ist `STORAGE_RULES`; pane
//   ta kokku nii: `export const STORAGE_RULES = storageRules(EVENT_IMAGE_RULES)`.

export function storageRules(eventImageRules) {
  return `rules_version = '2';
service firebase.storage {
  match /b/{bucket}/o {

    // Pilt: alla 2 MB ja ainult need kolm tüüpi. contentType on kliendi väide.
    function isImage() {
      return request.resource.size < 2 * 1024 * 1024
             && request.resource.contentType.matches('image/(png|jpeg|webp)');
    }
${eventImageRules}
    // Kasutaja oma failid: ainult tema.
    match /users/{uid}/{file} {
      allow read, write: if request.auth != null && request.auth.uid == uid;
    }

    // KÕIK MUU ON KEELATUD.
    match /{allPaths=**} {
      allow read, write: if false;
    }
  }
}`;
}
