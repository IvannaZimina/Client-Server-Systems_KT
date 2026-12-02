// C13 Ex4 — Hoidla ja majutus

import {
  ref,
  uploadBytes,
  getDownloadURL,
} from 'firebase/storage';

import { storageRules } from '../materials/storage-base.js';

export { cacheHeader } from '../materials/cache-header.js';
export { SPA_REWRITE } from '../materials/spa-rewrite.js';

// Sündmuse pildi turvareeglid
const EVENT_IMAGE_RULES = `
    // Korraldaja kontroll Firestore'i dokumendi kaudu
    function isOrganizer(eventId) {
      return request.auth != null
        && firestore.get(
          /databases/(default)/documents/events/$(eventId)
        ).data.organizerId == request.auth.uid;
    }

    match /events/{eventId}/{file} {

      // Sündmuse pildid on avalikud
      allow read: if true;

      // Üleslaadimisel kontrollitakse korraldajat,
      // faili suurust ja sisutüüpi
      allow create, update: if isOrganizer(eventId)
        && isImage();

      // Kustutamisel request.resource puudub
      allow delete: if isOrganizer(eventId);
    }
`;

// Täielik hoidla reeglikomplekt
export const STORAGE_RULES = storageRules(EVENT_IMAGE_RULES);

// Faili kontroll toimub kahes sammus
export const TWO_STEPS = [
  'ENNE üleslaadimist kontrollib reegel kasutaja õigusi, faili suurust ja sisutüüpi.',
  'PÄRAST üleslaadimist kontrollib päästik faili tegelikku sisu ja eemaldab sobimatu faili.',
];

// Sisutüüp ei tõenda faili tegelikku sisu
export const CONTENT_TYPE_WARNING =
  'contentType tuleb kliendilt ja seda saab võltsida. ' +
  'Faili tegelikku sisu tuleb kontrollida eraldi.';

// Allalaadimislinkide omadused
export const LINK_KIND = {
  download: 'getDownloadURL sisaldab ligipääsumärki.',
  signed: 'Allkirjastatud URL luuakse serveris.',
  expires: 'getDownloadURL EI AEGU ise, allkirjastatud URL aegub määratud ajal.',
  goodFor: 'Avalikud sündmuste pildid.',
  badFor: 'Arvete, piletite ja muude privaatsete dokumentide jaoks tuleb kasutada serveris loodud ajutist allkirjastatud URL-i.',
};

// Sobiva allalaadimislingi valimine
export function pickLinkKind({
  isPublic,
  mustExpire,
}) {
  // Privaatne või aeguv link luuakse serveris
  if (!isPublic || mustExpire) {
    return 'signed URL (server)';
  }

  return 'getDownloadURL';
}

// Failide hoidlateed
export const PATHS = {
  eventImage(eventId, fileName) {
    return `events/${eventId}/${fileName}`;
  },

  userFile(uid, fileName) {
    return `users/${uid}/${fileName}`;
  },
};

// Lubatud faililaiendid
const EXTENSIONS = new Set([
  'png',
  'jpg',
  'jpeg',
  'webp',
]);

// Faililaiendi leidmine
/**
 * @param {string} fileName
 * @returns {string}
 */
export function fromExtension(fileName) {
  const match = /\.([a-z0-9]+)$/i.exec(fileName);

  const extension = match?.[1].toLowerCase();

  // Tundmatu laiend asendatakse bin-laiendiga
  return extension && EXTENSIONS.has(extension)
    ? extension
    : 'bin';
}

// Turvalise failinime moodustamine
/**
 * @param {string} originalName
 * @param {string} random
 * @returns {string}
 */
function safeFileName(originalName, random) {
  // Failinimi ei tohi sisaldada teekonna eraldajaid
  if (!/^[a-zA-Z0-9_-]+$/.test(random)) {
    throw new RangeError('Vigane faili identifikaator');
  }

  return `${random}.${fromExtension(originalName)}`;
}

// Kasutaja faili turvaline tee ja metaandmed
export function safePath(uid, originalName, random) {
  const fileName = safeFileName(originalName, random);

  return {
    path: PATHS.userFile(uid, fileName),

    // Algne failinimi säilitatakse ainult metaandmetes
    metadata: {
      customMetadata: {
        originalName,
      },
    },
  };
}

// Sündmuse pildi üleslaadimine
/**
 * @param {import('firebase/storage').FirebaseStorage} storage
 * @param {{
 *   eventId: string,
 *   content: Uint8Array | Blob | ArrayBuffer,
 *   name: string,
 *   type?: string,
 *   random: string
 * }} options
 */
export async function uploadEventImage(
  storage,
  {
    eventId,
    content,
    name,
    type,
    random,
  }
) {
  // Failinimi moodustatakse rakenduses
  const fileName = safeFileName(name, random);

  const path = PATHS.eventImage(eventId, fileName);

  const fileRef = ref(storage, path);

  // Tee, sisutüüp ja metaandmed käivad koos
  const metadata = {
    contentType: type,
    customMetadata: {
      originalName: name,
    },
  };

  // Faili üleslaadimine Firebase Storage'isse
  const uploaded = await uploadBytes(
    fileRef,
    content,
    metadata
  );

  // Allalaadimislingi saamine
  const link = await getDownloadURL(uploaded.ref);

  return {
    path: uploaded.ref.fullPath,
    type: uploaded.metadata.contentType,
    link,
  };
}

// Firebase Hostingu võimalused ja piirangud
export const HOSTING = {
  gets: [
    'HTTPS ja automaatne TLS-sertifikaat',
    'CDN ja staatiliste failide levitamine',
    'Kohandatud domeen',
    'Vahemälupäised ja ümbersuunamised',
    'SPA marsruutide tugi',
    'Eelvaatekanalid ja versioonide haldamine',
  ],

  cannotDo: [
    'Püsiv Node.js server',
    'WebSocket server',
    'Serveripoolne äriloogika ilma lisateenuseta',
    'Andmebaasi asendamine',
  ],
};

// Majutuse juurutamise käsud
export const DEPLOY = {
  live: 'firebase deploy --only hosting',

  preview: 'firebase hosting:channel:deploy preview',

  back: 'firebase hosting:clone SITE_ID:@VERSION_ID SITE_ID:live',
};