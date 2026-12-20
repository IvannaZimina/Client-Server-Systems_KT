
// C15 Ex5 — Migratsioonid ja tagasipööramine

import {
    makeApplier as makeBaseApplier
} from '../materials/applier.js';

// Migratsioonide rakendaja koos tagasipööramisega
export function makeApplier({ request, log = () => {} }) {
    const applier = makeBaseApplier({ request, log });

    applier.rollback = async function (migration) {
        if (!Array.isArray(migration.down) || migration.down.length === 0) {
            throw new Error('Migratsioonil ei ole tagasiteed');
        }

        await this.prepare();

        const applied = await this.done();

        if (!applied.includes(migration.number)) {
            return;
        }

        if (applied.some(number => number > migration.number)) {
            throw new Error('Hilisemad migratsioonid tuleb enne tagasi pöörata');
        }

        for (const sentence of migration.down) {
            await request(sentence);
        }

        await request(
            'DELETE FROM schema_version WHERE number = ?',
            [migration.number]
        );

        log(`tagasi pööratud ${migration.number}`);
    };

    return applier;
}

// Laienda-ahenda strateegia
export const EXPAND_CONTRACT = [
    'Lisa uus veerg või tabel vana skeemi muutmata.',
    'Juuruta kood, mis toetab vana ja uut skeemi.',
    'Kanna andmed üle ning võta uus skeem kasutusele.',
    'Eemalda vana struktuur pärast vana koodi kadumist.'
];

// Skeemimuudatuse ohutuse kontroll
export function isSafeDuringDeploy(sql) {
    const reasons = [];

    if (/\bDROP\s+TABLE\b/i.test(sql)) {
        reasons.push('Vana kood võib kasutada tabelit, mida ei ole.');
    }

    if (/\bDROP\s+COLUMN\b/i.test(sql)) {
        reasons.push('Vana kood võib kasutada eemaldatud veergu.');
    }

    if (/\bRENAME\s+(COLUMN|TABLE)\b/i.test(sql)) {
        reasons.push('Ümbernimetamine katkestab vana koodi.');
    }

    if (/\b(ALTER|MODIFY|CHANGE)\s+COLUMN\b/i.test(sql)) {
        reasons.push('Olemasoleva veeru muutmine võib katkestada vana koodi.');
    }

    if (
        /\bADD\s+COLUMN\b/i.test(sql) &&
        /\bNOT\s+NULL\b/i.test(sql) &&
        !/\bDEFAULT\b/i.test(sql)
    ) {
        reasons.push('Kohustuslik veerg ilma vaikeväärtuseta võib katkestada vana koodi.');
    }

    if (/\bTRUNCATE\b|\bDELETE\s+FROM\b/i.test(sql)) {
        reasons.push('Andmete eemaldamine võib põhjustada andmekadu.');
    }

    return {
        safe: reasons.length === 0,
        reasons
    };
}

// Tagasipööramise võimalikkuse määramine
export function rollbackKind(migration) {
    if (!Array.isArray(migration.down) || migration.down.length === 0) {
        return 'NONE — the only way is forward';
    }

    const destructive = migration.up.some(sql =>
        /\bDROP\s+(COLUMN|TABLE)\b|\bTRUNCATE\b|\bDELETE\s+FROM\b/i.test(sql)
    );

    if (destructive) {
        return 'PARTIAL — structure comes back, data does not';
    }

    return 'FULL';
}

// Koodi tagasipööramise piirang
export const CODE_ROLLBACK_LIMIT =
    'Koodi tagasipööramine ei tühista migratsiooni ega taasta kustutatud andmeid.';

// Migratsiooni ja uue koodi juurutamise järjekord
export function deployOrder({ migrationHasExpand }) {
    if (migrationHasExpand) {
        return ['migration', 'new code'];
    }

    return ['new code', 'migration'];
}
