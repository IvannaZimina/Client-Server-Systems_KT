// C13 Ex3 — ETTE ANTUD andmekihi alus. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loengu 13 slaidid näitasid need kaks läbi: oma
//   ostude päring filtriga ja ostu lisamine. Sinu töö on järgmine kiht —
//   KUULAJA: mis teates on (muutuste arv, kas andmed tulid vahemälust) ja
//   mis juhtub, kui reegel päringu keelab.
//
// ★ check-rules.js kutsub sinu cloud/rules.js-i `makeDataLayer(db, {
//   userId })`; ehita ta selle alusele.

import { collection, query, where, addDoc, getDocs } from 'firebase/firestore';

// Päring piirab ISE: sama päring ilma filtrita ei tagasta vähem — ta kukub.
export const myOrdersQuery = (db, userId) =>
  query(collection(db, 'orders'), where('userId', '==', userId));

export function makeOrderStore(db, { userId }) {
  return {
    async myOrders() {
      const v = await getDocs(myOrdersQuery(db, userId));
      return v.docs.map((d) => ({ id: d.id, ...d.data() }));
    },
    // `userId` peab olema sama mis request.auth.uid — reegel kontrollib.
    async buy(eventId, seats) {
      const v = await addDoc(collection(db, 'orders'),
                             { userId, eventId, seats, state: 'pending' });
      return v.id;
    },
  };
}
