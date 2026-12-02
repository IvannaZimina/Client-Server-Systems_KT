
// C13 Ex5 — Funktsioonid ja emulaatorid

import { FieldValue } from 'firebase-admin/firestore';

import {
  EMULATORS,
  KNOWN_DIFFERS,
  servicesFor,
} from '../materials/functions-base.js';

import { SPA_REWRITE } from '../materials/spa-rewrite.js';

// Ette antud konstantide edasieksportimine
export {
  COUNTER,
  CONNECTION_PLACE,
  BLAZE,
  EMULATORS,
} from '../materials/functions-base.js';


// ============================================================
// 1. PÄÄSTIKUTE LIIGID
// ============================================================

// HTTP-päästiku ja andmebaasi päästiku kasutamine
export const TRIGGERS = {
  http: {
    starts: 'HTTP-päring kliendilt.',

    fits:
      'Tegevused, mida turvareeglid EI SAA teha: ' +
      'maksete töötlemine, välised API-d ja serveripoolne äriloogika.',

    badFor:
      'Andmete lugemine, mida klient saab ise teha — ' +
      'lisatasu ilma kasuta.',
  },

  database: {
    starts: 'Andmebaasi dokumendi loomine, muutmine või kustutamine.',

    fits:
      'Loendurite uuendamine, teavitused ja muud järeltegevused.',

    badFor:
      'Vigase kirjutuse ennetamine, sest päästik käivitub pärast kirjutust.',
  },
};

// Päästik ei asenda turvareegleid
export const TRIGGER_LIMIT =
  'Andmebaasi päästik käivitub PÄRAST kirjutust. ' +
  'Halva kirjutuse ennetamine on turvareeglite ülesanne.';


// ============================================================
// 2. IDEMPOTENTSUS
// ============================================================

// Töödeldud sündmuste märkide kollektsioon
export const MARKERS = 'processedEvents';

/**
 * Täidab sündmusega seotud töö ainult ühe korra.
 *
 * @param {import('firebase-admin/firestore').Firestore} db
 * @param {string} eventId
 * @param {(transaction: import('firebase-admin/firestore').Transaction) => void | Promise<void>} work
 * @returns {Promise<boolean>}
 */
export async function applyOnce(db, eventId, work) {
  const markerRef = db.collection(MARKERS).doc(eventId);

  // Märk ja töö peavad kuuluma samasse tehingusse
  return db.runTransaction(async (transaction) => {
    const marker = await transaction.get(markerRef);

    // Sündmus on juba töödeldud
    if (marker.exists) {
      return false;
    }

    // Oodatakse ka asünkroonse töö lõpetamist
    await work(transaction);

    // Märk salvestatakse ainult eduka töö korral
    transaction.set(markerRef, {
      eventId,
      processedAt: FieldValue.serverTimestamp(),
    });

    return true;
  });
}


// ============================================================
// 3. KÜLMKÄIVITUS
// ============================================================

// Külmkäivituse põhjused ja vähendamine
export const COLD_START = {
  increases: [
    'Suur sõltuvuste puu.',
    'Rasked impordid ja algseadistused mooduli tipus.',
    'Väliste teenustega ühenduste loomine käivitamisel.',
  ],

  reduces: [
    'Vajalike sõltuvuste kasutamine.',
    'Raske töö edasilükkamine esimese kutseni.',
    'Olemasoleva ühenduse korduvkasutamine samas isendis.',
  ],
};


// ============================================================
// 4. EMULAATORID
// ============================================================

// Emulaatori ja tootmiskeskkonna erinevused
export const EMULATOR_DIFFERS = [
  ...KNOWN_DIFFERS,

  'Külmkäivitus: tootmises võib pärast jõudeolekut tekkida ' +
    'uus isend, mis peab ühenduse uuesti looma.',
];

// Emulaatori andmete eksport ja import
export const DATA = {
  exportCmd:
    'firebase emulators:export ./emulator-data',

  importCmd:
    'firebase emulators:start --import=./emulator-data',

  saveOnExit:
    'firebase emulators:start --import=./emulator-data ' +
    '--export-on-exit=./emulator-data',
};


// ============================================================
// 5. LÕPUTU TSÜKLI KONTROLL
// ============================================================

/**
 * Kontrollib, kas teekonna osa on kohatäitja.
 *
 * @param {string} part
 * @returns {boolean}
 */
