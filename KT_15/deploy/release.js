
// C15 Ex6 — HTTPS, pöördproxy ja väljalase

// Pöördproxy seadistuse nõuded
export const PROXY_RULES = {
    redirect: 'HTTP peab suunama HTTPS-ile.',
    host: 'Host-päise puudumine võib rikkuda hostinime tuvastamise.',
    forwardedFor: 'IP-aadressi puudumine võib rikkuda sageduspiirangu.',
    forwardedProto: 'Protokolli puudumine võib rikkuda Secure-küpsiste kasutamise.'
};

// Nginxi seadistuse kontroll
export function auditProxy(config) {
    const text = config.replace(/#.*$/gm, '');

    const blocks = [];

    for (const match of text.matchAll(/\bserver\s*\{/g)) {
        const start = match.index;
        const opening = text.indexOf('{', start);

        let depth = 1;
        let end = opening + 1;

        while (end < text.length && depth > 0) {
            if (text[end] === '{') {
                depth++;
            }

            if (text[end] === '}') {
                depth--;
            }

            end++;
        }

        blocks.push(text.slice(start, end));
    }

    const http = blocks
        .filter(block => /\blisten\s+80(?:\s[^;]*)?;/.test(block))
        .join('\n');

    const https = blocks
        .filter(block => /\blisten\s+443(?:\s[^;]*)?;/.test(block))
        .join('\n');

    const requirements = {
        redirect: /\breturn\s+301\s+https:\/\//.test(http),

        host: /proxy_set_header\s+Host\s+\$host\s*;/.test(https),

        forwardedFor:
            /proxy_set_header\s+X-Forwarded-For\s+\$(proxy_add_x_forwarded_for|remote_addr)\s*;/.test(https),

        forwardedProto:
            /proxy_set_header\s+X-Forwarded-Proto\s+\$scheme\s*;/.test(https)
    };

    const missing = Object.keys(requirements)
        .filter(key => !requirements[key]);

    return {
        ok: missing.length === 0,
        missing,
        breaks: missing.map(key => PROXY_RULES[key])
    };
}

// Pöördproxy usaldamise mõju
export const PROXY_TRAP =
    'Ilma trust proxy seadistuseta võib sageduspiirang käsitleda kõiki kasutajaid ühe IP-aadressina.';

// Rakendusele nähtav kliendi IP-aadress
export function visibleIp({
    trustProxy,
    proxyIp,
    forwardedFor
}) {
    if (!trustProxy || !forwardedFor) {
        return proxyIp;
    }

    const addresses = forwardedFor
        .split(',')
        .map(address => address.trim())
        .filter(Boolean);

    return addresses.at(-1) ?? proxyIp;
}

// Sertifikaadi kehtivuse mudel
export const CERTIFICATE = {
    validity: 90,
    renewBefore: 30,
    trial: 'certbot renew --dry-run'
};

// Sertifikaadi seisundi kontroll
export function certificateState(daysLeft) {
    if (daysLeft <= 0) {
        return {
            state: 'EXPIRED',
            action: 'Sait ei avane tavapäraselt brauseris.'
        };
    }

    if (daysLeft <= CERTIFICATE.renewBefore) {
        return {
            state: 'renew',
            action: 'Uuenda sertifikaati.'
        };
    }

    return {
        state: 'ok',
        action: 'Sertifikaat kehtib.'
    };
}

// Väljalaskekontroll
export const CHECKLIST = [
    {
        id: 'tests',
        ask: 'Kas kõik testid on edukad?',
        source: 'C15 Ex4 — CI/CD'
    },
    {
        id: 'configuration',
        ask: 'Kas keskkonnamuutujad ja saladused on seadistatud?',
        source: 'C15 Ex1 — Keskkonnad'
    },
    {
        id: 'https',
        ask: 'Kas HTTPS ja pöördproxy töötavad?',
        source: 'C15 Ex6 — HTTPS'
    },
    {
        id: 'migration',
        ask: 'Kas migratsioonid on kontrollitud?',
        source: 'C15 Ex5 — Migratsioonid'
    },
    {
        id: 'rollback',
        ask: 'Kas tagasipööramine on läbi proovitud?',
        source: 'C15 Ex2 — Strateegiad'
    },
    {
        id: 'backup',
        ask: 'Kas andmed on varukoopiast TAASTATUD?',
        source: 'Andmebaasi varundamine'
    },
    {
        id: 'monitoring',
        ask: 'Kas seire ja teavitused töötavad?',
        source: 'C15 — Väljalase'
    }
];

// Väljalaske lubamine ainult kõigi nõuete täitmisel
export function check(state) {
    const missing = CHECKLIST
        .filter(item => state[item.id] !== true)
        .map(item => item.id);

    return {
        release: missing.length === 0,
        missing
    };
}

export const LAST_QUESTION =
    'Kes saab teada, kui rakendus täna öösel kukub?';

// Kolme serveri vastutusalad
export const THREE_SERVERS = {
    webServer: [
        'security headers',
        'HTTP -> HTTPS redirect',
        'TLS termination',
        'reverse proxy'
    ],
    appServer: [
        'routes and business rules',
        'authentication',
        'application validation'
    ],
    dbServer: [
        'foreign keys and uniqueness',
        'data storage',
        'transactions'
    ]
};

// Ülesande eest vastutava serveri määramine
export function whoOwns(task) {
    for (const [server, tasks] of Object.entries(THREE_SERVERS)) {
        if (tasks.includes(task)) {
            return server;
        }
    }

    throw new RangeError(`Tundmatu ülesanne: ${task}`);
}
