
import crypto from 'node:crypto';

export const COOKIE_NAME = '__Host-session';

export const LIFETIME = Object.freeze({
  absolute: 12 * 60 * 60 * 1000,
  idle: 30 * 60 * 1000
});

export const SAMESITE = Object.freeze({
  Strict: 'SameSite=Strict',
  Lax: 'SameSite=Lax',
  None: 'SameSite=None; Secure'
});

// 1. Sessiooni ID genereerimine
export function makeId() {
  return crypto.randomBytes(32).toString('base64url');
}

// 2. Sessioonide hoidla
export function makeMemoryStore({ now = () => Date.now() } = {}) {
  const sessions = new Map();

  return {
    async make(userId, { lifetimeMs = LIFETIME.absolute, ...data } = {}) {
      const id = makeId();
      const createdAt = now();

      sessions.set(id, {
        userId,
        createdAt,
        expires: createdAt + lifetimeMs,
        lastSeen: createdAt,
        ...data
      });

      return id;
    },

    async read(id) {
      const session = sessions.get(id);

      if (!session) {
        return null;
      }

      const currentTime = now();
      const result = isValid(session, {
        now: currentTime,
        lastSeen: session.lastSeen
      });

      if (!result.valid) {
        sessions.delete(id);
        return null;
      }

      session.lastSeen = currentTime;
      return { ...session };
    },

    async remove(id) {
      return sessions.delete(id);
    },

    async deleteUser(userId) {
      let deleted = 0;

      for (const [id, session] of sessions) {
        if (session.userId === userId) {
          sessions.delete(id);
          deleted += 1;
        }
      }

      return deleted;
    },

    size() {
      return sessions.size;
    }
  };
}

// 3. Küpsise seaded
export function cookieOptions({
  lifetimeMs = LIFETIME.absolute,
  sameSite = 'Lax'
} = {}) {
  return {
    httpOnly: true,
    secure: true,
    sameSite,
    path: '/',
    maxAge: Math.floor(lifetimeMs / 1000)
  };
}

export function cookieLine(id, options = cookieOptions()) {
  const attributes = [
    `${COOKIE_NAME}=${id}`,
    'Path=/',
    `Max-Age=${options.maxAge}`,
    `SameSite=${options.sameSite}`,
    'HttpOnly',
    'Secure'
  ];

  return attributes.join('; ');
}

export function clearLine() {
  return [
    `${COOKIE_NAME}=`,
    'Path=/',
    'Max-Age=0',
    'SameSite=Lax',
    'HttpOnly',
    'Secure'
  ].join('; ');
}

// 4. SameSite kontroll
export function sameSiteFor(a, b) {
  try {
    const first = new URL(a);
    const second = new URL(b);

    if (first.protocol !== second.protocol) {
      return false;
    }

    const firstHost = first.hostname.toLowerCase();
    const secondHost = second.hostname.toLowerCase();

    if (firstHost === secondHost) {
      return true;
    }

    const firstParts = firstHost.split('.');
    const secondParts = secondHost.split('.');

    if (firstParts.length < 2 || secondParts.length < 2) {
      return false;
    }

    return firstParts.slice(-2).join('.') ===
      secondParts.slice(-2).join('.');
  } catch {
    return false;
  }
}

// 5. Sessiooni fikseerimise kaitse
export async function bindSignIn(
  store,
  oldId,
  userId,
  options = {}
) {
  if (oldId) {
    await store.remove(oldId);
  }

  return store.make(userId, options);
}

// 6. Kahe aegumise kontroll
export function isValid(
  session,
  { now = Date.now(), lastSeen = now } = {}
) {
  if (now >= session.expires) {
    return {
      valid: false,
      reason: 'absolute'
    };
  }

  if (now - lastSeen >= LIFETIME.idle) {
    return {
      valid: false,
      reason: 'idle'
    };
  }

  return {
    valid: true,
    reason: null
  };
}
