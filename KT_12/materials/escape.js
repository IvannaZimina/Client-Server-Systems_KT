// C12 Ex2 — ETTE ANTUD HTML-i põgendaja. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 12 (slaid 13, näide 01_xss) näitas selle
//   keha läbi ja parandatud server (vulnerable-server.js) kasutab sama. Sinu
//   töö on järgmine kiht: KONTEKST. Sama väärtus vajab teksti sees ühte
//   kaitset, atribuudis teist, URL-is kolmandat ja `<script>`-i sees neljandat.
//
// ★ check-xss.js loeb KÕIKE sinu security/xss.js-ist: ekspordi sealt
//   `escapeHtml` edasi.

// Ampersand ESIMESENA, muidu põgendataks juba põgendatud märke teist korda.
export function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}
