
// C14 Ex4 — Objektihoidla ja saladused


// ============================================================
// 1. LIGIPÄÄSUTASEMED
// ============================================================

// Kolm konteineri ligipääsutaset
export const ACCESS_LEVELS = {
  privateBox: {
    byDefault: true,
    read: false,
    list: false,
    description: 'Anonüümne ligipääs on keelatud.',
  },

  blob: {
    byDefault: false,
    read: true,
    list: false,
    description: 'Faili saab lugeda, kui selle nimi on teada.',
  },

  container: {
    byDefault: false,
    read: true,
    list: true,
    description: 'Failid ja nende loetelu on avalikud.',
  },
};

// Avalik loetelu teeb kõik failinimed nähtavaks
export const LISTING_TRAP =
  'Konteineri avaliku loetelu korral nimi ei kaitse enam faili. ' +
  'Anonüümne kasutaja saab näha kõiki failinimesid.';

/**
 * Valib konteineri ligipääsutaseme.
 *
 * @param {{
 *   publicBox?: boolean,
 *   needsListing?: boolean
 * }} options
 */
export function pickTier({
  publicBox = false,
  needsListing = false,
} = {}) {
  if (!publicBox) {
    return 'privateBox';
  }

  return needsListing ? 'container' : 'blob';
}


// ============================================================
// 2. KOLM LIGIPÄÄSUVIISI
// ============================================================

export const THREE_WAYS = {
  accountKey: {
    access: 'Ligipääs salvestuskontole.',
    toWhom: 'Usaldatud serverile, kliendile mitte kunagi.',
    expires: 'Ei aegu automaatselt.',
  },

  sas: {
    access: 'Piiratud ligipääs kindlate õigustega.',
    toWhom: 'Kliendile ajutiseks ligipääsuks.',
    expires: 'Aegub määratud ajal.',
  },

  identity: {
    access: 'Rollidega määratud ligipääs.',
    toWhom: 'Rakendusele või kasutajale.',
    expires: 'Ligipääsumärk aegub ja seda uuendatakse.',
  },
};


// ============================================================
// 3. SAS-MÄRGI POLIITIKA
// ============================================================

/**
 * Määrab SAS-märgi õigused ja kehtivusaja.
 *
 * @param {{
 *   activity: string,
 *   fileSizeMb?: number
 * }} options
 */
export function makeSasPolicy({
  activity,
  fileSizeMb = 0,
}) {
  switch (activity) {
    // Allalaadimiseks piisab lugemisõigusest
    case 'download':
      return {
        permissions: 'r',
        lengthMin: 5,
      };

    // Üleslaadimiseks on vaja loomise ja kirjutamise õigust
    case 'upload':
      return {
        permissions: 'cw',
        lengthMin: fileSizeMb >= 40 ? 20 : 5,
      };

    default:
      throw new RangeError(
        `Tundmatu tegevus: ${activity}`
      );
  }
}

// Kontovõtmega allkirjastatud SAS-märgi tühistamine
export const SAS_REVOCATION =
  'Kontovõtmega allkirjastatud SAS-märgi ennetähtaegseks ' +
  'tühistamiseks võib olla vaja vahetada konto võti. ' +
  'Salvestatud ligipääsupoliitikaga seotud SAS-märgi saab ' +
  'tühistada ka poliitika muutmise või kustutamisega.';


// ============================================================
// 4. SALVESTUSTASEMED
// ============================================================

export const STORAGE_TIERS = {
  hot: {
    minDays: 0,
    storageCost: 'kõrgem',
    accessCost: 'madalam',
    latency: 'Kohe kättesaadav.',
    purpose: 'Sageli kasutatavad failid.',
  },

  cool: {
    minDays: 30,
    storageCost: 'madalam',
    accessCost: 'kõrgem',
    latency: 'Kohe kättesaadav.',
    purpose: 'Harvem kasutatavad failid.',
  },

  cold: {
    minDays: 90,
    storageCost: 'veel madalam',
    accessCost: 'veel kõrgem',
    latency: 'Kohe kättesaadav.',
    purpose: 'Väga harva kasutatavad failid.',
  },

  archive: {
    minDays: 180,
    storageCost: 'kõige madalam',
    accessCost: 'kõrge',
    latency: 'Taastamine võib võtta TUNDE.',
    purpose: 'Pikaajaline arhiveerimine.',
  },
};

/**
 * Arvutab tegeliku arvestusliku säilitusaja.
 *
 * @param {string} tier
 * @param {number} days
 */
export function actualRetention(tier, days) {
  if (!Object.hasOwn(STORAGE_TIERS, tier)) {
    throw new RangeError(
      `Tundmatu salvestustase: ${tier}`
    );
  }

  if (!Number.isFinite(days) || days < 0) {
    throw new RangeError('Vigane päevade arv');
  }

  const minimum = STORAGE_TIERS[tier].minDays;

  return {
    billed: Math.max(days, minimum),
    penalty: days < minimum,
  };
}

/**
 * Valib salvestustaseme faili kasutamise järgi.
 *
 * @param {{
 *   requestsPerMonth: number,
 *   ageInDays: number
 * }} options
 */
export function pickStorageTier({
  requestsPerMonth,
  ageInDays,
}) {
  // Aktiivselt kasutatav fail
  if (requestsPerMonth >= 10 || ageInDays < 30) {
    return 'hot';
  }

  // Pikka aega kasutamata fail
  if (requestsPerMonth === 0 && ageInDays >= 180) {
    return 'archive';
  }

  // Väga harva kasutatav fail
  if (requestsPerMonth <= 1 && ageInDays >= 90) {
    return 'cold';
  }

  return 'cool';
}


// ============================================================
// 5. NELI ÜHENDUSE ASTET
// ============================================================

export const CONNECTION_LEVELS = [
  {
    level: 1,
    how: 'võti lähtekoodis',
    secrets: 1,
    description: 'Saladus asub lähtekoodis ja võib lekkida.',
  },

  {
    level: 2,
    how: 'keskkonnamuutuja',
    secrets: 1,
    description: 'Saladus asub väljaspool lähtekoodi.',
  },

  {
    level: 3,
    how: 'Key Vault',
    secrets: 1,
    description: 'Saladust hoitakse eraldi võtmehoidlas.',
  },

  {
    level: 4,
    how: 'hallatud identiteet',
    secrets: 0,
    description: 'Rakendus kasutab identiteeti, mitte võtit.',
  },
];

/**
 * Valib parima võimaliku ühenduse viisi.
 *
 * @param {{
 *   azureInside?: boolean,
 *   keyVault?: boolean
 * }} options
 */
export function bestConnection({
  azureInside = false,
  keyVault = false,
} = {}) {
  if (azureInside) {
    return CONNECTION_LEVELS[3];
  }

  if (keyVault) {
    return CONNECTION_LEVELS[2];
  }

  return CONNECTION_LEVELS[1];
}


// ============================================================
// 6. SALADUSTE MASKIMINE
// ============================================================

/**
 * Peidab ühendussõnes olevad saladused.
 * Konto nimi ja muud mittesalajased andmed jäävad alles.
 *
 * @param {string} connectionString
 */
export function maskSecret(connectionString) {
  return connectionString.replace(
    /(^|;)(\s*(?:AccountKey|SharedAccessSignature|Password|ClientSecret)\s*=)[^;]*/gi,
    '$1$2***'
  );
}
