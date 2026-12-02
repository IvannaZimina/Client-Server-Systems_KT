// C13 — ETTE ANTUD üheleherakenduse ümberkirjutus. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. See on üks kanooniline seadistusrida ja loeng 13
//   näitab teda sõna-sõnalt (firebase.json, näide 11). Siin on töö tema
//   KASUTAMINE: Ex4 ekspordib ta cloud/storage.js-ist, Ex5 paneb ta
//   firebase.json-i, mille sa ehitad portide nimekirja pealt.
//
// ★★ Ilma temata annab iga otsene URL 404: Hosting otsib faili, mida ei ole.
//    Marsruudi valib kliendi kood, mitte server.

export const SPA_REWRITE = { source: '**', destination: '/index.html' };
