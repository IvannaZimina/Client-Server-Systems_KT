// C15 Ex3 — Konteiner ja korratav ehitus

// Naiivne Dockerfile
export const NAIVE = `FROM node:22
WORKDIR /app
COPY . .
RUN npm install
ENV NODE_ENV=production
CMD ["node", "server.js"]
`;

// Naiivse ehituse puudused
export const NAIVE_FLAWS = [
    'Suur baaskujutis',
    'Koodi kopeerimine enne sõltuvuste paigaldamist',
    'npm install ei taga korratavat ehitust',
    'Arendussõltuvused jäävad lõppkujutisse'
];

// Mitmeastmeline Dockerfile
export const MULTISTAGE = `FROM node:22-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY server.js ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
ENV NODE_ENV=production
COPY --from=build /app/dist/server.cjs ./server.cjs
USER node
EXPOSE 3000
CMD ["node", "server.cjs"]
`;

// Dockerfile'i kihtide järjekorra kontroll
export function layerOrder(steps) {
    let codeCopied = false;

    for (const step of steps) {
        const line = step.trim();

        if (line.startsWith('FROM ')) {
            codeCopied = false;
        }

        if (
            line.startsWith('COPY ') &&
            !line.startsWith('COPY --from=') &&
            !line.startsWith('COPY package')
        ) {
            codeCopied = true;
        }

        if (
            /^RUN npm (ci|install)\b/.test(line) &&
            codeCopied
        ) {
            return {
                ok: false,
                reason: 'Koodi varajane kopeerimine tühistab vahemälu.'
            };
        }
    }

    return {
        ok: true,
        reason: null
    };
}

// Ehituse kestuse arvutamine
export function buildTime({
    installS,
    copyS,
    codeChange,
    orderOk = true
}) {
    if (!codeChange) {
        return { seconds: 0 };
    }

    return {
        seconds: orderOk
            ? copyS
            : installS + copyS
    };
}

// Ehituse kontekstist välja jäetavad failid
export const DOCKERIGNORE = [
    'node_modules',
    '.git',
    '.env',
    '*.log',
    'trial'
];

// Ehituse konteksti suuruse arvutamine
export function contextSize(files, patterns = DOCKERIGNORE) {
    let bytes = 0;
    let fileCount = 0;
    let excluded = 0;
    let savedBytes = 0;

    for (const file of files) {
        const path = file.path.replaceAll('\\', '/');

        const ignored = patterns.some(pattern => {
            if (pattern.startsWith('*.')) {
                return path.endsWith(pattern.slice(1));
            }

            return path === pattern ||
                path.startsWith(`${pattern}/`);
        });

        if (ignored) {
            excluded++;
            savedBytes += file.bytes;
        } else {
            fileCount++;
            bytes += file.bytes;
        }
    }

    return {
        bytes,
        fileCount,
        excluded,
        savedBytes
    };
}

// npm install ja npm ci võrdlus
export const CI_VS_INSTALL = {
    'npm install': {
        repeatable: false,
        lockFileRequired: false,
        modifiesLockFile: true
    },
    'npm ci': {
        repeatable: true,
        lockFileRequired: true,
        modifiesLockFile: false
    }
};

// Korratava ehituse kontroll
export function isRepeatable({ lockFileExists, cmd }) {
    if (!lockFileExists) {
        return {
            repeatable: false,
            reason: 'Ilma lukustusfailita sõltuvad versioonid juhusest.'
        };
    }

    if (cmd !== 'npm ci') {
        return {
            repeatable: false,
            reason: 'npm install võib muuta sõltuvuste versioone.'
        };
    }

    return {
        repeatable: true,
        reason: 'npm ci kasutab lukustusfailis määratud versioone.'
    };
}