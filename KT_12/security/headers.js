// C12 Ex4 — Päised, sagedus ja saladused

import { HEADERS, REMOVE } from '../materials/headers-table.js';

export { HEADERS, REMOVE };

// Turvapäiste seadistamine
export function securityHeaders({
  csp = "default-src 'self'; script-src 'self'; object-src 'none'; frame-ancestors 'none'",
  hstsSeconds = 31_536_000,
} = {}) {
  return {
    'Content-Security-Policy': csp,
    'Strict-Transport-Security':
      `max-age=${hstsSeconds}; includeSubDomains`,
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'Permissions-Policy':
      'camera=(), microphone=(), geolocation=()',
    'X-Frame-Options': 'DENY',
  };
}

// Puuduvate ja liigsete päiste kontroll
export function gradeHeaders(h) {
  const headers = new Map(
    Object.entries(h ?? {}).map(
      ([name, value]) => [name.toLowerCase(), value]
    )
  );

  const missing = Object.keys(HEADERS).filter(
    (name) => !headers.get(name.toLowerCase())
  );

  const tooMuch = REMOVE.filter(
    (name) => headers.has(name.toLowerCase())
  );

  return {
    ok: missing.length === 0 && tooMuch.length === 0,
    missing,
    tooMuch,
  };
}

// Kolm erinevat sageduspiirangut
export const LIMITS = {
  browsing: {
    allowed: 300,
    window: 60_000,
    per_what: 'IP',
  },

  signIn: {
    allowed: 5,
    window: 900_000,
    per_what: 'IP + kasutajanimi',
  },

  purchase: {
    allowed: 10,
    window: 60_000,
    per_what: 'sessioon',
  },
};

// Libiseva aknaga sageduspiirang
export function makeRateLimiter({
  window = 60_000,
  allowed = 300,
  now = Date.now,
} = {}) {
  /** @type {Map<string, number[]>} */
  const attempts = new Map();

  return {
    check(key) {
      const currentTime = now();

      // Eemaldatakse aegunud päringud
      const rows = (attempts.get(key) ?? []).filter(
        (time) => time > currentTime - window
      );

      attempts.set(key, rows);

      // Piirangu ületamisel arvutatakse ooteaeg
      if (rows.length >= allowed) {
        const retryAfter = Math.max(
          1,
          Math.ceil(
            (rows[0] + window - currentTime) / 1000
          )
        );

        return {
          allowed: false,
          retryAfter,
        };
      }

      // Lubatud päring salvestatakse
      rows.push(currentTime);

      return {
        allowed: true,
        retryAfter: 0,
      };
    },
  };
}

// Konto lukustamise aeg millisekundites
export function lockMs(n) {
  if (n < 5) {
    return 0;
  }

  return Math.min(
    60_000 * 2 ** (n - 5),
    3_600_000
  );
}

// Failid ja andmed, mis ei kuulu Git-i
export const NEVER_IN_GIT = [
  '.env ja tegelike väärtustega keskkonnafailid',
  'Paroolid',
  'API-võtmed',
  'Privaatsed võtmed',
  'Ligipääsumärgid ja muud saladused',
];

// Kohustuslike saladuste kontroll käivitamisel
export function requireSecrets(env, required) {
  const missing = required.filter(
    (name) =>
      typeof env[name] !== 'string' ||
      env[name].trim().length === 0
  );

  if (missing.length > 0) {
    throw new Error(
      `Puuduvad saladused: ${missing.join(', ')}`
    );
  }

  return env;
}

// Saladust sisaldava keskkonnamuutuja nime kontroll
function isSecret(name) {
  return /password|passwd|secret|token|key|credential|private|database_url|connection_string|dsn/i
    .test(name);
}

// .env.example loomine ilma saladusteta
export function makeExample(env) {
  return Object.entries(env)
    .map(([name, value]) => {
      const exampleValue = isSecret(name)
        ? ''
        : String(value ?? '');

      return `${name}=${exampleValue}`;
    })
    .join('\n');
}