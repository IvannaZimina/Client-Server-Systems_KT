
// C14 Ex2 — Konto, ressursirühmad ja CLI


// ============================================================
// 1. AZURE FOR STUDENTS
// ============================================================

// Tudengikonto tingimused
export const STUDENT_ACCOUNT = {
  credit: '100 USD krediiti 12 kuuks.',

  card: 'Pangakaarti EI OLE vaja.',

  atEnd:
    'Krediidi lõppedes tasulised teenused PEATUVAD, ' +
    'kui kasutaja ei lähe üle tasulisele tellimusele.',

  free_tiers: [
    'Azure App Service Free',
    'Azure Functions tasuta kvoot',
    'Azure Blob Storage tasuta kvoot',
    'Azure SQL Database tasuta pakkumine',
  ],
};


// ============================================================
// 2. RESSURSIRÜHMAD
// ============================================================

export const GROUP = {
  purpose:
    'Ressursirühm on ressursside haldamise ja KUSTUTAMISE ühik.',

  region:
    'Ressursirühma piirkond määrab METAANDMETE asukoha, ' +
    'mitte kõigi ressursside asukoha.',

  rule:
    'üks katsetus, üks rühm',
};

/**
 * Loob ressursirühma kohaliku mudeli.
 *
 * @param {{ name: string }[]} resources
 */
export function makeGroup(resources) {
  const alive = new Set(
    resources.map((resource) => resource.name)
  );

  return {
    /**
     * Kustutab ressursid ükshaaval.
     *
     * @param {string[]} names
     */
    deleteOneByOne(names) {
      for (const name of names) {
        alive.delete(name);
      }

      return [...alive];
    },

    // Kustutab kõik rühma ressursid
    deleteGroup() {
      alive.clear();

      return [...alive];
    },

    // Tagastab allesjäänud ressursside arvu
    aliveCount() {
      return alive.size;
    },
  };
}


// ============================================================
// 3. RESSURSSIDE NIMEREEGLID
// ============================================================

export const NAME_RULES = {
  storageAccount: {
    min: 3,
    max: 24,
    pattern: /^[a-z0-9]+$/,
    global: true,
    why: 'Nimi on osa avalikust domeenist.',
  },

  resourceGroup: {
    min: 1,
    max: 90,
    pattern: /^[a-zA-Z0-9_.()-]+$/,
    global: false,
    why: 'Nimi peab olema unikaalne tellimuse sees.',
  },

  webApp: {
    min: 2,
    max: 60,
    pattern: /^[a-zA-Z0-9-]+$/,
    global: true,
    why: 'Nimi on osa veebirakenduse domeenist.',
  },

  keyVault: {
    min: 3,
    max: 24,
    pattern: /^[a-zA-Z0-9-]+$/,
    global: true,
    why: 'Nimi on osa võtmehoidla domeenist.',
  },
};

/**
 * Kontrollib ressursi nime vastavalt selle tüübile.
 *
 * @param {string} type
 * @param {string} name
 */
export function checkName(type, name) {
  if (!Object.hasOwn(NAME_RULES, type)) {
    throw new RangeError(`Tundmatu ressursitüüp: ${type}`);
  }

  const rule = NAME_RULES[type];
  const errors = [];

  // Nime pikkuse kontroll
  if (name.length < rule.min || name.length > rule.max) {
    errors.push(
      `pikkus ${name.length}, lubatud ${rule.min}-${rule.max}`
    );
  }

  // Lubatud märkide kontroll
  if (!rule.pattern.test(name)) {
    errors.push('lubamatu märk');
  }

  // Veebirakenduse nimi ei alga ega lõpe sidekriipsuga
  if (type === 'webApp') {
    if (name.startsWith('-') || name.endsWith('-')) {
      errors.push('sidekriips nime alguses või lõpus');
    }
  }

  // Ressursirühma nimi ei lõpe punktiga
  if (type === 'resourceGroup' && name.endsWith('.')) {
    errors.push('punkt nime lõpus');
  }

  // Võtmehoidla täiendavad nimereeglid
  if (type === 'keyVault') {
    if (!/^[a-zA-Z]/.test(name)) {
      errors.push('nimi peab algama tähega');
    }

    if (!/[a-zA-Z0-9]$/.test(name)) {
      errors.push('nimi peab lõppema tähe või numbriga');
    }

    if (name.includes('--')) {
      errors.push('järjestikused sidekriipsud');
    }
  }

  return {
    ok: errors.length === 0,
    errors,
  };
}


