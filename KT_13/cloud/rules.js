// C13 Ex3 — Firestore ja turvareeglid

import { onSnapshot } from 'firebase/firestore';
import { ticketsRules } from '../materials/rules-base.js';
import {
  myOrdersQuery,
  makeOrderStore,
} from '../materials/data-layer-base.js';

export {
  TWO_RESOURCE,
  RULE_DOES_NOT_FILTER,
} from '../materials/rules-facts.js';

// Kõik lugemised ja kirjutamised on lubatud
export const ALL_ALLOWED = `
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /{document=**} {
      allow read, write: if true;
    }
  }
}
`;

// Ainult autentitud kasutajad
export const ONLY_SIGNED_IN = `
rules_version = '2';
service cloud.firestore {
  match /databases/{db}/documents {
    match /{document=**} {
      allow read, write: if request.auth != null;
    }
  }
}
`;

// Sündmuste ja kohtade turvareeglid
const EVENT_RULES = `
    match /events/{id} {

      // Sündmused on avalikult loetavad
      allow read: if true;

      // Kasutaja loob sündmuse enda nimele
      allow create: if signedIn()
        && request.resource.data.organizerId == request.auth.uid;

      // Sündmust muudab korraldaja või süsteemihaldur
      allow update: if isAdmin()
        || (
          owner(resource.data.organizerId)
          && request.resource.data.organizerId
            == resource.data.organizerId
        );

      // Sündmust kustutab korraldaja või süsteemihaldur
      allow delete: if isAdmin()
        || owner(resource.data.organizerId);

      // Alamkollektsioon vajab eraldi reegleid
      match /seats/{seatId} {

        // Kohad on avalikult loetavad
        allow read: if true;

        // Korraldaja leitakse sündmuse dokumendist
        allow write: if isAdmin()
          || (
            signedIn()
            && get(
              /databases/$(db)/documents/events/$(id)
            ).data.organizerId == request.auth.uid
          );
      }
    }
`;

// Täielik reeglikomplekt
export const TICKETS = ticketsRules(EVENT_RULES);

// Päringu vastavus turvareeglitele
/**
 * @param {{
 *   collectionName: string,
 *   filters?: Array<{
 *     field: string,
 *     op: string,
 *     value: unknown
 *   }>,
 *   userId?: string
 * }} options
 */
export function queryMatchesRule({
  collectionName,
  filters = [],
  userId,
}) {
  // Avalik sündmuste kollektsioon
  if (collectionName === 'events') {
    return {
      ok: true,
    };
  }

  // Ostude päring peab sisaldama omaniku filtrit
  if (collectionName === 'orders') {
    const hasOwnerFilter =
      Boolean(userId) &&
      filters.some(
        (filter) =>
          filter.field === 'userId' &&
          filter.op === '==' &&
          filter.value === userId
      );

    if (!hasOwnerFilter) {
      return {
        ok: false,
        reason: 'päring peab piirama ostud kasutaja ID järgi',
      };
    }

    return {
      ok: true,
    };
  }

  return {
    ok: false,
    reason: 'kollektsiooni päring ei ole lubatud',
  };
}

// Turvareeglite testijuhud
export function testCases({
  path,
  ownerUid,
  foreignUid,
}) {
  return [
    {
      path,
      operation: 'read',
      uid: ownerUid,
      expected: 'ALLOWED',
    },
    {
      path,
      operation: 'write',
      uid: ownerUid,
      expected: 'ALLOWED',
    },
    {
      path,
      operation: 'read',
      uid: foreignUid,
      expected: 'DENIED',
    },
    {
      path,
      operation: 'write',
      uid: foreignUid,
      expected: 'DENIED',
    },
    {
      path,
      operation: 'read',
      uid: null,
      expected: 'DENIED',
    },
  ];
}

// Reeglite match-plokkide leidmine
/**
 * @param {string} rules
 * @returns {string[]}
 */
function findMatchBlocks(rules) {
  // Kommentaaride eemaldamine
  const source = rules
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\/\/[^\r\n]*/g, '');

  /** @type {string[]} */
  const blocks = [];

  /** @type {Array<{path: string, depth: number}>} */
  const stack = [];

  let depth = 0;

  // Match-tee muutujad ei ole ploki sulud
  const tokens =
    /\bmatch\s+(\/(?:[^\s{}]|\{[^{}]+\})+)\s*\{|[{}]/g;

  let match;

  while ((match = tokens.exec(source)) !== null) {
    if (match[1]) {
      depth++;

      const parent = stack.at(-1)?.path ?? '';
      const current = match[1];

      // Andmebaasi juurplokk ei ole eraldi testitav kollektsioon
      if (/^\/databases\/\{[^}]+\}\/documents$/.test(current)) {
        stack.push({
          path: '',
          depth,
        });

        continue;
      }

      // Pesastatud ploki täielik tee
      const fullPath = parent + current;

      blocks.push(fullPath);

      stack.push({
        path: fullPath,
        depth,
      });

      continue;
    }

    if (match[0] === '{') {
      depth++;
      continue;
    }

    if (match[0] === '}') {
      if (stack.at(-1)?.depth === depth) {
        stack.pop();
      }

      depth--;
    }
  }

  return [...new Set(blocks)];
}

// Tegeliku tee võrdlemine reegli teega
/**
 * @param {string} rulePath
 * @param {string} testedPath
 */
function matchesPath(rulePath, testedPath) {
  const ruleParts = rulePath.split('/').filter(Boolean);
  const testedParts = testedPath.split('/').filter(Boolean);

  if (ruleParts.length !== testedParts.length) {
    return false;
  }

  return ruleParts.every((part, index) => {
    const tested = testedParts[index];

    // Reegli muutuja võib vastata dokumendi ID-le
    if (/^\{[^{}]+\}$/.test(part)) {
      return true;
    }

    return part === tested;
  });
}

// Testimata reeglite plokkide leidmine
/**
 * @param {string} rules
 * @param {string[]} testedPaths
 * @returns {string[]}
 */
export function uncoveredBlocks(rules, testedPaths) {
  const blocks = findMatchBlocks(rules);

  return blocks.filter(
    (block) =>
      !testedPaths.some(
        (path) => matchesPath(block, path)
      )
  );
}

// Andmekiht koos reaalaja kuulajaga
export function makeDataLayer(db, { userId }) {
  // Ette antud ostude lugemine ja lisamine
  const store = makeOrderStore(db, { userId });

  return {
    ...store,

    // Kasutaja ostude kuulamine
    listenMyOrders(onMessage) {
      const ordersQuery = myOrdersQuery(db, userId);

      // Tagastatakse kuulaja lõpetamise funktsioon
      return onSnapshot(
        ordersQuery,

        // Andmete muutumise teade
        (snapshot) => {
          onMessage({
            all: snapshot.docs.map((document) => ({
              ...document.data(),
              id: document.id,
            })),
            changeCount: snapshot.docChanges().length,
            fromCache: snapshot.metadata.fromCache,
          });
        },

        // Keelatud päring või muu viga
        (error) => {
          onMessage({
            err: error.code,
          });
        }
      );
    },
  };
}

// Kuulaja lugemiste maksumus
export const LISTENER_COST =
  'Esimene teade loeb kõik dokumendid; ' +
  'järgmised teated sisaldavad muudatusi. ' +
  'Lõpetamata kuulaja kulutab mälu ja suurendab lugemiste arvu.';