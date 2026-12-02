// C12 Ex5 — ETTE ANTUD sõltuvuste tabelid. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Versioonivahemikud, `npm install` ja `npm ci`
//   vahe ning Node-i sisseehitatud tööriistad on loengu 6 sisu. Nende
//   ümberkirjutamine ei ole hindamise väärt — sinu töö on audit, tarneahela
//   hindaja, logi puhastaja ja AI-koodi ülevaatus.

export const RANGE = {
  '^5.2.1': 'kuni 6.0.0 — uued funktsioonid tulevad ISE',
  '~5.2.1': 'kuni 5.3.0 — ainult parandused',
  '5.2.1': 'täpselt see',
  '*': 'ükskõik mis — MITTE KUNAGI',
};

export const INSTALL = {
  inDev: 'npm install — tohib lukustusfaili uuendada',
  inBuild: 'npm ci — NÕUAB lukustusfaili ja EI muuda teda',
};

// Pakett, mida ei ole, on rünnakupind, mida ei ole.
export const BUILT_IN = {
  'node --test': 'test-teegi asemel',
  'node --watch': 'nodemoni asemel',
  'node --env-file': 'dotenv-i asemel',
  'node:crypto': 'bcrypt / jsonwebtoken asemel (C11)',
  'fetch': 'axiose asemel',
};
