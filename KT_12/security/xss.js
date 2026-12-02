// C12 Ex2 — XSS ja sisuturbepoliitika

import { escapeHtml } from '../materials/escape.js';

// XSS-i kolm liiki
export const KINDS = {
  reflected: {
    where: 'serveri vastuses',
    toWhom: 'päringu saatjale',
    lifetime: 'üks päring',
  },
  stored: {
    where: 'salvestatud andmetes',
    toWhom: 'KÕIK kasutajad, ka administraator',
    lifetime: 'kuni andmete kustutamiseni',
  },
  dom_based: {
    where: 'brauseris, server ei näe sisendit',
    toWhom: 'lehe kasutajale',
    lifetime: 'lehe kasutamise ajal',
  },
};

// Ohutud API-d
export const RIGHT_API = {
  text: ['textContent', 'createTextNode'],
  attribute: ['setAttribute'],
  url: ['URL', 'isSafeUrl'],
};

// Ohtlikud API-d
export const WRONG_API = {
  text: ['innerHTML', 'outerHTML', 'document.write'],
  worse: ['eval', 'new Function'],
};

// Lubatud URL-i skeemid
export const ALLOWED_SCHEMES = [
  'http:',
  'https:',
];

// URL-i kontroll
export function isSafeUrl(v) {
  if (typeof v !== 'string') return false;

  try {
    const url = new URL(v, 'https://piletikassa.ee');

    return ALLOWED_SCHEMES.includes(url.protocol);
  } catch {
    return false;
  }
}

// Väärtuse põgendamine vastavalt väljundkontekstile
export function escapeFor(context, v) {
  const value = String(v ?? '');

  switch (context) {
    case 'text':
    case 'attribute':
      return escapeHtml(value);

    case 'url':
      return isSafeUrl(value)
        ? escapeHtml(value)
        : '#';

    case 'script':
      return JSON.stringify(value)
        .replaceAll('<', '\\u003c')
        .replaceAll('>', '\\u003e')
        .replaceAll('&', '\\u0026')
        .replaceAll('\u2028', '\\u2028')
        .replaceAll('\u2029', '\\u2029');

    default:
      throw new Error(`Tundmatu kontekst: ${context}`);
  }
}

// Sisendi, salvestamise ja väljundi reeglid
export const RULE = {
  inInput: 'valideeri kuju, ära põgenda',
  inStore: 'toores väärtus',
  inOutput: 'põgenda vastavalt väljundi kontekstile',
};

// Piletikassa lehe ressursside näidis
export const PAGE = {
  script: ['/app.js'],
  style: ['/style.css'],
  img: ['/logo.png'],
  connect: ['/api/orders'],
  font: [],
  framedBy: [],
};

// Ressursi teisendamine CSP allikaks
function sourceFor(value, origin) {
  try {
    const url = new URL(value, origin);

    if (url.protocol === 'data:') {
      return 'data:';
    }

    if (!ALLOWED_SCHEMES.includes(url.protocol)) {
      return null;
    }

    if (url.origin === new URL(origin).origin) {
      return "'self'";
    }

    return url.origin;
  } catch {
    return null;
  }
}

// CSP loomine lehe ressursside põhjal
export function cspFor(
  page,
  { origin = 'https://piletikassa.ee', nonce = '' } = {}
) {
  const directives = ["default-src 'none'"];

  const resources = [
    'script',
    'style',
    'img',
    'connect',
    'font',
  ];

  for (const resource of resources) {
    const sources = new Set();

    for (const value of page[resource] ?? []) {
      const source = sourceFor(value, origin);

      if (source !== null) {
        sources.add(source);
      }
    }

    if (resource === 'script' && nonce) {
      sources.add(`'nonce-${nonce}'`);
    }

    const values = sources.size > 0
      ? [...sources].join(' ')
      : "'none'";

    directives.push(`${resource}-src ${values}`);
  }

  directives.push("object-src 'none'");

  const ancestors = new Set();

  for (const value of page.framedBy ?? []) {
    const source = sourceFor(value, origin);

    if (source !== null && source !== 'data:') {
      ancestors.add(source);
    }
  }

  directives.push(
    `frame-ancestors ${
      ancestors.size > 0
        ? [...ancestors].join(' ')
        : "'none'"
    }`
  );

  return directives.join('; ');
}

// CSP kontroll
export function gradeCsp(row) {
  const warnings = [];
  const policy = String(row ?? '');

  const directives = policy
    .split(';')
    .map((part) => part.trim())
    .filter(Boolean);

  const tokens = directives.flatMap(
    (part) => part.split(/\s+/)
  );

  if (tokens.includes("'unsafe-inline'")) {
    warnings.push(
      'unsafe-inline TÜHISTAB CSP mõtte'
    );
  }

  if (tokens.includes("'unsafe-eval'")) {
    warnings.push(
      'unsafe-eval lubab ohtliku koodi käivitamist'
    );
  }

  if (!directives.some(
    (part) => /^default-src(?:\s|$)/.test(part)
  )) {
    warnings.push('default-src puudub');
  }

  if (tokens.some((token) => token.includes('*'))) {
    warnings.push('Metamärk lubab liiga palju allikaid');
  }

  return {
    ok: warnings.length === 0,
    warnings,
  };
}