// Ülesanne 5, punkt 1: päringule lisatakse kasutaja ka anonüümsel juhul.
// Anonüümse kasutaja väärtus on alati null.
export function readCookie(line, name) {
  if (typeof line !== 'string' || !line) {
    return null;
  }

  const prefix = `${name}=`;

  for (const part of line.split(';')) {
    const cookie = part.trim();

    if (cookie.startsWith(prefix)) {
      return cookie.slice(prefix.length);
    }
  }

  return null;
}

// Ülesanne 5, punkt 1: sessiooni põhjal leitakse kasutaja ja tema roll.
export function makeAuth({ readSession }) {
  return async function auth(p, res, next) {
    const cookieLine = p.headers?.cookie;
    const sessionId = readCookie(cookieLine, '__Host-session');

    let session = null;

    if (sessionId) {
      session = await readSession(sessionId);
    }

    p.user = session
      ? {
          id: session.userId,
          role: session.role
        }
      : null;

    return next();
  };
}

// Ülesanne 5, punktid 3–4: rollid ja nende õigused.
// Roll määrab võimalike õiguste hulga, kuid ei asenda objekti omandi kontrolli.
export const ROLES = {
  admin: [
    'event:view',
    'event:create',
    'event:update_own',
    'event:update_all',
    'user:manage'
  ],
  organizer: [
    'event:view',
    'event:create',
    'event:update_own'
  ],
  user: [
    'event:view'
  ],
  guest: []
};

// Ülesanne 5, punkt 3: tundmatu roll ei saa ühtegi õigust.
export function permissionsOf(role) {
  if (!role || !ROLES[role]) {
    return [];
  }

  return ROLES[role];
}

// Ülesanne 5, punktid 3–4: kontrollitakse ainult rolli õigusi.
export function may(user, permission) {
  if (!user) {
    return false;
  }

  return permissionsOf(user.role).includes(permission);
}

// Ülesanne 5, punkt 2: sisselogimata kasutaja saab vastuseks 401.
export function requireSignIn(p) {
  if (!p.user) {
    return {
      ok: false,
      code: 401,
      message: 'Logi sisse.'
    };
  }

  return { ok: true };
}

// Ülesanne 5, punkt 2: sisselogitud kasutaja ilma vajaliku õiguseta
// saab vastuseks 403.
export function requirePermission(p, permission) {
  const signInResult = requireSignIn(p);

  if (!signInResult.ok) {
    return signInResult;
  }

  if (!may(p.user, permission)) {
    return {
      ok: false,
      code: 403,
      message: 'Ligipääs keelatud.'
    };
  }

  return { ok: true };
}

// Ülesanne 5, punktid 3–4: kontrollitakse lisaks rollile ka objekti omanikku.
// Võõra objekti korral tagastatakse 404, mitte 403.
export function mayWithObject(user, permission, object) {
  if (!user) {
    return {
      ok: false,
      code: 401
    };
  }

  if (!object) {
    return {
      ok: false,
      code: 404
    };
  }

  if (permission === 'event:update') {
    if (may(user, 'event:update_all')) {
      return {
        ok: true,
        base: 'all'
      };
    }

    if (may(user, 'event:update_own')) {
      if (object.ownerId === user.id) {
        return {
          ok: true,
          base: 'owner'
        };
      }

      return {
        ok: false,
        code: 404
      };
    }
  }

  return {
    ok: false,
    code: 403
  };
}

// Ülesanne 5, punkt 6: avalike marsruutide nimekiri.
// Kõik marsruudid, mida nimekirjas ei ole, on vaikimisi kaitstud.
export const PUBLIC = [
  { method: 'GET', path: '/api/events' },
  { method: 'GET', path: '/api/events/:id' },
  { method: 'POST', path: '/api/auth/login' },
  { method: 'POST', path: '/api/auth/register' },
  { method: 'GET', path: '/api/health' }
];

// Ülesanne 5, punktid 6–7: marsruudi meetod ja tee peavad mõlemad klappima.
// Parameetriga :id sobib ainult üks URL-i osa.
export function isPublic(method, path) {
  return PUBLIC.some((route) => {
    if (route.method !== method) {
      return false;
    }

    const pattern = route.path
      .split('/')
      .map((part) => {
        if (part === ':id') {
          return '[^/]+';
        }

        return part.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      })
      .join('/');

    return new RegExp(`^${pattern}$`).test(path);
  });
}

// Ülesanne 5, punkt 6: kõik marsruudid on vaikimisi kaitstud.
// Ilma sisselogimiseta pääseb ligi ainult avalikule marsruudile.
export function protectedByDefault(p) {
  if (isPublic(p.method, p.path)) {
    return { ok: true };
  }

  return requireSignIn(p);
}

// Ülesanne 5, punkt 9: kasutajaliidese rollipõhine kuvamine ei ole turvakontroll.
// Tegelik ligipääsuotsus tehakse alati serveris.
export const UI_ROLE = {
  not_purpose:
    'Kasutajaliidese eesmärk on kasutajakogemus, server kontrollib ligipääsu.',
  checkResult:
    'Ligipääsu otsus tehakse serveris, mitte peidetud nupu põhjal.'
};
