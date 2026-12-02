// C12 Ex3 — CSRF ja sisendi valideerimine

import crypto from 'node:crypto';
import net from 'node:net';
import { lookup as dnsLookup } from 'node:dns/promises';

import {
  makeCsrfToken,
  checkCsrfToken,
} from '../materials/csrf-token.js';

export { makeCsrfToken, checkCsrfToken };

// SameSite kaitse kontroll
export function sameSiteEnough({ method, sameSite }) {
  const verb = String(method).toUpperCase();
  const mode = String(sameSite).toLowerCase();

  if (mode === 'strict') {
    return {
      enough: true,
      reason: 'Strict ei saada küpsist võõralt saidilt',
    };
  }

  if (mode === 'lax') {
    if (['GET', 'HEAD', 'OPTIONS', 'TRACE'].includes(verb)) {
      return {
        enough: false,
        reason: 'GET ei tohi olekut muuta, sest Lax lubab GET-navigeerimist',
      };
    }

    return {
      enough: true,
      reason: 'Lax ei saada küpsist võõralt saidilt POST-päringuga',
    };
  }

  return {
    enough: false,
    reason: 'None lubab küpsise saatmist võõralt saidilt',
  };
}

// CSRF-saladuse perioodiline vahetamine
export function makeSecretRing({
  periodMs = 24 * 3600_000,
  now = Date.now,
} = {}) {
  if (!Number.isFinite(periodMs) || periodMs <= 0) {
    throw new Error('Vigane periood');
  }

  let period = Math.floor(now() / periodMs);
  let current = crypto.randomBytes(32);

  /** @type {Buffer | null} */
  let previous = null;

  function rotate() {
    const nextPeriod = Math.floor(now() / periodMs);

    if (nextPeriod <= period) return;

    previous = nextPeriod === period + 1
      ? current
      : null;

    current = crypto.randomBytes(32);
    period = nextPeriod;
  }

  return {
    makeToken(sessionId) {
      rotate();

      return makeCsrfToken(sessionId, current);
    },

    checkToken(token, sessionId) {
      rotate();

      if (checkCsrfToken(token, sessionId, current)) {
        return true;
      }

      return previous !== null &&
        checkCsrfToken(token, sessionId, previous);
    },
  };
}

// HTTP-meetodid, mis vajavad CSRF-märki
export function needsCsrfToken(method) {
  return !['GET', 'HEAD', 'OPTIONS', 'TRACE']
    .includes(String(method).toUpperCase());
}

// Vigane keelu loend õppeülesande jaoks
export function denyList(v) {
  const value = String(v ?? '');

  const forbidden = [
    '<script>',
    'javascript:',
    '../',
  ];

  return !forbidden.some(
    (item) => value.includes(item)
  );
}

// Keelu loendi puuduste näited
export const BYPASSES = [
  {
    input: '<ScRiPt>',
    why: 'Suur- ja väiketähti käsitletakse erinevalt',
  },
  {
    input: '<img src=x onerror=alert(1)>',
    why: 'Kasutatakse teist HTML-elementi',
  },
  {
    input: '..%2f..%2f',
    why: 'Kaldkriipsud on URL-kodeeritud',
  },
  {
    input: '<script type="text/javascript">',
    why: 'Atribuut muudab otsitavat sõne',
  },
];

// Normaliseerimise sammud
export const NORMALISATION = [
  'Unicode NFC normaliseerimine',
  'Tühikute eemaldamine algusest ja lõpust',
  'Arvuliste väärtuste teisendamine arvuks',
  'Normaliseeritud väärtuste valideerimine',
];

// Sisendi valideerimine skeemi järgi
export function validate(body, schema) {
  const clean = {};
  const errors = [];

  if (
    body === null ||
    typeof body !== 'object' ||
    Array.isArray(body)
  ) {
    return {
      ok: false,
      clean,
      errors: ['Vigane päringu keha'],
    };
  }

  for (const [field, rule] of Object.entries(schema)) {
    let value = Object.hasOwn(body, field)
      ? body[field]
      : undefined;

    if (value === undefined || value === null) {
      if (rule.required) {
        errors.push(`${field}: kohustuslik väli puudub`);
      }

      continue;
    }

    // Sõne normaliseerimine
    if (typeof value === 'string') {
      value = value.normalize('NFC').trim();
    }

    // Sõne valideerimine
    if (rule.type === 'string') {
      if (typeof value !== 'string') {
        errors.push(`${field}: peab olema sõne`);
        continue;
      }

      if (rule.required && value.length === 0) {
        errors.push(`${field}: tühi väärtus`);
        continue;
      }

      if (
        rule.minLength !== undefined &&
        value.length < rule.minLength
      ) {
        errors.push(`${field}: liiga lühike`);
        continue;
      }

      if (
        rule.maxLength !== undefined &&
        value.length > rule.maxLength
      ) {
        errors.push(`${field}: liiga pikk`);
        continue;
      }
    }

    // Arvu valideerimine
    else if (rule.type === 'number') {
      if (
        typeof value === 'string' &&
        value.length > 0
      ) {
        value = Number(value);
      }

      if (
        typeof value !== 'number' ||
        !Number.isFinite(value)
      ) {
        errors.push(`${field}: peab olema arv`);
        continue;
      }

      if (
        rule.min !== undefined &&
        value < rule.min
      ) {
        errors.push(`${field}: liiga väike`);
        continue;
      }

      if (
        rule.max !== undefined &&
        value > rule.max
      ) {
        errors.push(`${field}: liiga suur`);
        continue;
      }
    }

    // Tõeväärtuse valideerimine
    else if (rule.type === 'boolean') {
      if (typeof value !== 'boolean') {
        errors.push(`${field}: peab olema tõeväärtus`);
        continue;
      }
    }

    else {
      errors.push(`${field}: tundmatu andmetüüp`);
      continue;
    }

    // Lubatud väärtuste kontroll
    if (
      Array.isArray(rule.allowed) &&
      !rule.allowed.includes(value)
    ) {
      errors.push(`${field}: väärtus ei ole lubatud`);
      continue;
    }

    // Väljundisse lisatakse ainult skeemis olevad väljad
    Object.defineProperty(clean, field, {
      value,
      enumerable: true,
      writable: true,
      configurable: true,
    });
  }

  return {
    ok: errors.length === 0,
    clean,
    errors,
  };
}

