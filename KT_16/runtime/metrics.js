
import { percentile } from '../materials/percentile.js';

// C16 Ex2 — Vearaportid ja mõõdikud

// 1. RED-meetod
export const RED = {
  rate: 'Päringute sagedus',
  errors: 'Vigade määr',
  duration: 'Päringute kestus',
};

export const FOUR_SIGNALS = [
  'latency',
  'traffic',
  'errors',
  'saturation',
];

// 2. Mõõdikute kogumine
export function makeMetrics() {
  const durations = [];
  let errorCount = 0;

  return {
    add({ durationMs, err = false }) {
      durations.push(durationMs);

      if (err) {
        errorCount++;
      }
    },

    summary() {
      const requests = durations.length;
      const sorted = [...durations].sort((a, b) => a - b);
      const total = durations.reduce((sum, ms) => sum + ms, 0);

      return {
        requests,
        errorCount,
        errorRatePercent: requests
          ? (errorCount / requests) * 100
          : 0,
        average: requests
          ? Math.round(total / requests)
          : 0,
        p50: percentile(sorted, 50),
        p95: percentile(sorted, 95),
        p99: percentile(sorted, 99),
        max: requests
          ? Math.round(sorted[requests - 1])
          : 0,
      };
    },
  };
}

// 3. Hoiatuse tingimused
export function shouldAlert({
  requests,
  errorRatePercent,
  p95,
}) {
  if (requests < 20) {
    return {
      warnOn: false,
      reason: `Liiga vähe päringuid (${requests}): müra, mitte signaal.`,
    };
  }

  if (errorRatePercent >= 5) {
    return {
      warnOn: true,
      reason: `Kõrge veamäär: ${errorRatePercent}%`,
    };
  }

  if (p95 >= 500) {
    return {
      warnOn: true,
      reason: `Kõrge latentsus: p95 ${p95} ms`,
    };
  }

  return {
    warnOn: false,
    reason: 'Mõõdikud on lubatud piirides.',
  };
}

// 4. Veateate sõrmejälg
export function fingerprint(err) {
  const message = String(err.message ?? '')
    .replace(/\b[0-9a-f]{8,}\b/gi, '<hash>')
    .replace(/\b\d+\b/g, '<id>');

  return JSON.stringify([
    err.name ?? 'Error',
    err.where ?? '',
    message,
  ]);
}

// 5. Lubatud kontekstiväljad
export const CONTEXT = [
  'requestId',
  'route',
  'userId',
];

export function cleanContext(context = {}) {
  return Object.fromEntries(
    Object.entries(context).filter(([key]) =>
      CONTEXT.includes(key)
    )
  );
}

// 6. Vearaportite rühmitamine
export function makeErrorReporter({
  send = console.log,
  limitPerMinute = 3,
} = {}) {
  const groups = new Map();
  let sentCount = 0;

  return {
    report(err, context = {}) {
      const key = fingerprint(err);
      const now = Date.now();

      if (!groups.has(key)) {
        groups.set(key, {
          count: 0,
          sent: 0,
          windowStart: now,
        });
      }

      const group = groups.get(key);

      group.count++;

      if (now - group.windowStart >= 60000) {
        group.windowStart = now;
        group.sent = 0;
      }

      if (group.sent >= limitPerMinute) {
        return false;
      }

      send({
        fingerprint: key,
        name: err.name ?? 'Error',
        count: group.count,
        context: cleanContext(context),
      });

      group.sent++;
      sentCount++;

      return true;
    },

    groupCount() {
      return groups.size;
    },

    sent() {
      return sentCount;
    },

    times(key) {
      return groups.get(key)?.count ?? 0;
    },
  };
}