// ============================================================
// 4. GLOBAALNE UNIKAALSUS
// ============================================================

/**
 * Loob nimede registri kohaliku mudeli.
 *
 * @param {string[]} taken
 */
export function makeRegistry(taken = []) {
  const registered = new Set(
    taken.map((name) => name.toLowerCase())
  );

  return {
    /**
     * Proovib nime registreerida.
     *
     * @param {string} name
     */
    attempt(name) {
      const normalized = name.toLowerCase();

      if (registered.has(normalized)) {
        return {
          name,
          free: false,
        };
      }

      registered.add(normalized);

      return {
        name,
        free: true,
      };
    },
  };
}


// ============================================================
// 5. NIMEDE GENEREERIMINE
// ============================================================

// Piirkondade lühendid
export const ACRONYMS = {
  'north-europe': 'neu',
  'west-europe': 'weu',
  'sweden-central': 'swc',
  'east-us': 'eus',
  'southeast-asia': 'sea',
};

// Ressursitüüpide eesliited
const PREFIXES = {
  storageAccount: 'st',
  resourceGroup: 'rg',
  webApp: 'app',
  keyVault: 'kv',
};

/**
 * Genereerib ressursi nime ühise kokkuleppe järgi.
 *
 * @param {{
 *   type: string,
 *   project: string,
 *   env: string,
 *   region: string
 * }} options
 */
export function makeName({
  type,
  project,
  env,
  region,
}) {
  if (!Object.hasOwn(PREFIXES, type)) {
    throw new RangeError(`Tundmatu ressursitüüp: ${type}`);
  }

  if (!Object.hasOwn(ACRONYMS, region)) {
    throw new RangeError(`Tundmatu piirkond: ${region}`);
  }

  const parts = [
    PREFIXES[type],
    project.toLowerCase(),
    env.toLowerCase(),
    ACRONYMS[region],
  ];

  // Salvestuskonto nimes ei ole sidekriipse
  const separator = type === 'storageAccount'
    ? ''
    : '-';

  const name = parts.join(separator);

  // Genereeritud nime kontroll
  const result = checkName(type, name);

  return {
    name,
    ...result,
  };
}


// ============================================================
// 6. AZURE CLI KÄSUD
// ============================================================

/**
 * Koostab Azure CLI käsu.
 * Funktsioon ei käivita käsku.
 *
 * @param {string} action
 * @param {{
 *   group?: string,
 *   name?: string,
 *   region?: string,
 *   keys?: string[]
 * }} p
 */
export function azCmd(action, p = {}) {
  switch (action) {
    // Aktiivse tellimuse kontroll
    case 'account':
      return 'az account show --output table';

    // Ressursirühma loomine
    case 'group':
      return `az group create --name ${p.group} ` +
        `--location ${p.region}`;

    // Salvestuskonto loomine
    case 'storage':
      return `az storage account create --name ${p.name} ` +
        `--resource-group ${p.group} ` +
        `--location ${p.region} ` +
        '--sku Standard_LRS';

    // Rakenduse seadete lugemine failist
    case 'settings':
      return 'az webapp config appsettings set ' +
        `--name ${p.name} ` +
        `--resource-group ${p.group} ` +
        '--settings @secret.json';

    // Ressursirühma kustutamine
    case 'remove':
      return `az group delete --name ${p.group} --yes --no-wait`;

    default:
      throw new RangeError(`Tundmatu tegevus: ${action}`);
  }
}


// ============================================================
// 7. RESSURSSIDE KORISTAMINE
// ============================================================

// Iga katsetuse lõpus kustutatakse kogu ressursirühm
export const CLEANUP_RULE =
  'Iga katsetus lõpeb käsuga az group delete. ' +
  'Pärast kustutamist kontrollitakse, et rühma enam ei ole.';