// IPv4 sisevõrgu aadresside kontroll
function isPrivateIPv4(ip) {
  const [a, b] = ip.split('.').map(Number);

  return (
    a === 0 ||
    a === 10 ||
    a === 127 ||
    (a === 169 && b === 254) ||
    (a === 172 && b >= 16 && b <= 31) ||
    (a === 192 && b === 168)
  );
}

// IPv6 aadressi teisendamine kaheksaks osaks
function expandIPv6(ip) {
  let value = ip.toLowerCase();

  // IPv4 aadress IPv6 kujul
  if (value.includes('.')) {
    const lastColon = value.lastIndexOf(':');
    const ipv4 = value.slice(lastColon + 1);
    const [a, b, c, d] = ipv4.split('.').map(Number);

    const first = ((a << 8) | b).toString(16);
    const second = ((c << 8) | d).toString(16);

    value = value.slice(0, lastColon + 1) +
      first + ':' + second;
  }

  if (!value.includes('::')) {
    return value.split(':').map(
      (part) => parseInt(part, 16)
    );
  }

  const [left, right] = value.split('::');

  const leftParts = left ? left.split(':') : [];
  const rightParts = right ? right.split(':') : [];

  const missing = 8 -
    leftParts.length -
    rightParts.length;

  return [
    ...leftParts,
    ...Array(missing).fill('0'),
    ...rightParts,
  ].map((part) => parseInt(part, 16));
}

// IPv4 ja IPv6 sisevõrgu aadresside kontroll
export function isPrivateAddress(ip) {
  if (typeof ip !== 'string') return false;

  const value = ip
    .replace(/^\[|\]$/g, '')
    .split('%')[0];

  const family = net.isIP(value);

  if (family === 4) {
    return isPrivateIPv4(value);
  }

  if (family !== 6) {
    return false;
  }

  const parts = expandIPv6(value);

  // IPv4-mapped IPv6
  if (
    parts.slice(0, 5).every((part) => part === 0) &&
    parts[5] === 0xffff
  ) {
    const ipv4 = [
      parts[6] >> 8,
      parts[6] & 255,
      parts[7] >> 8,
      parts[7] & 255,
    ].join('.');

    return isPrivateIPv4(ipv4);
  }

  // Määramata aadress ::
  if (parts.every((part) => part === 0)) {
    return true;
  }

  // Loopback ::1
  if (
    parts.slice(0, 7).every((part) => part === 0) &&
    parts[7] === 1
  ) {
    return true;
  }

  // Unique local: fc00::/7
  if ((parts[0] & 0xfe00) === 0xfc00) {
    return true;
  }

  // Link-local: fe80::/10
  if ((parts[0] & 0xffc0) === 0xfe80) {
    return true;
  }

  return false;
}

// Välise URL-i ja IP-aadresside kontroll
export async function isAllowedExternalUrl(
  v,
  { lookup = dnsLookup } = {}
) {
  if (typeof v !== 'string') {
    return {
      ok: false,
      reason: 'Vigane URL',
    };
  }

  try {
    const url = new URL(v);

    if (!['http:', 'https:'].includes(url.protocol)) {
      return {
        ok: false,
        reason: 'URL-i skeem ei ole lubatud',
      };
    }

    if (url.username || url.password) {
      return {
        ok: false,
        reason: 'Kasutajatunnused URL-is ei ole lubatud',
      };
    }

    const host = url.hostname.replace(/^\[|\]$/g, '');

    const family = net.isIP(host);

    // URL sisaldab IP-aadressi
    if (family !== 0) {
      if (isPrivateAddress(host)) {
        return {
          ok: false,
          reason: 'Sisevõrgu aadress ei ole lubatud',
        };
      }

      return {
        ok: true,
        address: host,
        family,
      };
    }

    // DNS-nimi lahendatakse üks kord
    const addresses = await lookup(host, {
      all: true,
      verbatim: true,
    });

    if (
      !Array.isArray(addresses) ||
      addresses.length === 0
    ) {
      return {
        ok: false,
        reason: 'Aadressi ei leitud',
      };
    }

    // Kontrollitakse kõiki leitud aadresse
    for (const item of addresses) {
      if (
        net.isIP(item.address) === 0 ||
        isPrivateAddress(item.address)
      ) {
        return {
          ok: false,
          reason: 'Leiti lubamatu IP-aadress',
        };
      }
    }

    // Tagastatakse kontrollitud aadress
    return {
      ok: true,
      address: addresses[0].address,
      family: addresses[0].family,
    };
  } catch {
    return {
      ok: false,
      reason: 'URL-i või DNS-aadressi kontroll ebaõnnestus',
    };
  }
}