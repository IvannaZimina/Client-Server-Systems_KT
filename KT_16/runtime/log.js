
import { withTimeout } from './health.js';

// C16 Ex1 — Avalik rakendus ja logi

// 1. Avalik rakendus
export const CHANGES = {
  users: 'Rakendusel on päris kasutajad.',
  load: 'Koormus on muutuv ja ettearvamatu.',
  faults: 'Küsimus ei ole kas, vaid millal tõrge tekib.',
  silence: 'Vaikus ei tähenda korrasolekut — keegi ei vaata.',
  evidence: 'Probleemi uurimiseks on vaja logisid ja mõõdikuid.',
};

export const HEALTH_TRAP =
  'Andmebaasi kontroll /health/alive sees võib muutuda taaskäivituste tormiks.';

// 2. Sõltuvuste ajalimiit
export function withLimit(dependencies, ms) {
  return Object.fromEntries(
    Object.entries(dependencies).map(([name, check]) => [
      name,
      () => withTimeout(Promise.resolve().then(check), ms),
    ])
  );
}

// 3. Logimise tasemed
export const LEVELS = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

export const REQUIRED_FIELDS = [
  'at',
  'level',
  'message',
  'requestId',
];

// 4. Tundlikud väljad
export const FORBIDDEN_FIELDS = [
  'password',
  'authorization',
  'card',
  'email',
  'token',
  'cookie',
  'set-cookie',
  'secret',
  'refreshToken',
];

const forbidden = new Set(
  FORBIDDEN_FIELDS.map((field) => field.toLowerCase())
);

// Tundlike väljade rekursiivne eemaldamine
function redact(value) {
  if (Array.isArray(value)) {
    return value.map(redact);
  }

  if (value !== null && typeof value === 'object') {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [
        key,
        forbidden.has(key.toLowerCase())
          ? '[eemaldatud]'
          : redact(item),
      ])
    );
  }

  return value;
}

// 5. Struktuurne logija
export function makeLogger({
  level = 'info',
  out = console.log,
  at = () => new Date(),
} = {}) {
  const minimum = LEVELS[level] ?? LEVELS.info;

  return function log(currentLevel, message, context = {}) {
    if (
      LEVELS[currentLevel] === undefined ||
      LEVELS[currentLevel] < minimum
    ) {
      return null;
    }

    const record = {
      ...redact(context),
      at: at().toISOString(),
      level: currentLevel,
      message,
      requestId: context.requestId ?? null,
    };

    out(JSON.stringify(record));

    return record;
  };
}

// 6. Sobiv logimise tase
export function adviseLevel(environment) {
  return environment === 'production' ? 'info' : 'debug';
}
