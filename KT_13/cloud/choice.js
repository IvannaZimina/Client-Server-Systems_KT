
// C13 Ex6 — Kvoodid, hind ja platvormi valik

import {
  MIN_READS_PER_QUERY,
} from '../materials/cost-table.js';

// Ette antud hinnatabeli edasieksportimine
export { COST } from '../materials/cost-table.js';


// ============================================================
// 1. LUGEMISTE ARV JA HIND
// ============================================================

/**
 * Arvutab dokumentide lugemiste arvu ja kuukulu.
 *
 * @param {{
 *   docCount: number,
 *   timesPerDay: number,
 *   pricePerMillion?: number
 * }} options
 */
export function readCost({
  docCount,
  timesPerDay,
  pricePerMillion = 0.36,
}) {
  // Ka tühi päring maksab vähemalt ühe lugemise
  const readsPerQuery = Math.max(
    MIN_READS_PER_QUERY,
    docCount
  );

  const perDay = readsPerQuery * timesPerDay;

  // Arvestuslik kuu sisaldab 30 päeva
  const perMonth = perDay * 30;

  const eurPerMonth = Number(
    ((perMonth / 1_000_000) * pricePerMillion).toFixed(2)
  );

  return {
    perDay,
    perMonth,
    eurPerMonth,
  };
}


// ============================================================
// 2. ANDMEMUDELI VALIK
// ============================================================

/**
 * Võrdleb dokumentide lugemist ja ühe loenduri kasutamist.
 *
 * @param {{
 *   docCount: number,
 *   timesPerDay: number
 * }} options
 */
export function cheaperChoice({
  docCount,
  timesPerDay,
}) {
  // Kõikide dokumentide lugemine
  const aggregation = readCost({
    docCount,
    timesPerDay,
  }).perMonth;

  // Loenduri lugemine ühest dokumendist
  const counterInDoc = readCost({
    docCount: 1,
    timesPerDay,
  }).perMonth;

  // Lugemiste arvu erinevus
  const diff = aggregation - counterInDoc;

  // Väikese erinevuse korral sobivad mõlemad lahendused
  const advice = diff >= 10_000
    ? 'counter in document'
    : 'either fits';

  return {
    aggregation,
    counterInDoc,
    diff,
    advice,
  };
}


// ============================================================
// 3. EELARVE JA KULUDE PIIRAMINE
// ============================================================

// Eelarvehoiatuse võimalused ja piirangud
export const BUDGET = {
  does:
    'Saadab teavituse, kui kulud jõuavad määratud piirini.',

  doesNotDo:
    'Eelarvehoiatus ei peata teenust ega takista lisakulude tekkimist.',

  realLimit:
    'Tegelik piirang tuleb ise realiseerida: ' +
    'hoiatus käivitab funktsiooni, mis lülitab arvelduse välja.',
};

/**
 * Kontrollib eelarvehoiatuse vajadust.
 *
 * @param {string} plan
 */
export function needsBudget(plan) {
  if (plan.toLowerCase() === 'blaze') {
    return {
      needs: true,

      reason:
        'Blaze-plaanil võivad kasutuspõhised kulud suureneda.',
    };
  }

  if (plan.toLowerCase() === 'spark') {
    return {
      needs: false,

      reason:
        'Spark-plaan piirab kasutamist tasuta kvoodi alusel.',
    };
  }

  return {
    needs: true,
    reason: 'Tundmatu plaani kulusid tuleb eraldi kontrollida.',
  };
}


// ============================================================
// 4. FIREBASE'I SOBIVUS
// ============================================================

// Olukorrad, kus Firebase sobib
export const FITS = [
  'Reaalajas andmeid kasutavad vestlus- ja koostöörakendused.',

  'Mobiili- ja veebirakendused, mis vajavad kiiret arendamist.',

  'Väikese meeskonnaga projektid, kus ei soovita oma serverit hallata.',

  'Rakendused, mille andmed sobivad dokumendipõhise andmemudeliga.',

  'Projektid, mis vajavad valmis autentimist ja võrguühenduseta töötamist.',
];

