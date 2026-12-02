// C13 — ETTE ANTUD. Firebase'i emulaatorid ja kaks SDK-d kõrvuti.
//
// ★★ SIIN ON KOGU C13 TÄHTSAIM ASI JUBA KOODIS: KAKS ERI SDK-d, KAKS ERI
//    TURVAMUDELIT. Neid ei saa vahetada ja nende segiajamine on turvaviga.
//
//      KLIENDI SDK (firebase/...)      jookseb BRAUSERIS, kasutaja nimel.
//                                      Teda piiravad TURVAREEGLID.
//      ADMIN SDK (firebase-admin/...)  jookseb SERVERIS, teenusekonto nimel.
//                                      Teda EI PIIRA MITTE MISKI — ta läheb
//                                      reeglitest MÖÖDA.
//
// ★ Admin SDK brauseris tähendaks, et iga kasutaja on administraator. Kliendi
//   SDK serveris tähendaks, et sinu server ei saa teha seda, mida ta peab.
//
//   npx firebase emulators:start --only auth,firestore,storage
//     --project demo-piletikassa
//
// ★ Eesliide `demo-` tagab, et ükski kutse ei lähe pilve.
import { initializeApp as clientApp, deleteApp } from 'firebase/app';
import { getAuth as clientAuth, connectAuthEmulator } from 'firebase/auth';
import { getFirestore as clientDb, connectFirestoreEmulator } from 'firebase/firestore';
import { getStorage as clientStorage, connectStorageEmulator } from 'firebase/storage';
import { initializeApp as adminApp, deleteApp as adminClose } from 'firebase-admin/app';
import { getAuth as adminAuth } from 'firebase-admin/auth';
import { getFirestore as adminDb } from 'firebase-admin/firestore';

export const PROJECT = 'demo-piletikassa';
export const AUTH_HOST = process.env.AUTH_HOST ?? '127.0.0.1:9099';
export const FS_HOST = process.env.FIRESTORE_HOST ?? '127.0.0.1:8085';
export const STORAGE_HOST = process.env.STORAGE_HOST ?? '127.0.0.1:9199';

// ★ Admin SDK leiab emulaatorid AINULT keskkonnamuutujatest. See on tahtlik:
//   nii ei saa tootmise kood kogemata emulaatorisse kirjutada.
process.env.FIRESTORE_EMULATOR_HOST ??= FS_HOST;
process.env.FIREBASE_AUTH_EMULATOR_HOST ??= AUTH_HOST;
process.env.FIREBASE_STORAGE_EMULATOR_HOST ??= STORAGE_HOST;
process.env.GCLOUD_PROJECT ??= PROJECT;

let admin = null;
export function makeAdmin(name = 'admin') {
  admin = adminApp({ projectId: PROJECT }, `${name}-${Date.now()}`);
  return { app: admin, auth: adminAuth(admin), db: adminDb(admin) };
}

const clients = [];
export function makeClient(name = 'client') {
  const r = clientApp({ projectId: PROJECT, apiKey: 'fake-api-key',
                             storageBucket: `${PROJECT}.appspot.com` },
                           `${name}-${Date.now()}-${Math.random()}`);
  const auth = clientAuth(r);
  connectAuthEmulator(auth, `http://${AUTH_HOST}`, { disableWarnings: true });
  const db = clientDb(r);
  connectFirestoreEmulator(db, ...FS_HOST.split(':').map((x, i) => (i ? Number(x) : x)));
  const storage = clientStorage(r);
  connectStorageEmulator(storage, ...STORAGE_HOST.split(':').map((x, i) => (i ? Number(x) : x)));
  clients.push(r);
  return { app: r, auth, db, storage };
}

export async function closeAll() {
  for (const r of clients.splice(0)) await deleteApp(r).catch(() => {});
  if (admin) { await adminClose(admin).catch(() => {}); admin = null; }
}

// ── PUHASTAMINE ─────────────────────────────────────────────────────────
export async function clearAll() {
  await fetch(`http://${FS_HOST}/emulator/v1/projects/${PROJECT}/databases/(default)/documents`,
              { method: 'DELETE' });
  await fetch(`http://${AUTH_HOST}/emulator/v1/projects/${PROJECT}/accounts`,
              { method: 'DELETE' });
}

// ★ REEGLID PANNAKSE EMULAATORISSE REST-i kaudu — nii saab sama jooksu
//   sees katsetada MITUT reeglikomplekti ja võrrelda neid.
export async function setRules(rules) {
  const v = await fetch(
    `http://${FS_HOST}/emulator/v1/projects/${PROJECT}:securityRules`,
    { method: 'PUT', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        rules: { files: [{ name: 'firestore.rules', content: rules }] },
      }) });
  if (!v.ok) throw new Error(`reeglite panek kukkus: ${v.status} ${await v.text()}`);
  return true;
}

export const clock = async (f) => {
  const t0 = performance.now();
  const result = await f();
  return { ms: Math.round(performance.now() - t0), result };
};
