// C15 Ex4 — CI/CD ja saladused

import { createHash } from 'node:crypto';

// CI/CD toru sammud
export const STEPS = [
    'checkout',
    'lint',
    'tests (node --test)',
    'build',
    'audit',
    'deploy'
];

// Toru peatamine esimese ebaõnnestunud sammu korral
export function runPipeline(steps, results) {
    const ran = [];

    for (const step of steps) {
        ran.push(step);

        if (results[step] !== true) {
            return {
                succeeded: false,
                failed: step,
                ran,
                skipped: steps.length - ran.length
            };
        }
    }

    return {
        succeeded: true,
        failed: null,
        ran,
        skipped: 0
    };
}

// Juurutamise tingimused
export function doesDeploy({
    branch,
    testsGreen,
    env = 'production',
    approved = false
}) {
    if (branch !== 'main') {
        return {
            deploys: false,
            reason: 'haru ei ole main'
        };
    }

    if (!testsGreen) {
        return {
            deploys: false,
            reason: 'testid ei ole rohelised'
        };
    }

    if (!['production', 'staging'].includes(env)) {
        return {
            deploys: false,
            reason: 'tundmatu keskkond'
        };
    }

    if (env === 'production' && !approved) {
        return {
            deploys: false,
            reason: 'kinnitus puudub'
        };
    }

    return {
        deploys: true,
        reason: null
    };
}

// GitHub Actionsi töövoo nõuded
export const WORKFLOW_RULES = {
    needs: 'Juurutamine ootab ehituse ja testide lõppu.',
    if: 'Juurutamine toimub ainult main-harust.',
    environment: 'Keskkond määrab kinnitajad ja saladused.',
    secrets: 'Saladused loetakse turvalisest hoidlast.'
};

// Etteantud töövoo struktuuri kontroll
export function checkWorkflow(yaml) {
    const errors = [];

    const deployBlock =
        yaml.match(/^ {2}deploy:\s*$([\s\S]*?)(?=^ {2}[\w-]+:\s*$|$(?![\s\S]))/m)?.[1] ?? '';

    if (!/^\s+needs:\s*build\s*$/m.test(deployBlock)) {
        errors.push('needs: build puudub');
    }

    if (!/^\s+if:.*refs\/heads\/main/m.test(deployBlock)) {
        errors.push('main-haru tingimus puudub');
    }

    if (!/^\s+environment:\s*production\s*$/m.test(deployBlock)) {
        errors.push('environment: production puudub');
    }

    if (!/\$\{\{\s*secrets\.[A-Z0-9_]+\s*\}\}/.test(deployBlock)) {
        errors.push('saladuste viide puudub');
    }

    return {
        ok: errors.length === 0,
        errors
    };
}

// Funktsioonilipud
export const FLAGS = {
    new_checkout: {
        percent: 10,
        owner: 'checkout-team',
        expires: '2026-09-30'
    },
    dark_theme: {
        percent: 100,
        owner: 'ui-team',
        expires: '2026-10-10'
    },
    new_search: {
        percent: 0,
        owner: 'search-team',
        expires: '2026-12-31'
    }
};

// Sama kasutaja saab alati sama funktsioonilipu väärtuse
export function flagDecision({ flag, userId }) {
    if (!Object.hasOwn(FLAGS, flag)) {
        throw new RangeError(`Tundmatu funktsioonilipp: ${flag}`);
    }

    const percent = FLAGS[flag].percent;

    if (percent === 0) {
        return false;
    }

    if (percent === 100) {
        return true;
    }

    const hash = createHash('sha256')
        .update(`${flag}:${userId}`)
        .digest();

    const bucket = hash.readUInt32BE(0) % 100;

    return bucket < percent;
}

// Tähtaja ületanud funktsioonilipud
export function staleFlags(flags, now = new Date()) {
    return Object.entries(flags)
        .filter(([, info]) => new Date(info.expires) < now)
        .map(([name, info]) =>
            `${name}: omanik ${info.owner}, tähtaeg ${info.expires}`
        );
}

// Saladuste hoidmise viisid
export const SECRET_PLACE = {
    inRepo: {
        estimate: 'HULLEM — saladus jääb Git-ajalukku ja koopiatesse.'
    },
    asBuildArg: {
        estimate: 'VALE — ARG võib paljastada saladuse ehituse andmetes.'
    },
    asEnv: {
        estimate: 'VALE — ENV salvestatakse kujutisse.'
    },
    atRuntime: {
        estimate: 'ÕIGE — saladus antakse rakendusele käivitamisel.'
    }
};

// Võimalike saladuste leidmine Dockerfile'ist
export function secretsInDockerfile(content) {
    const found = [];

    content.split(/\r?\n/).forEach((line, index) => {
        const match = line.trim().match(
            /^(ENV|ARG)\s+([A-Z_][A-Z0-9_]*)/i
        );

        if (!match) {
            return;
        }

        const [, instruction, key] = match;

        if (/SECRET|TOKEN|PASSWORD|PASSWD|API_KEY|PRIVATE_KEY|CREDENTIAL/i.test(key)) {
            found.push({
                row: index + 1,
                instruction,
                key
            });
        }
    });

    return found;
}

// Saladuse elutsükkel
export const LIFECYCLE = [
    'loo saladus',
    'hoia turvaliselt',
    'anna rakendusele kasutamiseks',
    'vaheta regulaarselt',
    'tühista vana saladus'
];

// Tegevused saladuse lekkimise korral
export function leakSteps({ whereLeaked }) {
    const steps = ['vaheta saladus', 'tühista vana saladus'];

    if (whereLeaked === 'repo') {
        steps.push('Faili kustutamine EI aita, sest Git-ajalugu säilib');
    }

    if (whereLeaked === 'image') {
        steps.push('Eemalda lekkinud saladusega kujutis');
        steps.push('Ehita uus kujutis ilma saladuseta');
    }

    steps.push('Kontrolli võimalikke väärkasutusi');

    return steps;
}