// Olukorrad, kus Firebase ei ole parim valik
export const BAD_FOR = [
  'Keeruline aruandlus ja mitme tabeli andmete ühendamine.',

  'Rakendused, mis vajavad relatsioonilist andmemudelit ja keerulisi SQL-päringuid.',

  'Projektid, mille puhul on nõutud platvormi iseseisev majutamine.',

  'Rakendused, kus väga suur lugemiste arv võib põhjustada suuri kulusid.',

  'Projektid, kus tuleb vältida tugevat sõltuvust ühest teenusepakkujast.',
];


// ============================================================
// 5. TARNIJALUKK
// ============================================================

// Platvormist sõltuvad rakenduse osad
export const LOCK = {
  securityRules:
  "Firebase'i turvareeglid EI PORTEERU otse teisele platvormile.",

  listeners:
    'Reaalaja kuulajad tuleb teisel platvormil uuesti realiseerida.',

  auth:
    'Paroolidest saab eksportida ainult RÄSID. ' +
    'Uus autentimissüsteem peab toetama vastavat räsialgoritmi.',
};

/**
 * Arvutab platvormist sõltuvuse taseme.
 *
 * @param {{
 *   usesRules?: boolean,
 *   usesListeners?: boolean,
 *   usesAuth?: boolean
 * }} options
 */
export function lockLevel({
  usesRules = false,
  usesListeners = false,
  usesAuth = false,
} = {}) {
  // Iga kasutatud platvormiomadus annab ühe punkti
  const points =
    Number(usesRules) +
    Number(usesListeners) +
    Number(usesAuth);

  const levels = [
    'low',
    'medium',
    'high',
    'very high',
  ];

  return {
    points,
    level: levels[points],
  };
}


// ============================================================
// 6. FIREBASE JA SUPABASE
// ============================================================

// Platvormide võrdlus kuue omaduse põhjal
export const COMPARISON = {
  model: {
    firebase: 'Dokumendipõhine NoSQL-andmemudel.',
    supabase: 'PostgreSQL-i relatsiooniline andmemudel.',
  },

  queries: {
    firebase: 'Dokumentide päringud, ei JOIN-operatsioone.',
    supabase: 'SQL-päringud, JOIN-operatsioonid ja agregatsioonid.',
  },

  rules: {
    firebase: 'Firebase Security Rules.',
    supabase: 'PostgreSQL Row Level Security ehk RLS.',
  },

  realtime: {
    firebase: 'Reaalaja kuulajad ja võrguühenduseta töö tugi.',
    supabase: 'Reaalaja teavitused PostgreSQL-i muudatustest.',
  },

  auth: {
    firebase: 'Firebase Authentication.',
    supabase: 'Supabase Auth.',
  },

  hosting: {
    firebase: "Google'i hallatav pilveteenus.",
    supabase: 'Hallatav pilveteenus või ise majutatud platvorm.',
    },
};

/**
 * Valib nõuetele sobiva BaaS-platvormi.
 *
 * @param {{
 *   needsSelfHosting?: boolean,
 *   needsReports?: boolean,
 *   needsRealtime?: boolean
 * }} options
 */
export function suitableBaaS({
  needsSelfHosting = false,
  needsReports = false,
  needsRealtime = false,
} = {}) {
  // Iseseisev majutamine ja keeruline aruandlus
  if (needsSelfHosting || needsReports) {
    return 'Supabase';
  }

  // Reaalajas töötava rakenduse eelistus
  if (needsRealtime) {
    return 'Firebase';
  }

  return 'either fits';
}


// ============================================================
// 7. PLATVORMILT LAHKUMINE
// ============================================================

// Rakenduse üleviimine teisele platvormile
export const EXIT_PATH = [
  'Andmete eksport ja import uude andmebaasi.',

  'Kasutajate andmete ja parooliräside üleviimine.',

  'Turvareeglite ümberkirjutamine uue platvormi jaoks.',

  'Reaalaja kuulajate ja andmetele ligipääsu uuesti realiseerimine.',

  'KOOD tuleb kohandada uue SDK, andmemudeli ja autentimissüsteemiga — see on kõige kallim osa.',
];
