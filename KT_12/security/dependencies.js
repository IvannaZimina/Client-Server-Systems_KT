// C12 Ex5 — Sõltuvused, logi ja AI-kood

import {
  RANGE,
  INSTALL,
  BUILT_IN,
} from '../materials/dependency-tables.js';

export { RANGE, INSTALL, BUILT_IN };

// Tarneahela ohumärgid
export const RED_FLAGS = [
  {
    what: 'Sarnane paketinimi',
    why: 'Tüpo-skvottimine ehk tuntud paketi nime jäljendamine',
  },
  {
    what: 'Uus pakett',
    why: 'Paketi ajalugu on liiga lühike',
  },
  {
    what: 'postinstall',
    why: 'Paigaldusskript töötab sinu õigustega',
  },
  {
    what: 'Hoidla puudub',
    why: 'Paketi lähtekoodi ei saa kontrollida',
  },
  {
    what: 'Vähe allalaadimisi',
    why: 'Paketil on vähe kasutajaid',
  },
  {
    what: 'Hüljatud pakett',
    why: 'Turvavigu ei pruugita enam parandada',
  },
];

// Paketi ohumärkide kontroll
export function gradePackage({
  ageInDays = 365,
  postinstall = false,
  store = 'unknown',
  downloadsPerWeek = 1000,
  lastReleaseMonthsAgo = 0,
  typoSquatting = false,
} = {}) {
  /** @type {string[]} */
  const findings = [];

  if (typoSquatting) {
    findings.push('typosquatting');
  }

  if (ageInDays < 30) {
    findings.push('new-package');
  }

  if (postinstall) {
    findings.push('postinstall');
  }

  if (!store) {
    findings.push('no-repository');
  }

  if (downloadsPerWeek < 1000) {
    findings.push('few-downloads');
  }

  if (lastReleaseMonthsAgo > 24) {
    findings.push('abandoned');
  }

  return {
    ok: findings.length === 0,
    findings,
  };
}

// npm audit aruande lugemine
export function readAudit(report) {
  const metadata = report?.metadata ?? {};
  const vulnerabilities = metadata.vulnerabilities ?? {};
  const dependencies = metadata.dependencies ?? {};

  const packages = Number(dependencies.total ?? 0);
  const weaknesses = Number(vulnerabilities.total ?? 0);

  const high = Number(vulnerabilities.high ?? 0);
  const critical = Number(vulnerabilities.critical ?? 0);

  const hard = high + critical;

  const ratioPercent = packages > 0
    ? Math.round((weaknesses / packages) * 1000) / 10
    : 0;

  return {
    packages,
    weaknesses,
    hard,
    ratioPercent,
    breaksBuild: hard > 0,
  };
}

// Andmed, mida ei tohi logida
export const NEVER_LOGGED = [
  'password',
  'passwd',
  'passwordHash',
  'password_hash',
  'authorization',
  'cookie',
  'set-cookie',
  'session',
  'sessionId',
  'token',
  'accessToken',
  'refreshToken',
  'csrfToken',
  'secret',
  'apiKey',
  'api_key',
  'privateKey',
  'email',
  'name',
  'firstName',
  'lastName',
  'phone',
  'address',
  'personalCode',
  'creditCard',
];

// Välja nime normaliseerimine
function normalizeKey(key) {
  return String(key)
    .toLowerCase()
    .replace(/[-_\s]/g, '');
}

const forbiddenKeys = new Set(
  NEVER_LOGGED.map(normalizeKey)
);

// Logi puhastamine, ka pesastatud objektides
export function scrubForLog(value) {
  if (value === null || typeof value !== 'object') {
    return {};
  }

  return scrubValue(value);
}

// Pesastatud väärtuste puhastamine
function scrubValue(value) {
  if (Array.isArray(value)) {
    return value.map(scrubValue);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  return Object.fromEntries(
    Object.entries(value).map(([key, item]) => {
      if (forbiddenKeys.has(normalizeKey(key))) {
        return [key, '[eemaldatud]'];
      }

      return [key, scrubValue(item)];
    })
  );
}

// AI-ga genereeritud koodi ülevaatus
export const AI_REVIEW = [
  {
    what: 'Väljamõeldud paketinimi',
    check: 'Kontrolli paketi olemasolu ja nime npm registris',
  },
  {
    what: 'Vananenud või olematu API',
    check: 'Kontrolli funktsiooni ametlikust dokumentatsioonist',
  },
  {
    what: 'Sisendi süstimine',
    check: 'Kontrolli SQL-i, shelli ja HTML-i sisendi kasutamist',
  },
  {
    what: 'Saladused lähtekoodis',
    check: 'Kontrolli paroole, võtmeid ja keskkonnamuutujaid',
  },
  {
    what: 'Puuduv ligipääsu kontroll',
    check: 'Kontrolli kasutaja õigusi ja andmete omanikku',
  },
  {
    what: 'Vigade peitmine',
    check: 'Kontrolli catch-plokke ja vigade käsitlemist',
  },
];

// Andmed, mida ei tohi AI viipasse lisada
export const NOT_IN_PROMPT = [
  'Paroolid ja saladused',
  'API-võtmed ja privaatsed võtmed',
  'Sessioonid ja ligipääsumärgid',
  'Klientide isikuandmed',
  'Konfidentsiaalsed andmed',
];

// AI-koodi kontrolli mustrid
const REVIEW_PATTERNS = [
  {
    what: 'HTML-i süstimine',
    pattern: /\.(?:innerHTML|outerHTML)\s*=|document\.write\s*\(/g,
  },
  {
    what: 'Shelli käsu käivitamine',
    pattern: /\b(?:exec|execSync)\s*\(/g,
  },
  {
    what: 'Dünaamilise koodi käivitamine',
    pattern: /\beval\s*\(|\bnew\s+Function\s*\(/g,
  },
  {
    what: 'Tühi catch-plokk',
    pattern: /\bcatch\s*(?:\([^)]*\))?\s*\{\s*\}/g,
  },
  {
    what: 'Saladus lähtekoodis',
    pattern: /\b(?:password|secret|apiKey|token)\s*[:=]\s*['"][^'"]+['"]/gi,
  },
  {
    what: 'Võimalik SQL-i süstimine',
    pattern: /\b(?:query|execute)\s*\(\s*['"][^'"]*['"]\s*\+/g,
  },
];

// Ülevaatuse kandidaatide leidmine
export function reviewPoints(k) {
  const code = String(k ?? '');

  const candidates = REVIEW_PATTERNS.flatMap(
    ({ what, pattern }) =>
      Array.from(code.matchAll(pattern), (match) => ({
        what,
        match: match[0],
        index: match.index,
      }))
  );

  return {
    candidateCount: candidates.length,
    candidates,
    inToken: 'KANDIDAADID, mitte kinnitatud leiud',
  };
}