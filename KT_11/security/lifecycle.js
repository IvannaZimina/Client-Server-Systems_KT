
import crypto from 'node:crypto';
import { makeStore, makeToken } from './passwordless.js';

// 1. Parooli vahetus ja teiste sessioonide lõpetamine.
export async function changePassword(
  { userId, oldPassword, newPassword, sessionId },
  helpers
) {
  const user = await helpers.findUser(userId);

  if (!user) {
    return { code: 404, ok: false };
  }

  const passwordMatches = await helpers.checkPassword(
    oldPassword,
    user.passwordHash
  );

  if (!passwordMatches) {
    return { code: 403, ok: false };
  }

  const newHash = await helpers.hash(newPassword);
  await helpers.storeHash(userId, newHash);

  const killedSessions = await helpers.clearUserSessions(userId, sessionId);
  const newSessionId = await helpers.make(userId);

  return {
    ok: true,
    newSessionId,
    killedSessions
  };
}

// 2. Konto taastamine Ex4 ühekordsete märkide hoidla abil.
export const RESET_LIFETIME_MS = 10 * 60 * 1000;

export const RESET_RESPONSE =
  'Kui konto on olemas, saadetakse taastamise juhised e-posti aadressile.';

export function makeReset({
  now = () => Date.now(),
  makeStore: createStore = makeStore
} = {}) {
  const store = createStore({ now });
  const records = new Map();

  function ask(userId) {
    const { token, hash } = makeToken();

    store.save(hash, userId);

    records.set(token, {
      userId,
      expiresAt: now() + RESET_LIFETIME_MS,
      used: false,
      revoked: false
    });

    return token;
  }

  function redeem(token) {
    const record = records.get(token);

    if (!record) {
      return store.redeem(token);
    }

    if (record.revoked) {
      return { ok: false, reason: 'revoked' };
    }

    if (record.used) {
      return { ok: false, reason: 'already used' };
    }

    if (now() >= record.expiresAt) {
      return { ok: false, reason: 'expired' };
    }

    const result = store.redeem(token);

    if (!result.ok) {
      return result;
    }

    record.used = true;

    return {
      ok: true,
      userId: result.email
    };
  }

  function revokeOld(userId) {
    let count = 0;

    for (const record of records.values()) {
      if (
        record.userId === userId &&
        !record.used &&
        !record.revoked &&
        now() < record.expiresAt
      ) {
        record.revoked = true;
        count += 1;
      }
    }

    return count;
  }

  return { ask, redeem, revokeOld };
}

// 3. TOTP-koodi loomine: 30-sekundiline ajavahemik ja kuus numbrit.
export function totp(secret, { at = Date.now() } = {}) {
  const counter = Math.floor(at / 30_000);
  const buffer = Buffer.alloc(8);

  buffer.writeBigUInt64BE(BigInt(counter));

  const hmac = crypto
    .createHmac('sha1', secret)
    .update(buffer)
    .digest();

  const offset = hmac[hmac.length - 1] & 0x0f;

  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  return String(binary % 1_000_000).padStart(6, '0');
}

// 4. Kontrollitakse praegust ja eelmist ajavahemikku.
export function checkTotp(secret, code, { at = Date.now() } = {}) {
  if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
    return { ok: false };
  }

  const currentCounter = Math.floor(at / 30_000);

  for (const counter of [currentCounter, currentCounter - 1]) {
    if (counter < 0) continue;

    const expected = totp(secret, {
      at: counter * 30_000
    });

    const suppliedBuffer = Buffer.from(code);
    const expectedBuffer = Buffer.from(expected);

    if (crypto.timingSafeEqual(suppliedBuffer, expectedBuffer)) {
      return { ok: true, counter };
    }
  }

  return { ok: false };
}

// 5. Kasutatud TOTP-koodi ei saa sama kasutaja jaoks uuesti kasutada.
export function makeTotpGuard() {
  const usedCodes = new Map();

  function isUsed(userId, code) {
    return usedCodes.get(userId)?.has(code) ?? false;
  }

  function markUsed(userId, code) {
    if (!usedCodes.has(userId)) {
      usedCodes.set(userId, new Set());
    }

    usedCodes.get(userId).add(code);
  }

  return { isUsed, markUsed };
}

// 6. Sisselogimise olek küsitakse serverilt, HttpOnly-küpsis jääb kliendile nähtamatuks.
export const STATE_PATH = 'GET /api/me';

export function isSafePath(path) {
  if (typeof path !== 'string' || path.length === 0) {
    return false;
  }

  if (!path.startsWith('/') || path.startsWith('//')) {
    return false;
  }

  if (path.includes('\\')) {
    return false;
  }

  if (/[\u0000-\u001f\u007f]/.test(path)) {
    return false;
  }

  return true;
}

export function redirectTarget({ signedIn, triedFrom = '/' }) {
  const safeTarget = isSafePath(triedFrom) ? triedFrom : '/';

  if (signedIn) {
    return safeTarget;
  }

  return `/login?next=${encodeURIComponent(safeTarget)}`;
}

// 7. Konto kustutamise plaan: sessioonid eemaldatakse esimesena.
export function deletionPlan({ hasOrders }) {
  const steps = [
    'Kustuta kõik kasutaja sessioonid'
  ];

  if (hasOrders) {
    steps.push('anonümiseeri ostude isikuandmed, kuid jäta tehingu summa alles');
    steps.push('Kustuta konto muud isikuandmed');
  } else {
    steps.push('Kustuta kõik konto isikuandmed');
  }

  return {
    steps,
    canFullyDelete: !hasOrders
  };
}
