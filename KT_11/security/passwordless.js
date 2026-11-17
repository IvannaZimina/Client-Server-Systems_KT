
import crypto from 'node:crypto';

// Ülesanne 4, punktid 1–4: maagilise lingi kehtivusaeg on 15 minutit.
export const LIFETIME_MS = 15 * 60 * 1000;

// Ülesanne 4, punkt 5: vastus ei avalda, kas e-posti aadress on registreeritud.
export const SEND_RESPONSE =
  'Kui aadress on registreeritud, saadetakse sellele sisselogimislink.';

// Ülesanne 4, punkt 1: genereeritakse 256-bitine juhuslik ühekordne märk.
export function makeToken() {
  const token = crypto.randomBytes(32).toString('base64url');
  const hash = hashToken(token);

  return { token, hash };
}

// Ülesanne 4, punkt 2: märgi hoidmiseks arvutatakse SHA-256 räsi.
export function hashToken(token) {
  return crypto
    .createHash('sha256')
    .update(token)
    .digest('hex');
}

// Ülesanne 4, punktid 2–4: hoitakse ainult märgi räsi, e-posti aadressi,
// aegumisaega ja kasutamise olekut.
export function makeStore({
  now = () => Date.now()
} = {}) {
  const records = new Map();

  // Ülesanne 4, punkt 2: hoidlasse salvestatakse räsi, mitte algne märk.
  function save(hash, email) {
    records.set(hash, {
      email,
      expiresAt: now() + LIFETIME_MS,
      used: false
    });
  }

  // Ülesanne 4, punktid 3–4: kontrollitakse märgi olemasolu,
  // aegumist ja ühekordset kasutamist.
  function redeem(token) {
    const hash = hashToken(token);
    const record = records.get(hash);

    if (!record) {
      return { ok: false, reason: 'unknown' };
    }

    if (now() >= record.expiresAt) {
      return { ok: false, reason: 'expired' };
    }

    if (record.used) {
      return { ok: false, reason: 'already used' };
    }

    record.used = true;

    return {
      ok: true,
      email: record.email
    };
  }

  return {
    save,
    redeem
  };
}

// Ülesanne 4, punktid 6–8: genereeritakse WebAuthn-i jaoks juhuslik väljakutse.
export function makeChallenge() {
  return crypto.randomBytes(32).toString('base64url');
}

// Ülesanne 4, punktid 6 ja 8: arvutatakse domeeni rpId SHA-256 räsi.
export function rpIdHash(rpId) {
  return crypto
    .createHash('sha256')
    .update(rpId)
    .digest();
}

// Ülesanne 4, punktid 6–8: loetakse ja kontrollitakse autentija kliendiandmeid.
function parseClientData(clientDataJSON) {
  try {
    return JSON.parse(
      Buffer.from(clientDataJSON).toString('utf8')
    );
  } catch {
    return null;
  }
}

// Ülesanne 4, punkt 8: kontrollitakse päringu tüüpi, väljakutset ja lähtekohta.
function checkClientData(
  clientDataJSON,
  {
    expectedChallenge,
    expectedOrigin,
    expectedType
  }
) {
  const clientData = parseClientData(clientDataJSON);

  if (!clientData) {
    return { ok: false, err: 'clientData ei kehti' };
  }

  if (clientData.type !== expectedType) {
    return { ok: false, err: 'type ei klapi' };
  }

  if (clientData.challenge !== expectedChallenge) {
    return { ok: false, err: 'väljakutse ei klapi' };
  }

  if (
    clientData.origin !== expectedOrigin ||
    clientData.crossOrigin !== false
  ) {
    return { ok: false, err: 'lähtekoht' };
  }

  return { ok: true };
}

