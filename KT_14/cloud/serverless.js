// C14 Ex5 — Serverita ja servaarvutus


// ============================================================
// 1. SIDUMISED
// ============================================================

// Kolm sidumise liiki
export const BINDING_KINDS = {
  trigger:
    'Päästik käivitab funktsiooni. Funktsioonil on täpselt üks päästik.',

  input:
    'Sisendsidumine loeb andmed ja annab need funktsioonile.',

  output:
    'Väljundsidumine kirjutab väärtuse, mille funktsioonist tagastad.',
};

// Sama töö käsitsi ja sidumisega
export const TWO_SHAPES = {
  byHand: [
    'Loo ühendus sisendteenusega.',
    'Loe sisendandmed.',
    'Töötle andmeid.',
    'Loo ühendus väljundteenusega.',
    'Kirjuta tulemus.',
  ],

  binding: [
    'Kirjelda sisend- ja väljundsidumised.',
    'Töötle sisend ja tagasta tulemus.',
  ],
};

/**
 * Loob sidumistega funktsiooni kohaliku mudeli.
 *
 * @param {{
 *   trigger?: string,
 *   inputs?: string[],
 *   outputs?: string[]
 * }} options
 */
export function makeFunction({
  trigger,
  inputs = [],
  outputs = [],
} = {}) {
  // Funktsioonil peab olema päästik
  if (!trigger) {
    throw new RangeError('Funktsioonil puudub päästik');
  }

  return {
    bindingCount: 1 + inputs.length + outputs.length,

    /**
     * Käivitab funktsiooni ja töötleb väljundsidumised.
     *
     * @param {any} input
     * @param {(input: any) => any} handler
     */
    async start(input, handler) {
      const result = await handler(input);
      const written = {};

      // Iga väljund saab vastava tagastatud väärtuse
      for (const output of outputs) {
        written[output] = result?.[output] ?? null;
      }

      return written;
    },
  };
}

// Sidumine ei takista korduvat töötlemist
export const BINDING_LIMIT =
  'Sidumine lihtsustab andmete lugemist ja kirjutamist, ' +
  'kuid idempotentsus on ikka sinu ülesanne.';


// ============================================================
// 2. TASUTA KVOOT JA HIND
// ============================================================

// Tarbimisplaani igakuine tasuta kvoot
export const FREE_QUOTA = {
  calls: 1_000_000,
  gbs: 400_000,
};

// Arvutusmudeli hinnad USA dollarites
export const COST = {
  perMillionCalls: 0.20,
  perGbSecond: 0.000016,
};

/**
 * Arvutab funktsiooni GB-sekundid.
 *
 * @param {{
 *   calls: number,
 *   lengthMs: number,
 *   memMb: number
 * }} options
 */
export function gbSeconds({
  calls,
  lengthMs,
  memMb,
}) {
  // Täitmisaeg ümardatakse üles 100 ms kaupa
  const billedMs =
    Math.ceil(lengthMs / 100) * 100;

  // Mälu ümardatakse üles 128 MB kaupa
  const billedMb =
    Math.ceil(memMb / 128) * 128;

  const seconds = billedMs / 1000;
  const gigabytes = billedMb / 1024;

  return calls * seconds * gigabytes;
}

/**
 * Arvutab funktsiooni igakuise maksumuse.
 *
 * @param {{
 *   calls: number,
 *   lengthMs: number,
 *   memMb: number
 * }} options
 */
export function costPerMonth({
  calls,
  lengthMs,
  memMb,
}) {
  const gbs = gbSeconds({
    calls,
    lengthMs,
    memMb,
  });

  // Tasuta kvooti ületavad kutsed
  const callsOver = Math.max(
    0,
    calls - FREE_QUOTA.calls
  );

  // Tasuta kvooti ületavad GB-sekundid
  const gbsOver = Math.max(
    0,
    gbs - FREE_QUOTA.gbs
  );

  // Kutsete ja täitmisaja maksumus
  const callsCost =
    callsOver / 1_000_000 * COST.perMillionCalls;

  const executionCost =
    gbsOver * COST.perGbSecond;

  const usd = Number(
    (callsCost + executionCost).toFixed(2)
  );

  return {
    calls,
    gbs,
    callsOver,
    gbsOver,
    freeInside: callsOver === 0 && gbsOver === 0,
    usd,
  };
}


// ============================================================
// 3. KÜLMKÄIVITUS
// ============================================================

// Külmkäivituse vähendamise võimalused
export const COLD_START_CURE = {
  always_ready:
    'Hoia vähemalt üks eksemplar valmis. See maksab kogu aeg.',

  premium:
    'Kasuta Premium-plaani ja eelsoojendatud eksemplare. ' +
    'See suurendab püsikulu.',

  keep_warm:
    'Käivita funktsiooni perioodiliselt. Lisakutsed võivad maksta, ' +
    'kuid sooja eksemplari säilimine ei ole garanteeritud.',

  smaller_bundle:
    'Väiksem pakett ja vähem sõltuvusi vähendavad käivitusaega ' +
    'ilma täiendava püsikuluta.',
};


// ============================================================
// 4. SERVAARVUTUS
// ============================================================

// Serva käitusaja omadused
export const EDGE = {
  runtime:
    'V8-isolaat kasutaja lähedal.',

  start:
    'Käivitusaeg on tavaliselt millisekundid.',

  location:
    'Kood töötab kasutajale lähedal asuvas servapunktis.',

  missing: [
    'fs ja failisüsteem',
    'toored TCP net-pesad',
    'pikad protsessorimahukad arvutused',
    'täielik Node.js keskkond',
  ],
};

// Serva andmehoidlad
export const EDGE_STORE = {
  r2:
    'Objektihoidla, mille eelis on väljundliikluse tasu puudumine.',

  d1:
    'SQLite-põhine relatsiooniline andmebaas.',

  kv:
    'Hajutatud võtme-väärtuse hoidla, mis sobib kiireks lugemiseks.',
};


// ============================================================
// 5. KÄITUSAJA VALIMINE
// ============================================================

/**
 * Valib rakendusele sobiva käitusaja.
 *
 * @param {{
 *   needsFile?: boolean,
 *   cpuMs?: number,
 *   usersWorldwide?: boolean,
 *   requestsPerSecond?: number
 * }} options
 */
export function suitableRuntime({
  needsFile = false,
  cpuMs = 0,
  usersWorldwide = false,
  requestsPerSecond = 0,
} = {}) {
  // Failisüsteemi vajav rakendus ei sobi serva
  if (needsFile) {
    return 'Node — App Service or Functions';
  }

  // Pikk protsessoritöö ei sobi serva
  if (cpuMs > 50) {
   return 'Node — App Service or Functions';
  }

  // Lühike töö üle maailma paiknevatele kasutajatele
  if (usersWorldwide) {
    return 'edge — V8 isolate near the user';
  }

  // Harva kasutatav funktsioon sobib tarbimisplaanile
  if (requestsPerSecond < 1) {
    return 'Functions on consumption plan';
  }

  // Püsiva koormusega rakendus
  return 'App Service';
}

// Serv ei muuda automaatselt andmete asukohta
export const EDGE_LIMIT =
  'Serv toob koodi kasutaja juurde, kuid andmed jäävad ' +
  'sinna, kus nad on. Andmete asukohta ja ligipääsu ' +
  'tuleb endiselt eraldi kontrollida.';