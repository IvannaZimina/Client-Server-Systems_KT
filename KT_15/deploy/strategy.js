// C15 Ex2 — Strateegiad ja Git-põhine juurutus

export const WAYS = {
    byHand: {
        repeatable: false,
        back: 'Eelmiste failide taastamine',
        risk: 'Poolik üleslaadimine'
    },
    git: {
        repeatable: true,
        back: 'Eelmise kommiti väljavõte',
        risk: 'Ehitus serveris'
    },
    container: {
        repeatable: true,
        back: 'Eelmine SILT',
        risk: 'Vigane kujutis'
    }
};

export const INTERIM_TRAP =
    'Poolik üleslaadimine tekitab segu vanast ja uuest versioonist.';

// Katkisest versioonist mõjutatud kasutajate arv
export function release({
    userCount,
    strategy,
    detectedAt = 1,
    totalTime = 10,
    canaryPercent = 5
}) {
    let fraction;

    switch (strategy) {
        case 'big bang':
            fraction = 1;
            break;

        case 'blue-green':
            fraction = detectedAt / totalTime;
            break;

        case 'canary':
            fraction = canaryPercent / 100;
            break;

        default:
            throw new RangeError(`Tundmatu strateegia: ${strategy}`);
    }

    fraction = Math.max(0, Math.min(1, fraction));

    return {
        touched: Math.round(userCount * fraction),
        share: fraction * 100
    };
}

export const BLUE_GREEN_COST =
    'Kaks keskkonda korraga tähendab kahekordset arvet.';

// Git-põhise juurutamise sammud
export const GIT_STEPS = [
    'Loo paljas Git-hoidla serveris.',
    'Lisa server kohalikule hoidlale remote-ina.',
    'Tee kohalik kommit.',
    'Pushi muudatused serverisse.',
    'Juuruta checkout --work-tree abil.'
];

export const GIT_LIMIT =
    'Ehitus toimub SERVERIS, kus keskkond võib erineda kohalikust masinast.';

// Harupõhine töövoog
export const BRANCH_STEPS = [
    'Loo uus haru.',
    'Tee kommit ja pushi haru.',
    'Käivita CI kontrollid.',
    'Ühenda haru main-haruga pärast edukat kontrolli.',
    'Juuruta main-haru.'
];

export const TAG_PROMISE =
    'Väljalaske SILT on MUUTUMATU viide kindlale kommitile, main-haru liigub edasi.';

// Juurutamise takistuste kontroll
export function isDeployable({
    committed,
    remoteBranchExists,
    lockFile,
    testsGreen
}) {
    const obstacles = [];

    if (!committed) {
        obstacles.push('Muudatused on kommitimata');
    }

    if (!remoteBranchExists) {
        obstacles.push('Kaugharu puudub');
    }

    if (!lockFile) {
        obstacles.push('package-lock.json puudub');
    }

    if (!testsGreen) {
        obstacles.push('Testid on punased');
    }

    return {
        deployable: obstacles.length === 0,
        obstacles
    };
}

// Tasuta majutuse külmkäivitus
export const DOWNTIME_EFFECT = {
    free: 'Tasuta majutus magab pärast kasutuseta perioodi.',
    effect: 'Esimene päring võib külmkäivituse tõttu olla aeglasem.',
    what_not: 'Pidev pingimine on kvoodi raiskamine, mitte tegelik lahendus.'
};