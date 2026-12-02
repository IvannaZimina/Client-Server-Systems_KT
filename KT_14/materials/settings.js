// C14 Ex3 — ETTE ANTUD seadete lugeja. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Sama funktsiooni kirjutasid sa C06 Ex2-s ja
//   õpetus — „puuduv seade KUKUTAB KÄIVITUSE, mitte esimese päringu“ —
//   on seal juba õpitud. Siin on ta ÜLDISTATUD: nõutud võtmete loend tuleb
//   väljast, sest PaaS-il ei ole ühte kindlat komplekti — iga pesa ja iga
//   keskkond nõuab oma.
//
// ★ SINU TÖÖ on TEMA PEALT MÕÕTA: käivita rakendus poole seadistusega ja
//   vaata, MIS HETKEL viga tuleb. Rakendus, mis stardib poolikuna, avastab
//   vea kasutaja peal.

export function readSettings(env, required) {
  const missing = required.filter((v) => !env[v]);
  if (missing.length) {
    throw new Error(`puuduvad seaded: ${missing.join(', ')} — käivitus katkeb`);
  }
  return Object.fromEntries(required.map((v) => [v, env[v]]));
}
