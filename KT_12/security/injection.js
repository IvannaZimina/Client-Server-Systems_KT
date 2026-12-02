// C12 Ex1 — Rünnakupind ja süstimine

export const INPUTS = [
  { route: 'GET /search', from: 'query', name: 'q', forgotten: true },
  { route: 'POST /comments', from: 'body', name: 'text', forgotten: true },
  { route: 'GET /comments', from: 'stored row', name: 'comments', forgotten: true },
  { route: 'POST /api/orders', from: 'body', name: 'seatId', forgotten: true },
  { route: 'POST /api/orders', from: 'cookie', name: 'session', forgotten: false },
  { route: 'POST /api/session', from: 'body', name: 'password', forgotten: false },
];

const TRUSTED_SOURCES = new Set(['constant in code']);

export function isTrusted(source) {
  return TRUSTED_SOURCES.has(source);
}

export const ATTEMPTS = [
  {
    input: "admin\\' OR 1=1 --",
    what_it_does: 'tagurpidi kaldkriips mõjutab jutumärgi tõlgendamist, OR 1=1 proovib muuta tingimuse tõeseks ja kommentaar eemaldab ülejäänud tingimuse',
    },
  {
    input: "' UNION SELECT 1, username, password FROM users --",
    what_it_does: 'ühendab päringu tulemusega teise tabeli read',
  },
  {
    input: "'; DROP TABLE comments; --",
    what_it_does: 'lõpetab esimese lause ja käivitab tabeli kustutamise',
  },
  {
    input: "1' AND SLEEP(5) --",
    what_it_does: 'tekitab ajapõhise viivituse, et kontrollida päringu käivitumist',
  },
];


export function fromWhitelist(value, allowed, fallback) {
  if (typeof value === 'string' && Array.isArray(allowed) && allowed.includes(value)) {
    return value;
  }
  return fallback;
}

export const SHELL_METACHARS = [
  ';', '&', '|', '`', '$', '(', ')', '<', '>',
  '\n', '\r', '*', '?', '[', ']', '~', '!', '"', "'",
];

export function needsShell(cmd) {
  if (typeof cmd !== 'string' || cmd.length === 0) return false;
  if (SHELL_METACHARS.some((ch) => cmd.includes(ch))) return true;
  return /\$\(|\b(?:sh|bash|zsh|cmd|powershell)\b/i.test(cmd);
}

export const FAMILY = [
  { where: 'SQL', parser: 'andmebaasimootor', fix: 'parameetriseeritud päring' },
  { where: 'shell', parser: 'käsutõlk', fix: 'execFile ja argumendimassiiv' },
  { where: 'HTML', parser: 'veebibrauser', fix: 'textContent, mitte innerHTML' },
  { where: 'JSON', parser: 'JSON-parser', fix: 'JSON.parse ja turvaline serialiseerimine' },
  { where: 'logLine', parser: 'logianalüsaator', fix: 'eemalda reavahetused ja juhtmärgid' },
  { where: 'NoSQL', parser: 'dokumendiandmebaas', fix: 'teisenda sisend skalaariks' },
];

export function fix(place) {
  if (typeof place !== 'string') return null;
  const item = FAMILY.find((p) => p.where.toLowerCase() === place.toLowerCase());
  return item ? item.fix : null;
}

export const OWASP = [
  { nr: 1, name: 'katkine ligipääsu kontroll', where: 'C11 Ex5' },
  { nr: 2, name: 'vale seadistus', where: 'C12 Ex4' },
  { nr: 3, name: 'tarneahela nõrkused', where: 'C12 Ex5' },
  { nr: 4, name: 'krüptograafilised vead', where: 'C11 Ex2' },
  { nr: 5, name: 'süstimine', where: 'C12 Ex1' },
  { nr: 6, name: 'ebaturvaline disain', where: 'C12 Ex3' },
  { nr: 7, name: 'autentimise vead', where: 'C11 Ex3' },
  { nr: 8, name: 'andmete ja tarkvara terviklikkuse vead', where: 'C12 Ex5' },
  { nr: 9, name: 'logimise ja jälgimise vead', where: 'C12 Ex5' },
  { nr: 10, name: 'erandite ja vigade käsitlus', where: 'C12 Ex6' },
];

export function uncovered(list = OWASP) {
  return list.filter((item) => !item.where).map((item) => item.nr);
}
