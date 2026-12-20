// C15 Ex5 — ETTE ANTUD migratsioonide rakendaja. Seda faili sa ei kirjuta.
//
// ★ MIKS SEE SINULE ANTAKSE. See on sinu C09 Ex1 `migrate()` sama muster:
//   versioonitabel andmebaasis, järjestatud migratsioonid, tehtu jäetakse
//   vahele. Teist korda seda kirjutada ei õpeta midagi. Sinu töö on järgmine
//   kiht: TAGASITEE, juurutuse ajal ohutu muudatus ja järjekord koodiga.
//
// ★ check-migration.js kutsub sinu deploy/migration.js-i `makeApplier`-it;
//   ehita ta selle peale ja lisa `rollback(migration)`.

export const RULES = ['failis ja hoidlas', 'järjestatud ja üks kord',
                      'olek andmebaasis kirjas'];

export const VERSION_TABLE = `CREATE TABLE IF NOT EXISTS schema_version (
  number INT UNSIGNED PRIMARY KEY,
  name VARCHAR(190) NOT NULL,
  applied_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB`;

export function makeApplier({ request, log = () => {} }) {
  return {
    async prepare() { await request(VERSION_TABLE); },
    async done() {
      const rows = await request('SELECT number FROM schema_version ORDER BY number');
      return rows.map((r) => Number(r.number));
    },
    // Teine jooks ei tee midagi: juurutus võib korduda.
    async apply(migrations) {
      await this.prepare();
      const exists = new Set(await this.done());
      const newOnes = [];
      for (const m of migrations.slice().sort((a, b) => a.number - b.number)) {
        if (exists.has(m.number)) continue;
        for (const sentence of m.up) await request(sentence);
        await request('INSERT INTO schema_version (number, name) VALUES (?, ?)',
                      [m.number, m.name]);
        newOnes.push(m.number);
        log(`rakendatud ${m.number} ${m.name}`);
      }
      return { applied: newOnes, skippedOnes: migrations.length - newOnes.length };
    },
  };
}
