// C14 Ex6 — Seire, skaleerimine ja kulud


// ============================================================
// 1. PROOVIVÕTT
// ============================================================

/**
 * Arvutab proovivõtuga salvestatud sündmuste arvu.
 *
 * @param {{
 *   eventCount: number,
 *   percent: number
 * }} options
 */
export function sampling({ eventCount, percent }) {
  if (percent <= 0 || percent > 100) {
    throw new RangeError('Vigane proovivõtu protsent');
  }

  const still = Math.round(eventCount * percent / 100);
  const itemCount = 100 / percent;

  return {
    still,
    itemCount,
    naiveList: still,
    scaledList: Math.round(still * itemCount),
  };
}

/**
 * Arvutab naiivse loendamise vea protsentides.
 *
 * @param {{
 *   eventCount: number,
 *   percent: number
 * }} options
 */
export function countingError({ eventCount, percent }) {
  const result = sampling({ eventCount, percent });

  if (eventCount === 0) {
    return 0;
  }

  return Math.abs(
    eventCount - result.naiveList
  ) / eventCount * 100;
}

// Olulisi sündmusi ei jäeta proovivõtuga välja
export const SAMPLING_RULE =
  'Tavaliste päringute puhul kasuta proovivõttu, ' +
  'aga vead ja hoiatused hoia täies mahus.';


// ============================================================
// 2. AUTOMAATSKALEERIMISE REEGLID
// ============================================================

/**
 * Kontrollib automaatskaleerimise reeglit.
 *
 * @param {{
 *   min: number,
 *   max?: number,
 *   outCooldownMin: number,
 *   inCooldownMin: number
 * }} rule
 * @param {{
 *   startMin: number,
 *   poolSize: number,
 *   dbConnections: number
 * }} env
 */
export function reviewScaleRule(rule, env) {
  const problems = [];

  // Uus eksemplar peab jõudma käivituda
  if (rule.outCooldownMin < env.startMin) {
    problems.push(
      'Välja-skaleerimise jahtumine on lühem kui käivitus.'
    );
  }

  // Eksemplare eemaldatakse aeglasemalt
  if (rule.inCooldownMin <= rule.outCooldownMin) {
    problems.push(
      'sisse-skaleerimine peab olema aeglasem kui välja-skaleerimine.'
    );
  }

  // Vähemalt kaks eksemplari tagavad töö jätkumise
  if (rule.min < 2) {
    problems.push(
      'Ühe eksemplari rike põhjustab seisaku: võimalik seisak.'
    );
  }

  // Maksimum piirab ressursside arvu ja kulu
  if (rule.max == null || !Number.isFinite(rule.max)) {
    problems.push(
      'Maksimum puudub ja arve võib piiramatult kasvada.'
    );
  } else {
    if (rule.max < rule.min) {
      problems.push(
        'Maksimum ei tohi olla miinimumist väiksem.'
      );
    }

    // Andmebaasi ühenduste koguarvu kontroll
    const connections = rule.max * env.poolSize;

    if (connections > env.dbConnections) {
      problems.push(
        `Andmebaasi ühendused: ${connections} > ${env.dbConnections}.`
      );
    }
  }

  return {
    ok: problems.length === 0,
    problems,
  };
}

/**
 * Arvutab eksemplaride maksimaalse kuukulu.
 *
 * @param {{
 *   max: number,
 *   eurPerInstanceDay: number
 * }} options
 */
export function maxMonthCost({
  max,
  eurPerInstanceDay,
}) {
  return Number(
    (max * eurPerInstanceDay * 30).toFixed(2)
  );
}


// ============================================================
// 3. SKALEERIMISE SUUNAD
// ============================================================

export const TWO_DIRECTIONS = {
  vertical: {
    description:
      'Olemasolevale eksemplarile lisatakse protsessorit ja mälu.',

    helps:
      'Sobib juhul, kui üks päring vajab rohkem ressursse.',

    limit:
      'Ühe masina ressursid on piiratud.',

    availability:
      'Ühe eksemplari rike võib põhjustada seisaku.',

    cost:
      'Suurema eksemplari hind on kõrgem.',

    example:
      'Rohkem protsessorituumi ja operatiivmälu.',
  },

  horizontal: {
    description:
      'Lisatakse sama rakenduse uusi eksemplare.',

    helps:
      'Sobib suure hulga samaaegsete päringute teenindamiseks.',

    limit:
      'Rakendus peab olema OLEKUTA.',

    availability:
      'Ühe eksemplari rikke korral jätkavad teised tööd.',

    cost:
      'Kulu sõltub töötavate eksemplaride arvust.',

    example:
      'Koormuse jagamine mitme eksemplari vahel.',
  },
};