function isPlaceholder(part) {
  return /^\{[^{}]+\}$/.test(part);
}

/**
 * Tagastab dokumenditee kollektsioonitee.
 *
 * @param {string} path
 * @returns {string[]}
 */
function collectionParts(path) {
  const parts = path.split('/').filter(Boolean);

  // Dokumenditee viimane osa on dokumendi identifikaator
  if (parts.length % 2 === 0) {
    return parts.slice(0, -1);
  }

  return parts;
}

/**
 * Kontrollib, kas päästik kirjutab kuulatavasse kollektsiooni.
 *
 * @param {{ triggerPath: string, writePath: string }} options
 * @returns {{ cycle: boolean, reason: string | null }}
 */
export function isCycle({ triggerPath, writePath }) {
  const trigger = collectionParts(triggerPath);
  const target = collectionParts(writePath);

  // Erineva sügavusega kollektsioonid ei ole samad
  if (trigger.length !== target.length) {
    return {
      cycle: false,
      reason: null,
    };
  }

  // Kohatäitja võib vastata konkreetsele dokumendi ID-le
  const sameCollection =
    trigger.length > 0 &&
    trigger.every((part, index) => {
      const other = target[index];

      return (
        part === other ||
        isPlaceholder(part) ||
        isPlaceholder(other)
      );
    });

  if (sameCollection) {
    return {
      cycle: true,

      reason:
        `LÕPUTU TSÜKKEL: päästik kuulab ja kirjutab ` +
        `samasse kollektsiooni ${trigger.join('/')}.`,
    };
  }

  return {
    cycle: false,
    reason: null,
  };
}


// ============================================================
// 6. IDEMPOTENTNE PÄÄSTIK
// ============================================================

/**
 * Loob eraldi ühendusega päästiku isendi.
 *
 * @param {{
 *   connect: () => import('firebase-admin/firestore').Firestore,
 *   listens?: string,
 *   writes?: string
 * }} options
 */
export function makeTrigger({
  connect,
  listens = 'orders',
  writes = 'events',
}) {
  // Tsüklit kontrollitakse enne päästiku loomist
  const cycleCheck = isCycle({
    triggerPath: listens,
    writePath: writes,
  });

  if (cycleCheck.cycle) {
    throw new Error(cycleCheck.reason);
  }

  // Igal päästiku isendil on oma ühendus
  /** @type {import('firebase-admin/firestore').Firestore | null} */
  let db = null;

  /**
   * Töötleb saabunud sündmust.
   *
   * @param {{
   *   eventId: string,
   *   data: {
   *     eventId: string,
   *     seats: number
   *   }
   * }} event
   */
  return async function handleEvent(event) {
    // Ühendus luuakse laisalt esimesel kutsel
    if (db === null) {
      db = connect();
    }

    const eventRef = db
      .collection(writes)
      .doc(event.data.eventId);

    // Märk ja loenduri muutmine toimuvad ühes tehingus
    const done = await applyOnce(
      db,
      event.eventId,
      (transaction) => {
        transaction.set(
          eventRef,
          {
            changedSeats: FieldValue.increment(
              event.data.seats
            ),
          },
          {
            merge: true,
          }
        );
      }
    );

    // Sama sündmust teist korda ei töödelda
    if (!done) {
      return {
        done: false,
        reason: 'juba nähtud',
      };
    }

    return {
      done: true,
      reason: null,
    };
  };
}


// ============================================================
// 7. FIREBASE'I KONFIGURATSIOON
// ============================================================

/**
 * Moodustab Firebase'i konfiguratsiooni.
 *
 * @param {{
 *   publicDir?: string,
 *   functionsDir?: string
 * }} options
 */
export function makeFirebaseJson({
  publicDir = 'public',
  functionsDir = 'functions',
} = {}) {
  // Teenuste seadistused tulevad ette antud alusest
  const services = servicesFor({
    publicDir,
    functionsDir,
  });

  // Emulaatorite pordid tulevad ühest nimekirjast
  const emulators = Object.fromEntries(
    Object.entries(EMULATORS).map(
      ([name, port]) => [
        name,
        { port },
      ]
    )
  );

  return {
    ...services,

    hosting: {
      ...services.hosting,

      // Üheleherakenduse marsruutide tugi
      rewrites: [
        SPA_REWRITE,
      ],
    },

    emulators,
  };
}
