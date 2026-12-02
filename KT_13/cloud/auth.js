// C13 Ex2 — Autentimine ja ID-märgid

export { CLAIM_LIMITS } from '../materials/claim-limits.js';
export { ANON_PATH } from '../materials/anon-path.js';

// Lubatud globaalsed rollid
const ALLOWED_ROLES = new Set(['user', 'admin']);

// Autentimise vahevara
export function makeAuth({
  adminAuth,
  checkRevoked = false,
}) {
  return async function auth(req, res, next) {
    // Kasutaja on alati olemas, ka ilma märgita
    req.user = null;
    req.authError = null;

    const authorization = req.headers?.authorization;

    if (!authorization) {
      return next();
    }

    // Bearer-märgi kontroll
    const match = /^Bearer\s+(\S+)$/i.exec(authorization);

    if (!match) {
      req.authError = 'Vigane Authorization päis';
      return next();
    }

    try {
      const token = match[1];

      // ID-märgi kontroll Admin SDK-ga
      const decoded = await adminAuth.verifyIdToken(
        token,
        checkRevoked
      );

      // Kasutaja andmed loetakse kontrollitud märgist
      req.user = {
        id: decoded.uid,
        email: decoded.email ?? null,
        role: decoded.role ?? 'user',
        provider: decoded.firebase?.sign_in_provider ?? null,
        emailVerified: decoded.email_verified === true,
      };
    } catch (error) {
      req.user = null;
      req.authError =
        error instanceof Error
          ? error.message
          : String(error);
    }

    return next();
  };
}

// Kasutaja rolli muutmine
export async function setRole(adminAuth, uid, role) {
  // Tundmatu globaalne roll ei ole lubatud
  if (!ALLOWED_ROLES.has(role)) {
    throw new RangeError(`Tundmatu roll: ${role}`);
  }

  // Olemasolevate kohandatud nõuete lugemine
  const user = await adminAuth.getUser(uid);

  const claims = user.customClaims ?? {};

  // Rolli muutmine teisi nõudeid kustutamata
  await adminAuth.setCustomUserClaims(uid, {
    ...claims,
    role,
  });
}

// Autentimise tugevuse kontroll
export function isStrongEnough(
  decoded,
  { requireEmailVerified = false } = {}
) {
  if (!decoded) {
    return {
      ok: false,
      reason: 'kasutaja ei ole sisse logitud',
    };
  }

  // Anonüümne kasutaja on autentitud,
  // kuid tema konto ei ole piisavalt tugev
  if (decoded.firebase?.sign_in_provider === 'anonymous') {
    return {
      ok: false,
      reason: 'anonüümne kasutaja',
    };
  }

  // Vajadusel kontrollitakse e-posti kinnitust
  if (
    requireEmailVerified &&
    decoded.email_verified !== true
  ) {
    return {
      ok: false,
      reason: 'e-post ei ole kinnitatud',
    };
  }

  return {
    ok: true,
  };
}

// Autentimise pakkujad ja nende riskid
export const PROVIDERS = {
  password: {
    binds: 'E-POSTIGA',
    risk: 'Nõrk või korduvkasutatud parool',
  },

  'google.com': {
    binds: 'GOOGLE KONTOGA',
    risk: 'Sõltuvus Google konto turvalisusest',
  },

  'github.com': {
    binds: 'GITHUB KONTOGA',
    risk: 'Sõltuvus GitHub konto turvalisusest',
  },

  phone: {
    binds: 'TELEFONINUMBRIGA',
    risk: 'SIM-kaardi ülevõtmine ja numbri kaotamine',
  },

  anonymous: {
    binds: 'SEADMEGA',
    risk: 'Seadme või kohalike andmete kaotamisel võib konto kaduda',
  },
};

// Ligipääsuõiguste kontroll
export function requireAccess(
  q,
  { role = null, requireEmailVerified = false } = {}
) {
  // Vigane märk
  if (q.authError) {
    return {
      ok: false,
      code: 401,
      err: 'märk ei kehti',
    };
  }

  // Märk puudub
  if (!q.user) {
    return {
      ok: false,
      code: 401,
      err: 'kasutaja ei ole sisse logitud',
    };
  }

  // Anonüümse kasutaja kontroll
  if (q.user.provider === 'anonymous') {
    return {
      ok: false,
      code: 403,
      err: 'anonüümne kasutaja',
    };
  }

  // E-posti kinnituse kontroll
  if (
    requireEmailVerified &&
    q.user.emailVerified !== true
  ) {
    return {
      ok: false,
      code: 403,
      err: 'e-post ei ole kinnitatud',
    };
  }

  // Kasutaja rolli kontroll
  if (role !== null && q.user.role !== role) {
    return {
      ok: false,
      code: 403,
      err: 'puudub vajalik roll',
    };
  }

  return {
    ok: true,
  };
}