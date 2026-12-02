// C13 Ex2 — ETTE ANTUD anonüümse konto tee. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 13 näitas anonüümse sisselogimise ja
//   `linkWithCredential`-i: külaline saab päris uid kohe, ja sidumine annab
//   SAMA uid päris kontole. See tee Piletikassas on loengu soovitus, mitte sinu
//   otsus. Sinu töö on serveri pool: kuidas anonüümne kasutaja märgist ära
//   tunda (`isStrongEnough`) ja mida ta tohib (`requireAccess`).
//
// ★ check-auth.js võtab sinu cloud/auth.js-ist `ANON_PATH`; ekspordi ta sealt
//   edasi: `export { ANON_PATH } from './anon-path.js'`.

export const ANON_PATH = [
  'kasutaja alustab anonüümselt — broneeringu mustand töötab kohe',
  'ostu hetkel pakutakse konto loomist',
  'linkWithCredential SEOB sama uid päris kontoga',
  'ilma selleta on ostuajalugu seotud kadunud seadmega',
];
