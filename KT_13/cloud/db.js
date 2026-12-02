// C13 Ex1 — Platvorm teenusena ja kaks SDK-d

export { SDK, ADMIN_RULE } from '../materials/sdk-table.js';
export { SPARK } from '../materials/spark-plan.js';

// Mida platvorm teeb
export const DOES_IT = [
  'Kasutajate autentimine',
  'Andmete salvestamine ja lugemine',
  'Failide salvestamine',
  'Veebirakenduse majutamine',
  'Serveripoolsete funktsioonide käivitamine',
];

// Platvormist sõltumise puudused
export const PAYS = [
  'Sõltuvus teenusepakkujast',
  'Turvaloogika elab REEGLIKEELES',
  'Hind kasvab LUGEMISTE arvuga',
  'Platvormi kvoodid ja piirangud',
  'Teisele platvormile kolimine nõuab muudatusi',
];

// Sobiva SDK valimine
/**
 * @param {{where: string, what?: string}} options
 */
export function suitableSdk({ where, what }) {
  if (where === 'browser') {
    return 'client';
  }

  if (where === 'server') {
    return 'admin';
  }

  return null;
}

// Päevase lugemiste arvu arvutamine
/**
 * @param {{
 *   listenerCount: number,
 *   docCount: number,
 *   changesPerHourPerDoc: number
 * }} options
 */
export function readsPerDay({
  listenerCount,
  docCount,
  changesPerHourPerDoc,
}) {
  const first = listenerCount * docCount;

  const changes =
    listenerCount *
    docCount *
    changesPerHourPerDoc *
    24;

  return {
    first,
    changes,
    total: first + changes,
  };
}

// Spark-plaani päevase kvoodi kontroll
export function fitsSpark(reads) {
  return reads <= 50_000;
}

// Admin SDK ligipääsu kontroll
export function makeAdminGuard({ adminDb }) {
  // Dokumendi lugemine
  async function read({
    collectionName,
    id,
    askerUid,
    askerRole = 'user',
  }) {
    const ref = adminDb.collection(collectionName).doc(id);
    const snapshot = await ref.get();

    if (!snapshot.exists) {
      return {
        ok: false,
        code: 404,
      };
    }

    const data = snapshot.data();

    const isOwner =
      Boolean(askerUid) && data.userId === askerUid;

    const isAdmin = askerRole === 'admin';

    if (!isOwner && !isAdmin) {
      return {
        ok: false,
        code: 404,
      };
    }

    return {
      ok: true,
      data,
    };
  }

  // Dokumendi muutmine
  async function modify({
    collectionName,
    id,
    askerUid,
    askerRole = 'user',
    change,
    allowedFields,
  }) {
    const ref = adminDb.collection(collectionName).doc(id);

    return adminDb.runTransaction(async (transaction) => {
      const snapshot = await transaction.get(ref);

      if (!snapshot.exists) {
        return {
          ok: false,
          code: 404,
        };
      }

      const data = snapshot.data();

      const isOwner =
        Boolean(askerUid) && data.userId === askerUid;

      const isAdmin = askerRole === 'admin';

      if (!isOwner && !isAdmin) {
        return {
          ok: false,
          code: 404,
        };
      }

      // Keelatud väljade kontroll
      const denied = Object.keys(change).filter(
        (field) => !allowedFields.includes(field)
      );

      if (denied.length > 0) {
        return {
          ok: false,
          code: 400,
          denied,
        };
      }

      transaction.update(ref, change);

      return {
        ok: true,
      };
    });
  }

  return {
    read,
    modify,
  };
}

// Admin SDK kasutamise oht
export const ADMIN_TRAP =
  'IDOR: kliendilt saadud dokumendi ID kasutamine ilma ligipääsu kontrollita';

// Varasemate teemade uus asukoht
export const WHERE_IT_WENT = {
  'routes (C06)':
    'SDK päringud ja Cloud Functions',

  'database (C07)':
    'Firestore ja dokumendid',

  'authentication (C11)':
    'Firebase Authentication ja ID-märgid',

  'permissions and IDOR (C11 Ex5)':
    'Turvareeglid ja Admin SDK kontroll — SAMA viga on võimalik',

  'input validation (C12 Ex3)':
    'Turvareeglid ja serveripoolne sisendi kontroll',

  'rate limiting (C12 Ex4)':
    'Platvormi piirangud ja kvoodid — MITTE sinu kood',
};