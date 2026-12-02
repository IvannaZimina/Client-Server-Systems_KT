// C13 — ETTE ANTUD vahemälupäis. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Cache-Control päise ehitamise kirjutasid sa
//   juba C04 Ex5-s (neli laadi, tundmatu laad viskab RangeError-i). Sama
//   reeglistik teist korda ei õpeta midagi. Siin on töö HOIDLA REEGLID ja üleslaadimine.
//
// ★ RÄSI NIMES ON KOGU MÕTE. Kui failinimi sisaldab sisu räsi, siis UUS
//   sisu = UUS NIMI, ja vana faili tohib hoida aasta. Räsita nime peal
//   oleks sama päis viga: kasutaja näeks vana sisu aasta aega.

export function cacheHeader(fileName) {
  if (/\.[0-9a-f]{8,}\.(js|css|png|jpg|webp|woff2)$/i.test(fileName)) {
    return 'public, max-age=31536000, immutable';
  }
  if (fileName.endsWith('.html')) return 'no-cache';
  return 'public, max-age=3600';
}
