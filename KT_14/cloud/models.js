
// C14 Ex1 — Mudelid, piirkonnad ja vastutus

import { REGION_KM } from '../materials/regions.js';


// ============================================================
// 1. PILVETEENUSTE MUDELID JA JAGATUD VASTUTUS
// ============================================================

// Kaheksa kihti alt üles
export const LAYERS = [
  'network',
  'servers',
  'virtualization',
  'operating system',
  'runtime',
  'application',
  'data',
  'access',
];

// Teenusepakkuja hallatavate kihtide arv
export const MODELS = {
  iaas: 3,
  paas: 5,
  faas: 5,
  saas: 6,
};

// Andmed ja ligipääs jäävad alati kasutaja vastutusele
export const ALWAYS_YOURS = [
  'data',
  'access',
];

/**
 * Määrab, kes vastutab valitud kihi eest.
 *
 * @param {string} model
 * @param {string} layer
 * @returns {'you' | 'provider'}
 */
export function whoManages(model, layer) {
  if (!Object.hasOwn(MODELS, model)) {
    throw new RangeError(`Tundmatu mudel: ${model}`);
  }

  const index = LAYERS.indexOf(layer);

  if (index === -1) {
    throw new RangeError(`Tundmatu kiht: ${layer}`);
  }

  return index < MODELS[model]
    ? 'provider'
    : 'you';
}

/**
 * Loendab kasutaja hallatavad kihid.
 *
 * @param {string} model
 */
export function yourLayers(model) {
  return LAYERS.filter(
    (layer) => whoManages(model, layer) === 'you'
  ).length;
}


// ============================================================
// 2. PAAS JA FAAS
// ============================================================

// Vastutus on sama, kuid käitusaeg ja arvestus erinevad
export const PAAS_VS_FAAS = {
  responsibility:
    'PaaS ja FaaS jätavad kasutaja vastutusele samad kolm kihti.',

  lifetime:
    'PaaS-is võib rakendus pidevalt töötada. ' +
    'FaaS-is käivitatakse funktsioon sündmuse või päringu peale.',

  invoice:
    'PaaS-is makstakse üldjuhul töötavate ressursside eest. ' +
    'FaaS-is sõltub arve kutsete arvust ja täitmise kestusest.',
};

/**
 * Valib rakenduse nõuetele sobiva pilvemudeli.
 *
 * @param {{
 *   persistentConnection?: boolean,
 *   rareUse?: boolean,
 *   own_os?: boolean,
 *   readyMadeSolution?: boolean
 * }} options
 */
export function suitableModel({
  persistentConnection = false,
  rareUse = false,
  own_os = false,
  readyMadeSolution = false,
} = {}) {
  // Oma operatsioonisüsteem nõuab IaaS-i
  if (own_os) {
    return 'iaas';
  }

  // Valmis tarkvaralahendus
  if (readyMadeSolution) {
    return 'saas';
  }

  // Püsiva ühendusega rakendus
  if (persistentConnection) {
    return 'paas';
  }

  // Harva kasutatav funktsioon
  if (rareUse) {
    return 'faas';
  }

  return 'paas';
}


// ============================================================
// 3. PIIRKONNAD JA MINIMAALNE RTT
// ============================================================

// Signaali levimiskiirus valguskaablis, km/s
export const SPEED_OF_LIGHT_KM_S = 200_000;

/**
 * Arvutab füüsikaliselt võimaliku minimaalse RTT.
 *
 * @param {number} km
 * @returns {number}
 */
export function minRttMs(km) {
  if (!Number.isFinite(km) || km < 0) {
    throw new RangeError('Vigane vahemaa');
  }

  // Signaal liigub sihtkohta ja tagasi
  const seconds = (2 * km) / SPEED_OF_LIGHT_KM_S;
  const milliseconds = seconds * 1000;

  // Tulemus ümardatakse ühe komakohani
  return Math.round(milliseconds * 10) / 10;
}

// Euroopa Liidus asuvad piirkonnad
const EU_REGIONS = new Set([
  'north-europe',
  'west-europe',
  'sweden-central',
]);

// Piirkondade andmed ette antud vahemaade põhjal
export const REGIONS = Object.fromEntries(
  Object.entries(REGION_KM).map(([code, region]) => [
    code,
    {
      ...region,
      eu: EU_REGIONS.has(code),
    },
  ])
);

/**
 * Arvutab piirkondade minimaalse RTT ja järjestab
 * piirkonnad vahemaa järgi.
 */
export function regionRtt() {
  return Object.entries(REGIONS)
    .map(([code, region]) => ({
      code,
      ...region,
      rttMs: minRttMs(region.km),
    }))
    .sort((a, b) => a.km - b.km);
}


// ============================================================
// 4. PIIRKONNAD JA KÄIDELDAVUSTSOONID
// ============================================================

// Erinevate tasemete rikketaluvus
export const TIERS = {
  zone: {
    description:
      'Piirkonna sees asuv sõltumatu käideldavustsoon.',

    protects:
      'Kaitseb ühe hoone või andmekeskuse rikke eest.',
  },

  region: {
    description:
      'Geograafiliselt eraldatud pilvepiirkond.',

    protects:
      'Mitme piirkonna kasutamine kaitseb terve linna või geograafilise piirkonna rikke eest.',
  },
};

// Tsoonid asuvad sama piirkonna sees
export const ZONE_LIMIT =
  'Kolm tsooni kaitsevad andmekeskuse rikke eest, ' +
  'mitte piirkonna eest. ' +
  'Piirkonna katastroofi korral on vaja teist piirkonda.';


// ============================================================
// 5. ANDMETE ASUKOHT JA PIIRKONNA VALIK
// ============================================================

/**
 * Kontrollib, kas piirkond asub Euroopa Liidus.
 *
 * @param {string} code
 */
export function isInEurope(code) {
  if (!Object.hasOwn(REGIONS, code)) {
    throw new RangeError(`Tundmatu piirkond: ${code}`);
  }

  return REGIONS[code].eu;
}

/**
 * Valib lähima sobiva piirkonna.
 *
 * @param {{ personalData?: boolean }} options
 */
export function pickRegion({
  personalData = false,
} = {}) {
  const regions = regionRtt();

  // Isikuandmete korral piiratakse valikut EL-i piirkondadega
  const available = personalData
    ? regions.filter((region) => region.eu)
    : regions;

  const nearest = available[0];

  return {
    ...nearest,
    inChoice: available.length,
  };
}

// Varukoopiate asukoht peab vastama samadele nõuetele
export const BACKUP_RULE =
  'Varukoopia asukoht on sama juriidiline küsimus ' +
  'nagu põhiandmete asukoht. ' +
  'Kui andmed peavad jääma EL-i, peavad ka varukoopiad jääma EL-i.';
