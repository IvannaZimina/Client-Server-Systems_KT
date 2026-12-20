// C15 Ex1 — Keskkonnad ja majutuse valik

export const ENVIRONMENTS = {
    development: {
        cache: 'off',
        err: 'veateade ja virn'
    },
    test: {
        cache: 'off',
        err: 'veateade ja virn'
    },
    production: {
        cache: 'on',
        err: 'ainult id, mitte virn'
    }
};

export const NODE_ENV_EFFECT = [
    'Express peidab tootmises veateate virna.',
    'Teegid saavad tootmises kasutada optimeerimist.',
    'Sama koodi käitumine sõltub keskkonnast.'
];

// Seadistuse lugemine keskkonnamuutujatest
export function readEnvConfig(env = process.env) {
    const environment = env.NODE_ENV ?? 'development';

    if (!Object.hasOwn(ENVIRONMENTS, environment)) {
        throw new RangeError(`Tundmatu keskkond: ${environment}`);
    }

    for (const key of ['DB_URL', 'SESSION_SECRET']) {
        if (typeof env[key] !== 'string' || !env[key].trim()) {
            throw new Error(`Puuduv seadistus: ${key}`);
        }
    }

    const port = Number(env.PORT ?? 3000);

    if (!Number.isInteger(port) || port < 1 || port > 65535) {
        throw new RangeError('Vigane PORT');
    }

    return {
        env: environment,
        port,
        dbUrl: env.DB_URL,
        sessionSecret: env.SESSION_SECRET,
        logLevel: env.LOG_LEVEL ?? 'info',
        ...ENVIRONMENTS[environment]
    };
}

// Vaikeväärtused on lubatud ainult mittesalajastel seadetel
export function isAllowedDefault(key) {
    return ['PORT', 'LOG_LEVEL'].includes(key);
}

// Majutusega seotud tööd
export const JOBS = [
    'application',
    'os',
    'runtime',
    'deployment',
    'network',
    'tls',
    'scaling',
    'monitoring',
    'backups'
];

export const HOSTING = {
    paas: {
        yours: ['application', 'backups']
    },
    vps: {
        yours: [...JOBS]
    },
    edge: {
        yours: ['application']
    }
};

// Kasutaja vastutusalasse jäävad tööd
export function jobsForYou(hosting) {
    if (!Object.hasOwn(HOSTING, hosting)) {
        throw new RangeError(`Tundmatu majutus: ${hosting}`);
    }

    const yours = [...HOSTING[hosting].yours];

    return {
        yours,
        jobCount: yours.length
    };
}

// Majutuse valik vastavalt vajadustele
export function adviseHosting({
    learningGoal = false,
    team = 1,
    needsFilesystem = false
} = {}) {
    if (learningGoal) {
        return 'vps';
    }

    if (needsFilesystem || team > 1) {
        return 'paas';
    }

    return 'edge';
}