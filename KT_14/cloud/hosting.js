
// C14 Ex3 — Majutus ja andmebaas pilves

export { readSettings } from '../materials/settings.js';


// ============================================================
// 1. RAKENDUSE SEADED
// ============================================================

// Kolm seadete allikat, üks lugemise viis
export const SETTINGS_PLACE = {
  local:
    'Kohalikus keskkonnas loetakse seaded .env failist.',

  cloud:
    'Azure App Service loeb seaded rakenduse konfiguratsioonist.',

  secret:
    'Saladused hoitakse Key Vaultis ja kasutatakse KeyVault viiteid.',

  access:
    'Kõigis keskkondades loeb rakendus seadeid process.env kaudu.',
};


// ============================================================
// 2. JUURUTUSPESAD
// ============================================================

// Tootmis- ja testkeskkonna eraldamine
export const SLOTS = {
  production:
    'Tootmispesas töötab kasutajatele mõeldud rakendus.',

  staging:
    'Lavastuspesas kontrollitakse uut versiooni enne tootmisse viimist.',

  swap:
    'Vahetus liigutab rakenduse versiooni ja mittekleepuvad seaded.',

  rollback:
    'Vana versiooni taastamiseks tehakse teine vahetus.',

  cost:
    'Tasuta astmel juurutuspesasid EI OLE.',
};

// Need seaded jäävad alati oma pessa
export const STICKY = [
  'DB_HOST',
  'DB_NAME',
  'ENVIRONMENT',
];

/**
 * Näitab, millised seaded tootmispesas muutuksid.
 * Tegelikku pesade vahetust ei tehta.
 *
 * @param {{
 *   production: Record<string, string>,
 *   staging: Record<string, string>
 * }} slots
 * @param {string[]} sticky
 */
export function swapPreview(
  { production, staging },
  sticky = STICKY
) {
  const stickySettings = new Set(sticky);

  // Mõlema pesa seadete võtmed
  const keys = new Set([
    ...Object.keys(production),
    ...Object.keys(staging),
  ]);

  const changes = [];

  for (const setting of keys) {
    // Kleepuvad seaded ei liigu
    if (stickySettings.has(setting)) {
      continue;
    }

    const from = production[setting];
    const to = staging[setting];

    // Võrdsed väärtused ei ole muutus
    if (from === to) {
      continue;
    }

    changes.push({
      setting,
      from,
      to,
    });
  }

  return changes;
}


// ============================================================
// 3. IP-AADRESSIDE KONTROLL
// ============================================================

/**
 * Teisendab IPv4-aadressi arvuks.
 *
 * @param {string} ip
 * @returns {number}
 */
export function ipToNumber(ip) {
  if (typeof ip !== 'string') {
    throw new RangeError('Vigane IP-aadress');
  }

  const parts = ip.split('.');

  // IPv4-aadress koosneb neljast osast
  if (parts.length !== 4) {
    throw new RangeError(`Vigane IP-aadress: ${ip}`);
  }

  let result = 0;

  for (const part of parts) {
    // Lubatud on ainult numbrid
    if (!/^\d{1,3}$/.test(part)) {
      throw new RangeError(`Vigane IP-aadress: ${ip}`);
    }

    const value = Number(part);

    // Iga osa peab jääma vahemikku 0–255
    if (value < 0 || value > 255) {
      throw new RangeError(`Vigane IP-aadress: ${ip}`);
    }

    result = result * 256 + value;
  }

  return result;
}


// ============================================================
// 4. TULEMÜÜRI REEGLID
// ============================================================

/**
 * Kontrollib, kas IP-aadress kuulub lubatud vahemikku.
 *
 * @param {string} ip
 * @param {{
 *   name: string,
 *   from: string,
 *   end: string
 * }[]} rules
 */
export function ipAllowed(ip, rules) {
  const address = ipToNumber(ip);

  for (const rule of rules) {
    const from = ipToNumber(rule.from);
    const end = ipToNumber(rule.end);

    // Vahemiku algus ei tohi olla lõpust suurem
    if (from > end) {
      throw new RangeError(
        `Vigane IP-vahemik: ${rule.name}`
      );
    }

    // Vahemiku mõlemad piirid on lubatud
    if (address >= from && address <= end) {
      return {
        allowed: true,
        rule: rule.name,
      };
    }
  }

  // Vaikimisi on ligipääs keelatud
  return {
    allowed: false,
    rule: null,
  };
}

// Azure'i teenuste üldise lubamise oht
export const AZURE_RULE_TRAP =
  'Reegel „luba Azure’i teenused“ lubab ühendust ka ' +
  'teiste tellimuste kaudu: kõik Azure kliendid, ' +
  'mitte ainult enda rakendus.';

// Privaatne ühendus andmebaasiga
export const REAL_FIX =
  'Kasutatakse privaatset otspunkti (Private Endpoint) ' +
  'ja avalik ligipääs keelatakse. ' +
  'Andmebaas ei ole avalikus võrgus.';


// ============================================================
// 5. VARUNDAMINE JA TAASTAMINE
// ============================================================

export const BACKUP = {
  automatic:
    'Azure teeb andmebaasist automaatseid varukoopiaid.',

  retention:
    'Varukoopiaid säilitatakse vastavalt teenuse seadistusele.',

  pointInTime:
    'Andmebaasi saab taastada valitud ajahetke seisuga.',

  whereTo:
    'Taastamine loob UUE serveri ega kirjuta vana serverit üle.',

  original:
    'Algne andmebaas jääb taastamise ajal puutumata.',

  local:
    'Kohalikus MySQL-is tehakse mysqldump ja taastatakse tõmmis uude andmebaasi.',

  verify:
    'Pärast taastamist võrreldakse algse ja taastatud andmebaasi ridade arvu.',
};
