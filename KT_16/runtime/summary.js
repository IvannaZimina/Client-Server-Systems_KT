
// C16 Ex6 — Taastumine ja tervik

// 1. Taasteharjutus
export function recoveryDrill({
  daysSinceLastDrill,
  measuredRtoMin,
  allowedRtoMin,
  backupAgeHours,
}) {
  const findings = [];

  if (daysSinceLastDrill > 90) {
    findings.push(
      'Üle 90 päeva proovimata varukoopia EI OLE varukoopia.'
    );
  }

  if (measuredRtoMin > allowedRtoMin) {
    findings.push(
      `RTO: ${measuredRtoMin} min > lubatud ${allowedRtoMin} min`
    );
  }

  if (backupAgeHours > 24) {
    findings.push(
      `Varukoopia on liiga vana: ${backupAgeHours} tundi.`
    );
  }

  return {
    ok: findings.length === 0,
    findings,
  };
}

// 2. Päringu tee
export const PATH = [
  {
    step: 'DNS ja TLS',
    lecture: 'C15',
    ms: 60,
  },
  {
    step: 'Pöördproxy',
    lecture: 'C15',
    ms: 10,
  },
  {
    step: 'Marsruutimine',
    lecture: 'C03',
    ms: 5,
  },
  {
    step: 'Õiguste kontroll',
    lecture: 'C11',
    ms: 10,
  },
  {
    step: 'Valideerimine',
    lecture: 'C12',
    ms: 5,
  },
  {
    step: 'Andmebaas',
    lecture: 'C09',
    ms: 40,
  },
  {
    step: 'Vastuse koostamine',
    lecture: 'C04',
    ms: 10,
  },
  {
    step: 'Renderdus',
    lecture: 'C16',
    ms: 60,
  },
];

// 3. Aja-eelarve
export function budget() {
  const total = PATH.reduce(
    (sum, item) => sum + item.ms,
    0
  );

  const largest = PATH.reduce(
    (max, item) => item.ms > max.ms ? item : max
  );

  return {
    steps: PATH.length,
    total,
    largest: largest.step,
    largestMs: largest.ms,
  };
}

// 4. Aja-eelarve kontroll
export function fitsBudget(parts, allowedMs = 200) {
  const entries = Object.entries(parts);

  const total = entries.reduce(
    (sum, [, ms]) => sum + ms,
    0
  );

  const fits = total <= allowedMs;

  const largest = entries.reduce(
    (max, entry) =>
      entry[1] > max[1] ? entry : max,
    [null, 0]
  );

  return {
    total,
    fits,
    placeToFix: fits ? null : largest[0],
    placeMs: fits ? null : largest[1],
  };
}

// 5. Edasised arengusuunad
export const FURTHER = {
  microservices: {
    solves: 'Teenuste sõltumatu arendamine ja skaleerimine.',
    price: 'Võrgutõrked ja kõik Ex3 töökindluse probleemid.',
  },

  orm: {
    solves: 'Andmebaasi ja rakenduse objektide sidumine.',
    price: 'Varjatud SQL-päringud ja N+1 probleem.',
  },

  iac: {
    solves: 'Korratav infrastruktuuri loomine.',
    price: 'Seadistuste, oleku ja tööriistade hooldamine.',
  },

  orchestration: {
    solves: 'Konteinerite automaatne haldamine ja skaleerimine.',
    price: 'Täiendav infrastruktuur ja keerukus.',
  },

  serverless: {
    solves: 'Automaatne skaleerimine ilma serverite otsese haldamiseta.',
    price: 'Külmkäivitused ja sõltuvus teenusepakkujast.',
  },
};

// 6. Tööriista vajalikkus
export function needsTool({
  tool,
  problem = '',
}) {
  if (!Object.hasOwn(FURTHER, tool)) {
    throw new RangeError(`Tundmatu tööriist: ${tool}`);
  }

  const description = String(problem)
    .trim()
    .toLowerCase();

  const noProblem =
    description.length === 0 ||
    description === 'pole' ||
    description === 'puudub' ||
    /ei ole probleemi|pole probleemi/.test(description);

  return {
    advice: noProblem ? 'not yet' : 'consider',
    ...FURTHER[tool],
  };
}

// 7. Kursuse kokkuvõte
export const LAST_SENTENCE =
  'Kõige parem arhitektuur on see, millest sa kell kolm öösel aru saad.';
