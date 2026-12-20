// C16 Ex1 — ETTE ANTUD tervisekontroll. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. Loeng 14 näitas juba läbi, miks „elus“ ja
//   „valmis“ on kaks eri otspunkti. Ülesande sisu on andmebaas, mis ei
//   keeldu, vaid VAIKIB.
//
// ★ KÕIK KONTROLLID ALGAVAD KORRAGA ja vastus tuleb siis, kui viimane
//   neist on lõpetanud.
//
// ★ SÕLTUVUS on nimi ja funktsioon, mis tagastab lubaduse: täidetud
//   lubadus tähendab „ok“, tagasi lükatud „broken“.

export const HEALTH = {
  alive: { asks: 'kas protsess vastab', whenFailing: 'taaskäivita',
           content: 'ei puuduta andmebaasi' },
  ready: { asks: 'kas sõltuvused vastavad', whenFailing: 'võta liiklusest välja',
           content: 'kontrollib andmebaasi ja järjekorda' },
};

export function makeHealth({ dependencies = {} } = {}) {
  return {
    alive: () => ({ state: 'alive', uptime: Math.round(process.uptime()) }),
    async ready() {
      const rows = await Promise.all(Object.entries(dependencies).map(
        async ([name, check]) => [name, await check().then(() => 'ok', () => 'broken')]));
      const all = rows.every(([, state]) => state === 'ok');
      return { state: all ? 'ready' : 'not ready',
               dependencies: Object.fromEntries(rows), code: all ? 200 : 503 };
    },
  };
}

// Sama ajalõpp, mida sa mõõtsid C05-s: esimene lõpetanu võidab.
export function withTimeout(promise, ms) {
  return Promise.race([promise, new Promise((_, reject) => {
    setTimeout(() => reject(new Error(`Ajalõpp ${ms} ms`)), ms);
  })]);
}