// Ülesanne 4, punktid 6 ja 8: kontrollitakse rpId räsi,
// kasutaja kohalolekut, kasutaja tuvastamist ja autentija loendurit.
function parseAuthData(authData, rpId) {
  if (!Buffer.isBuffer(authData) || authData.length < 37) {
    return { ok: false, err: 'authData ei kehti' };
  }

  const receivedRpIdHash = authData.subarray(0, 32);
  const expectedRpIdHash = rpIdHash(rpId);

  if (!crypto.timingSafeEqual(receivedRpIdHash, expectedRpIdHash)) {
    return { ok: false, err: 'rpId ei klapi' };
  }

  const flags = authData[32];
  const userPresent = (flags & 0x01) !== 0;
  const userVerified = (flags & 0x04) !== 0;
  const counter = authData.readUInt32BE(33);

  if (!userPresent) {
    return { ok: false, err: 'kasutaja ei olnud kohal' };
  }

  if (!userVerified) {
    return { ok: false, err: 'kasutaja ei olnud kontrollitud' };
  }

  return {
    ok: true,
    counter,
    userVerified
  };
}

// Ülesanne 4, punkt 6: kontrollitakse passkey registreerimist
// ja salvestatakse autentijalt saadud avalik võti.
export function verifyRegistration(
  registration,
  {
    expectedChallenge,
    expectedOrigin,
    rpId
  }
) {
  if (
    !registration ||
    !registration.clientDataJSON ||
    !registration.authData ||
    !registration.publicKey
  ) {
    return { ok: false, err: 'registreerimise andmed ei kehti' };
  }

  const clientResult = checkClientData(
    registration.clientDataJSON,
    {
      expectedChallenge,
      expectedOrigin,
      expectedType: 'webauthn.create'
    }
  );

  if (!clientResult.ok) {
    return clientResult;
  }

  const authResult = parseAuthData(registration.authData, rpId);

  if (!authResult.ok) {
    return authResult;
  }

  return {
    ok: true,
    publicKey: registration.publicKey,
    counter: authResult.counter,
    userVerified: authResult.userVerified
  };
}

// Ülesanne 4, punktid 7–8: kontrollitakse sisselogimise andmeid,
// P-256 avaliku võtmega allkirja ning autentija loenduri kasvu.
export function verifySignIn(
  assertion,
  {
    publicKey,
    expectedChallenge,
    expectedOrigin,
    rpId,
    storedCounter
  }
) {
  if (
    !assertion ||
    !assertion.clientDataJSON ||
    !assertion.authData ||
    !assertion.signature ||
    !publicKey
  ) {
    return { ok: false, err: 'sisselogimise andmed ei kehti' };
  }

  const clientResult = checkClientData(
    assertion.clientDataJSON,
    {
      expectedChallenge,
      expectedOrigin,
      expectedType: 'webauthn.get'
    }
  );

  if (!clientResult.ok) {
    return clientResult;
  }

  const authResult = parseAuthData(assertion.authData, rpId);

  if (!authResult.ok) {
    return authResult;
  }

  // Allkirjastatud andmed: authData ja SHA-256(clientDataJSON).
  const message = Buffer.concat([
    assertion.authData,
    crypto
      .createHash('sha256')
      .update(assertion.clientDataJSON)
      .digest()
  ]);

  // Ülesanne 4, punkt 7: kontrollitakse päris ECDSA allkirja
  // autentija registreeritud avaliku võtmega.
  let signatureValid = false;

  try {
    signatureValid = crypto.verify(
      'SHA256',
      message,
      publicKey,
      assertion.signature
    );
  } catch {
    signatureValid = false;
  }

  if (!signatureValid) {
    return { ok: false, err: 'allkiri ei klapi' };
  }

  // Ülesanne 4, punkt 8: loenduri kontroll aitab tuvastada kloonitud autentija.
  if (
    typeof storedCounter === 'number' &&
    authResult.counter <= storedCounter
  ) {
    return {
      ok: false,
      err: 'loendur ei kasvanud — võimalik kloon'
    };
  }

  return {
    ok: true,
    counter: authResult.counter,
    userVerified: authResult.userVerified
  };
}

// Ülesanne 4, punkt 9: valitakse kasutaja rolli ja seadmete arvu
// põhjal sobiv autentimisviis.
export function adviseMethod({
  role,
  devicesPerUser = 1,
  emailDependencyOk = true
} = {}) {
  if (role === 'organizer') {
    return 'passkey';
  }

  if (devicesPerUser === 1 && emailDependencyOk) {
    return 'magic_link';
  }

  return 'passkey';
}
