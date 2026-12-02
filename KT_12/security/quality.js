// C12 Ex6 — Testimine ja koodikvaliteet

// Kolm testikihti
export const LAYERS = {
  unit: {
    gives: 'kus VIGA ON',
    not_given: 'kas osad töötavad koos',
    cost: 'väike',
  },

  integration: {
    gives: 'kas osadevaheline leping kehtib',
    not_given: 'kõigi võimalike olukordade kontrolli',
    cost: 'keskmine',
  },

  manual: {
    gives: 'kasutaja vaade ja ootamatud olukorrad',
    not_given: 'automaatset kordust',
    cost: 'suur',
  },
};

// Koodikatvus ei näita kontrolli kvaliteeti
export const COVERAGE_TRAP =
  'rida jooksis läbi != rida on kontrollitud';

// Neli liiki testjuhtumeid
export const CASES = [
  'normal',
  'boundary',
  'out of range',
  'wrong type',
];

// Testjuhtumite genereerimine
/**
 * @param {{name: string, limits?: {min?: number, max?: number}}} options
 */
export function casesFor({ name, limits = {} }) {
  const { min, max } = limits;

  const normalValue =
    typeof min === 'number' && typeof max === 'number'
      ? min + Math.floor((max - min) / 2)
      : typeof min === 'number'
        ? min + 1
        : typeof max === 'number'
          ? max - 1
          : 1;

  /** @type {{name: string, kind: string, value: number|string}[]} */
  const cases = [
    {
      name,
      kind: 'normal',
      value: normalValue,
    },
  ];

  // Alumise piiri kontroll
  if (typeof min === 'number') {
    cases.push({
      name,
      kind: 'boundary',
      value: min,
    });

    cases.push({
      name,
      kind: 'out of range',
      value: min - 1,
    });
  }

  // Ülemise piiri kontroll
  if (typeof max === 'number') {
    cases.push({
      name,
      kind: 'boundary',
      value: max,
    });

    cases.push({
      name,
      kind: 'out of range',
      value: max + 1,
    });
  }

  // Vale andmetüübi kontroll
  cases.push({
    name,
    kind: 'wrong type',
    value: 'vale tüüp',
  });

  return cases;
}

// Testi kontroll defekti süstimisega
export function injectAndCheck({
  run,
  injectDefect,
  restore,
}) {
  const before = run();

  // Test peab enne defekti süstimist töötama
  if (!before.ok) {
    return {
      ok: false,
      reason: 'Test oli juba enne süsti katki',
    };
  }

  try {
    injectDefect();

    const after = run();

    // Test ei tuvastanud süstitud defekti
    if (after.ok) {
      return {
        ok: false,
        reason: 'Test EI NÄINUD DEFEKTI',
      };
    }

    return {
      ok: true,
      reason: 'Test nägi defekti',
    };
  } finally {
    // Algse olukorra taastamine
    restore();
  }
}

// Koodikvaliteedi tööriistad
export const TOOLS = {
  formatter: {
    decides: 'koodi vormindus',
    debatable: false,
    example: 'Prettier',
  },

  linter: {
    decides: 'koodireeglid ja võimalikud vead',
    debatable: true,
    example: 'ESLint',
  },

  typeCheck: {
    decides: 'kas väärtus saab siin olla',
    debatable: false,
    example: 'TypeScript',
  },
};

// Isikuandmete kogumise vajaduse kontroll
export function isNeeded({ pick, whatFor }) {
  const purpose = String(whatFor ?? '')
    .trim()
    .toLowerCase();

  // Seadusest tulenev kohustus
  if (purpose === 'required by law') {
    return {
      needed: true,
      reason: `${pick}: seadusest tulenev kohustus`,
    };
  }

  // Makseks vajalikud andmed
  if (
    purpose === 'payment' &&
    ['name', 'amount'].includes(pick)
  ) {
    return {
      needed: true,
      reason: `${pick}: vajalik makse tegemiseks`,
    };
  }

  // Muudel juhtudel ei ole vajadus tõendatud
  return {
    needed: false,
    reason: `${pick}: andmete kogumise vajadus ei ole põhjendatud`,
  };
}

// Andmete säilitustähtajad
export const DEADLINES = {
  order_record: '7 aastat — raamatupidamise seadus',
  session_log: '90 päeva',
  web_server_log: '30 päeva',
  security_incident_log: '1 aasta',
  expired_session: '24 tundi',
};

// Aegunud kirjete leidmine
export function expired(
  entries,
  {
    now = Date.now(),
    deadlineMs,
  }
) {
  return entries.filter(
    (entry) => now - entry.created >= deadlineMs
  );
}