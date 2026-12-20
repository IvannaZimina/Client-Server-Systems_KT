// ETTE ANTUD. Pisike Piletikassa, mida C15 juurutab.
//
// ★ Ta on tahtlikult väike: kogu C15 tegeleb sellega, mis juhtub rakenduse
//   ÜMBER — mitte rakenduse endaga.
import express from 'express';

export const VERSION = process.env.VERSION ?? 'v0';
const app = express();

// ★★ TERVISEKONTROLL on juurutamise vundament: ilma temata ei tea
//    koormusjaotur ega juurutaja, millal uus versioon on valmis (C16 p2).
app.get('/health', (_p, v) => v.json({
  state: 'ok', version: VERSION, env: process.env.NODE_ENV ?? 'development',
}));

app.get('/', (_p, v) => v.type('text/plain').send(`Piletikassa ${VERSION}`));

// ★ Saladust EI logita ega tagastata — kontrollime ainult, KAS ta on olemas.
app.get('/settings', (_p, v) => v.json({
  database: Boolean(process.env.DB_URL),
  secret: Boolean(process.env.SESSION_SECRET),
}));

if (process.env.NODE_ENV !== 'test') {
  const port = Number(process.env.PORT ?? 3000);
  app.listen(port, () => console.log(`kuulan pordil ${port}`));
}

export default app;