/**
 * Kontrollib horisontaalse skaleerimise takistusi.
 *
 * @param {{
 *   sessionsInMemory?: boolean,
 *   filesOnDisk?: boolean
 * }} options
 */
export function doesScale({
  sessionsInMemory = false,
  filesOnDisk = false,
} = {}) {
  const obstacles = [];

  if (sessionsInMemory) {
    obstacles.push(
      'Seansid asuvad ühe eksemplari mälus.'
    );
  }

  if (filesOnDisk) {
    obstacles.push(
      'Failid asuvad ühe eksemplari kohalikul kettal.'
    );
  }

  return {
    scales: obstacles.length === 0,
    obstacles,
  };
}


// ============================================================
// 4. KLEEPUV SEANSS
// ============================================================

// Kleepuv seanss ei muuda rakendust olekuta rakenduseks
export const STICKY_COST = [
  'Päringud ei jaotu eksemplaride vahel ühtlaselt.',

  'Taaskäivitus logib välja KÕIK selle eksemplari kasutajad.',

  'Eksemplari eemaldamisel kaovad tema mälus olevad seansid.',

  'automaatskaleerimine ei lahenda mälus olevate seansside probleemi.',
];


// ============================================================
// 5. EKSEMPLARIDE ARV
// ============================================================

/**
 * Arvutab vajaliku eksemplaride arvu.
 * Vähemalt kaks eksemplari ja üks varuks.
 *
 * @param {{
 *   requestsPerSecond: number,
 *   perInstance: number
 * }} options
 */
export function instancesNeeded({
  requestsPerSecond,
  perInstance,
}) {
  if (requestsPerSecond < 0 || perInstance <= 0) {
    throw new RangeError('Vigased päringute andmed');
  }

  const needed = Math.ceil(
    requestsPerSecond / perInstance
  );

  return Math.max(2, needed + 1);
}

// Vähemalt kahe eksemplari kasutamise põhjused
export const ONE_IS_NEVER_ENOUGH = [
  'Eksemplari ootamatu rike.',

  'Platvormi hooldus ja taaskäivitamine.',

  'Rakenduse uue versiooni paigaldamine.',
];


// ============================================================
// 6. EELARVE
// ============================================================

export const BUDGET = {
  does:
    'Eelarve saadab määratud piiri saavutamisel hoiatuse.',

  does_not:
    'Eelarve ei peata teenuseid ega takista edasisi kulusid.',

  real_limit:
    'Tegelik piir tuleb ise luua: ressursside peatamine ' +
    'või kustutamine.',

  forStudent:
    'Tudengikontol peatuvad tasulised teenused krediidi lõppedes, ' +
    'kui ei minda üle tasulisele tellimusele.',
};


// ============================================================
// 7. KUUKULU ARVUTAMINE
// ============================================================

// Ülesandes kasutatud hinnamudel
const MONTH_DAYS = 30;
const STORAGE_EUR_PER_GB = 0.018;
const FREE_OUTPUT_GB = 100;
const OUTPUT_EUR_PER_GB = 0.081;

/**
 * Arvutab teenuste, hoidla ja väljuva liikluse kuukulu.
 *
 * @param {{
 *   appServiceEurPerDay: number,
 *   dbEurPerDay: number,
 *   storageGb: number,
 *   outputGb: number
 * }} options
 */
export function spendPerMonth({
  appServiceEurPerDay,
  dbEurPerDay,
  storageGb,
  outputGb,
}) {
  // Rakenduse ja andmebaasi kuukulu
  const services = Number(
    (
      (appServiceEurPerDay + dbEurPerDay) *
      MONTH_DAYS
    ).toFixed(2)
  );

  // Andmete hoidmise kuukulu
  const retention = Number(
    (storageGb * STORAGE_EUR_PER_GB).toFixed(2)
  );

  // Esimesed 100 GB väljuvat liiklust on tasuta
  const paidOutputGb = Math.max(
    0,
    outputGb - FREE_OUTPUT_GB
  );

  const output = Number(
    (paidOutputGb * OUTPUT_EUR_PER_GB).toFixed(2)
  );

  const total = Number(
    (services + retention + output).toFixed(2)
  );

  return {
    services,
    retention,
    output,
    total,
  };
}


// ============================================================
// 8. RESSURSSIDE KORISTAMINE
// ============================================================

export const TERMINATION_RULE =
  'Iga katsetus lõpeb ressursirühma kustutamisega. ' +
  'Pärast kustutamist kontrollitakse, et ressursse ei jäänud alles.';