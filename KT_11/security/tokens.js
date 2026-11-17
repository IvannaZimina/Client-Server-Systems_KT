
import crypto from 'node:crypto';
import { sign as baseSign } from '../materials/token-base.js';

export const ALLOWED_ALG = 'HS256';

export const sign = baseSign;

export function verifyToken(
  token,
  secret,
  {
    now = Math.floor(Date.now() / 1000),
    issuer = 'piletikassa'
  } = {}
) {
  try {
    if (typeof token !== 'string') {
      return { ok: false, err: 'format' };
    }

    const parts = token.split('.');

    if (parts.length !== 3 || !parts[0] || !parts[1]) {
      return { ok: false, err: 'format' };
    }

    const [header64, body64, signature] = parts;

    const header = JSON.parse(
      Buffer.from(header64, 'base64url').toString('utf8')
    );

    const content = JSON.parse(
      Buffer.from(body64, 'base64url').toString('utf8')
    );

    if (
      !header ||
      typeof header !== 'object' ||
      Array.isArray(header) ||
      !content ||
      typeof content !== 'object' ||
      Array.isArray(content)
    ) {
      return { ok: false, err: 'format' };
    }

    if (header.alg !== ALLOWED_ALG) {
      return { ok: false, err: 'algorithm' };
    }

    if (!signature) {
      return { ok: false, err: 'signature' };
    }

    const unsigned = `${header64}.${body64}`;

    const expected = crypto
      .createHmac('sha256', secret)
      .update(unsigned)
      .digest();

    const received = Buffer.from(signature, 'base64url');

    if (
      received.length !== expected.length ||
      !crypto.timingSafeEqual(received, expected)
    ) {
      return { ok: false, err: 'signature' };
    }

    if (content.iss !== issuer) {
      return { ok: false, err: 'issuer' };
    }

    if (typeof content.exp !== 'number' || now >= content.exp) {
      return { ok: false, err: 'expired' };
    }

    if (
      typeof content.jti !== 'string' ||
      typeof content.iat !== 'number'
    ) {
      return { ok: false, err: 'format' };
    }

    return { ok: true, content };
  } catch {
    return { ok: false, err: 'format' };
  }
}

export function makeRevocationList({
  now = () => Math.floor(Date.now() / 1000)
} = {}) {
  const revoked = new Map();

  function revoke(content) {
    if (
      content &&
      typeof content.jti === 'string' &&
      typeof content.exp === 'number'
    ) {
      revoked.set(content.jti, content.exp);
    }
  }

  function isRevoked(jti) {
    return revoked.has(jti);
  }

  function cleanup() {
    let removed = 0;
    const currentTime = now();

    for (const [jti, exp] of revoked) {
      if (currentTime >= exp) {
        revoked.delete(jti);
        removed++;
      }
    }

    return removed;
  }

  function size() {
    return revoked.size;
  }

  return {
    revoke,
    isRevoked,
    cleanup,
    size
  };
}

export function makeRefreshChain() {
  const tokens = new Map();
  const usedTokens = new Map();
  const chains = new Map();

  function createToken(chainId) {
    const token = crypto.randomBytes(32).toString('base64url');
    tokens.set(token, chainId);
    return token;
  }

  function issue() {
    const chainId = crypto.randomBytes(16).toString('base64url');
    const token = createToken(chainId);

    chains.set(chainId, true);

    return {
      token,
      chainId
    };
  }

  function use(token) {
    const chainId = tokens.get(token);

    if (!chainId && usedTokens.has(token)) {
      const stolenChainId = usedTokens.get(token);

      chains.set(stolenChainId, false);

      for (const [activeToken, activeChainId] of tokens) {
        if (activeChainId === stolenChainId) {
          tokens.delete(activeToken);
        }
      }

      return {
        ok: false,
        reason: 'VARGUS: ahel tühistatud'
      };
    }

    if (!chainId) {
      return {
        ok: false,
        reason: 'unknown'
      };
    }

    if (!chains.get(chainId)) {
      return {
        ok: false,
        reason: 'ahel tühistatud'
      };
    }

    tokens.delete(token);
    usedTokens.set(token, chainId);

    const newToken = createToken(chainId);

    return {
      ok: true,
      token: newToken,
      chainId
    };
  }

  return {
    issue,
    use
  };
}

export const FLOW = [
  'Klient alustab sisselogimist openid ulatusega.',
  'Klient genereerib state väärtuse ja PKCE verifieri.',
  'Kasutaja suunatakse välise identiteedipakkuja juurde.',
  'Parool ei puutu meie serverit.',
  'Tagasi saadetakse autoriseerimiskood ja state.',
  'Kontrollitakse state väärtust ja PKCE verifierit.',
  'Pärast edukat autentimist luuakse MEIE oma sessioon.'
];

export function makeState() {
  return crypto.randomBytes(32).toString('base64url');
}

export function makePkce() {
  const verifier = crypto.randomBytes(32).toString('base64url');

  const challenge = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');

  return {
    verifier,
    challenge,
    method: 'S256'
  };
}

export function checkPkce(verifier, challenge) {
  if (
    typeof verifier !== 'string' ||
    typeof challenge !== 'string'
  ) {
    return false;
  }

  const calculated = crypto
    .createHash('sha256')
    .update(verifier)
    .digest('base64url');

  return calculated === challenge;
}
