// C12 Ex4 — ETTE ANTUD päisetabel. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 12 loetleb need kuus päist tabelis koos
//   põhjendustega. Nende ümberkirjutamine ei ole hindamise väärt — sinu töö
//   on nende KASUTAMINE: pane nad peale, mõõda ära, mis ilma nendeta juhtub,
//   ja ütle, mis on PUUDU ja mis LIIGA.
//
// ★ VÄÄRTUS ON SIIN KIRJELDUS, mitte päise sisu. Selle tabeli töö on
//   auditeerimine („mis peab olema“), mitte seadistamine („mis väärtusega“).
//   Seadistamise väärtused on loengu tabelis — vaata nad sealt.

export const HEADERS = {
  'Content-Security-Policy': 'mida tohib laadida ja käivitada (Ex2)',
  'Strict-Transport-Security': 'ainult HTTPS, ka siis kui kasutaja kirjutab http',
  'X-Content-Type-Options': 'ära arva sisutüüpi ise',
  'Referrer-Policy': 'kui palju aadressist läheb võõrale saidile',
  'Permissions-Policy': 'kaamera, mikrofon, asukoht — vaikimisi VÄLJAS',
  'X-Frame-Options': 'võõras leht ei pane sind raami (clickjacking)',
};

// Need EI TOHI vastuses olla: nad ütlevad ründajale, mida sa jooksutad.
export const REMOVE = ['X-Powered-By', 'Server'];
