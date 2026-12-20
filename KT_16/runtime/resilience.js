
// C16 Ex3 — Töökindlus ja tõrgetega toimetulek

// 1. Taaskäivitamise põhimõte
export const RESTART = {
  rule: 'Taaskäivitus ei paranda viga, vaid ostab aega.',
};

// 2. Järkjärguline seiskamine
export function makeShutdown({
  server,
  closeDependencies,
  limitMs = 3000,
  exit = () => {},
}) {
  const pending = new Set();
  let closing = false;

  return {
    started(id) {
      pending.add(id);
    },

    finished(id) {
      pending.delete(id);
    },

    pendingCount() {
      return pending.size;
    },

    async middleware(req, res, next) {
      if (closing) {
        res.statusCode = 503;
        res.setHeader('Connection', 'close');
        res.end('Server seiskub');
        return;
      }

      return next();
    },

    async close() {
      if (closing) {
        return { already: true };
      }

      closing = true;
      const start = performance.now();

      // Uute ühenduste vastuvõtmise lõpetamine
      server.close();

      // Pooleliolevate päringute ootamine
      while (pending.size > 0) {
        const remaining =
          limitMs - (performance.now() - start);

        if (remaining <= 0) {
          break;
        }

        await new Promise((resolve) =>
          setTimeout(resolve, Math.min(10, remaining))
        );
      }

      const result = {
        waitedMs: Math.round(performance.now() - start),
        pendingLeft: pending.size,
      };

      // Ülempiiri ületanud ühenduste sulgemine
      if (result.pendingLeft > 0) {
        server.closeAllConnections?.();
      }

      // Sõltuvuste sulgemine
      await closeDependencies();

      exit(result.pendingLeft > 0 ? 1 : 0);

      return result;
    },
  };
}

// 3. Kaitselüliti
export function makeCircuitBreaker({
  threshold = 3,
  openMs = 500,
} = {}) {
  let failures = 0;
  let mode = 'closed';
  let openedAt = 0;
  let probing = false;

  function state() {
    if (
      mode === 'open' &&
      Date.now() - openedAt >= openMs
    ) {
      mode = 'half-open';
    }

    return mode;
  }

  return {
    state,

    async call(operation) {
      const current = state();

      if (
        current === 'open' ||
        (current === 'half-open' && probing)
      ) {
        const error = new Error('Kaitselüliti on avatud');
        error.code = 'OPEN';
        throw error;
      }

      if (current === 'half-open') {
        probing = true;
      }

      try {
        const result = await operation();

        failures = 0;
        mode = 'closed';

        return result;
      } catch (error) {
        failures++;

        if (
          current === 'half-open' ||
          failures >= threshold
        ) {
          mode = 'open';
          openedAt = Date.now();
        }

        throw error;
      } finally {
        if (current === 'half-open') {
          probing = false;
        }
      }
    },
  };
}

// 4. Osaline töö
export function partiallyWorking(parts) {
  const entries = Object.entries(parts);

  const missing = entries
    .filter(([, value]) => value == null)
    .map(([name]) => name);

  return {
    shown: entries.length > missing.length,
    missing,
  };
}
