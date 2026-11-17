
import crypto from 'node:crypto';
import { promisify } from 'node:util';
import { performance } from 'node:perf_hooks';
import { check as baseCheck, signIn as baseSignIn } from '../materials/password-base.js';

const scrypt = promisify(crypto.scrypt);

export const DEFAULTS = Object.freeze({
  N: 2 ** 15,
  r: 8,
  p: 1,
  keyLength: 64,
  saltLength: 16,
  maxmem: 512 * 1024 * 1024
});

export const SAME_ERROR = 'E-post või parool on vale';

const FAKE_SALT = Buffer.alloc(16, 0);
const FAKE_KEY = crypto.scryptSync(
  'fake-password',
  FAKE_SALT,
  DEFAULTS.keyLength,
  {
    N: DEFAULTS.N,
    r: DEFAULTS.r,
    p: DEFAULTS.p,
    maxmem: DEFAULTS.maxmem
  }
);

export const FAKE_HASH = [
  'scrypt',
  DEFAULTS.N,
  DEFAULTS.r,
  DEFAULTS.p,
  FAKE_SALT.toString('base64'),
  FAKE_KEY.toString('base64')
].join('$');

// 1. Parooli räsimine
export async function hash(password, settings = DEFAULTS) {
  const normalized = String(password).normalize('NFC');
  const salt = crypto.randomBytes(settings.saltLength);

  const options = {
    N: settings.N,
    r: settings.r,
    p: settings.p,
    maxmem: settings.maxmem
  };

  const key = await scrypt(
    normalized,
    salt,
    settings.keyLength,
    options
  );

  return [
    'scrypt',
    settings.N,
    settings.r,
    settings.p,
    salt.toString('base64'),
    key.toString('base64')
  ].join('$');
}

// 2. Parooli kontrollimine
export async function check(password, stored) {
  try {
    return await baseCheck(String(password), stored);
  } catch {
    return false;
  }
}

// 3. Töömahuteguri mõõtmine
export async function calibrate(targetMs = 250) {
  const attempts = [];

  for (let cost = 12; cost <= 17; cost += 1) {
    const N = 2 ** cost;
    const durations = [];

    for (let i = 0; i < 3; i += 1) {
      const salt = crypto.randomBytes(DEFAULTS.saltLength);
      const start = performance.now();

      await scrypt(
        'calibration-password',
        salt,
        DEFAULTS.keyLength,
        {
          N,
          r: DEFAULTS.r,
          p: DEFAULTS.p,
          maxmem: DEFAULTS.maxmem
        }
      );

      durations.push(performance.now() - start);
    }

    durations.sort((a, b) => a - b);

    attempts.push({
      cost,
      ms: Math.round(durations[1])
    });
  }

  const suitable = attempts.filter((item) => item.ms <= targetMs);
  const selected = suitable.length
    ? suitable[suitable.length - 1]
    : attempts[0];

  return {
    cost: selected.cost,
    ms: selected.ms,
    attempts
  };
}

// 4. Sisselogimine ühtlase veateatega ja ajaga
export async function signIn(credentials, { findUser }) {
  return baseSignIn(credentials, {
    findUser,
    fakeHash: FAKE_HASH,
    sameError: SAME_ERROR
  });
}

// 5. Meelega haavatav sisselogimine
export async function signInNaive({ email, password }, { findUser }) {
  const normalizedEmail = String(email).trim().toLowerCase();
  const user = await findUser(normalizedEmail);

  if (!user) {
    return { ok: false, err: SAME_ERROR };
  }

  const matches = await check(password, user.passwordHash);

  if (!matches) {
    return { ok: false, err: SAME_ERROR };
  }

  return {
    ok: true,
    userId: user.id,
    role: user.role
  };
}

// 6. Parooli pikkuse ja lekke kontrollimine
export function checkPassword(password, { denied = [] } = {}) {
  const normalized = String(password).normalize('NFC');
  const length = Array.from(normalized).length;
  const errors = [];

  if (length < 15) {
    errors.push('Parool peab sisaldama vähemalt 15 märki.');
  }

  if (length > 128) {
    errors.push('Parool on liiga pikk.');
  }

  const deniedPasswords = denied.map((item) =>
    String(item).normalize('NFC').toLowerCase()
  );

  if (deniedPasswords.includes(normalized.toLowerCase())) {
    errors.push('Parool on teadaolevalt lekkinud.');
  }

  return {
    ok: errors.length === 0,
    errors
  };
}

// 7. Vananenud räsi tuvastamine
export function needsRehash(stored) {
  const parts = String(stored).split('$');

  if (parts.length !== 6 || parts[0] !== 'scrypt') {
    return true;
  }

  const [, N, r, p] = parts;

  return (
    Number(N) !== DEFAULTS.N ||
    Number(r) !== DEFAULTS.r ||
    Number(p) !== DEFAULTS.p
  );
}
