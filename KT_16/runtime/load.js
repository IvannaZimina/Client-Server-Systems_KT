
// C16 Ex5 — Andmebaas koormuse all

// 1. Skaneeritud ridade arv
export function scannedRows({
  rowCount,
  indexed = false,
}) {
  return indexed ? Math.min(rowCount, 1) : rowCount;
}

export function indexGain({ rowCount }) {
  const without = scannedRows({
    rowCount,
    indexed: false,
  });

  const withIndex = scannedRows({
    rowCount,
    indexed: true,
  });

  return {
    without,
    withIndex,
    times: without / Math.max(withIndex, 1),
  };
}

// 2. Indeksi hind
export const INDEX_COST = {
  reading: 'Indeks kiirendab filtreeritud päringuid.',
  writing: 'Indeks aeglustab INSERT, UPDATE ja DELETE operatsioone.',
  storage: 'Indeks vajab täiendavat kettaruumi.',
};

// 3. Indeksi vajadus
export function needsIndex({
  rowCount,
  requestsPerDay,
  filters,
}) {
  if (!filters) {
    return {
      needed: false,
      reason: 'selle veeru järgi ei filtreerita',
    };
  }

  if (rowCount < 1000 && requestsPerDay < 100) {
    return {
      needed: false,
      reason: 'väike tabel ja vähe päringuid',
    };
  }

  return {
    needed: true,
    reason: 'filtreeritud päringud suure koormuse korral',
  };
}

// 4. Ühenduste kogum
export function poolWaitMs({
  requests,
  poolSize,
  requestMs,
}) {
  const waves = Math.ceil(requests / poolSize);

  return {
    waves,
    totalMs: waves * requestMs,
  };
}

export const POOL_RULE =
  'Aeglase päringu korral suurem kogum viib ummiku andmebaasi.';

// 5. Kitsaskoha diagnoos
export function diagnosis({
  poolWait,
  dbTimeMs,
  cpu,
}) {
  if (poolWait >= 100 && poolWait > dbTimeMs) {
    return {
      bottleneck: 'connection pool',
      reason: 'päringud ootavad vaba ühendust',
    };
  }

  if (dbTimeMs >= 200) {
    return {
      bottleneck: 'query',
      reason: 'andmebaasi päring on aeglane',
    };
  }

  if (cpu >= 80) {
    return {
      bottleneck: 'application',
      reason: 'rakenduse protsessorikoormus on kõrge',
    };
  }

  return {
    bottleneck: 'none',
    reason: 'selget kitsaskohta ei leitud',
  };
}

// 6. N+1 päringute probleem
export function requestsTotal({
  rowCount,
  inLoop,
}) {
  return inLoop ? rowCount + 1 : 1;
}

// 7. Koormuskõvera murdepunkt
export function findBreakingPoint(measurements) {
  const sorted = [...measurements]
    .sort((a, b) => a.load - b.load);

  if (sorted.length === 0) {
    return {
      baseP95: 0,
      breakingPoint: null,
      peak: 0,
    };
  }

  const baseP95 = sorted[0].p95;

  const breaking = sorted.find(
    (point) => point.p95 >= baseP95 * 3
  );

  return {
    baseP95,
    breakingPoint: breaking?.load ?? null,
    peak: Math.max(...sorted.map((point) => point.p95)),
  };
}

// 8. Koormustesti tulemuse hindamine
export function readResult({
  p95,
  errorRatePercent,
}) {
  if (errorRatePercent >= 1) {
    return {
      state: 'FAILING',
      reason: 'veamäär on liiga kõrge',
    };
  }

  if (p95 >= 500) {
    return {
      state: 'SLOW',
      reason: 'vastuseaeg on liiga pikk',
    };
  }

  return {
    state: 'ok',
    reason: 'tulemus on lubatud piirides',
  };
}

// 9. Koormustesti levinud viga
export const LOAD_TEST_TRAP =
  'Kui kõik kasutajad küsivad sama rida, siis koormustest mõõdab vahemälu.';
