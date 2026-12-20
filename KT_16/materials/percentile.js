// C16 Ex2 — ETTE ANTUD protsentiil. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 16 näitas selle nelja rea juba läbi ja
//   nende ümberkirjutamine ei õpeta midagi. Ülesande sisu on TULEMUSE
//   LUGEMINE: sama sada mõõtmist annab keskmise, p50, p95 ja p99 — ja
//   nad ei räägi sama juttu.
//
// ★ SISEND PEAB OLEMA SORDITUD. Seda ta ise ei tee: sortimine sada korda
//   ümber oleks mõõtmise ajal puhas raiskamine.
//
// ★ TASEMEST: p95 tähendab „95% päringutest oli sellest kiirem“. Kui
//   aeglasi on TÄPSELT 5%, seisab p95 veel kiires osas ja saba jääb
//   nägemata. Just see on ülesande esimene mõõtmine.

export function percentile(sorted, p) {
  if (!sorted.length) return 0;
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return Math.round(sorted[Math.min(Math.max(idx, 0), sorted.length - 1)]);
}
