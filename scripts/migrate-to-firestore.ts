import { initializeApp } from 'firebase/app';
import { deleteDoc, doc, getDoc, getFirestore, setDoc } from 'firebase/firestore';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { SEED_TURMAS, SEED_UTILIZADORES, SEED_VISITAS } from '../src/data/seedData';

const firebaseConfig = JSON.parse(
  readFileSync(new URL('../firebase-applet-config.json', import.meta.url), 'utf8')
);

const app = initializeApp(firebaseConfig);
const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);

function sha256(val: string): string {
  return createHash('sha256').update(val).digest('hex');
}

async function migrate(): Promise<void> {
  console.log(
    `Migrating SQL data to Firestore project=${firebaseConfig.projectId}, db=${firebaseConfig.firestoreDatabaseId}...`
  );

  let createdUsers = 0;
  for (const u of SEED_UTILIZADORES) {
    const ref = doc(db, 'utilizadores', u.role);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        id: u.id,
        role: u.role,
        passwordHash: sha256(u.password),
      });
      createdUsers += 1;
    }
  }

  let createdTurmas = 0;
  for (const t of SEED_TURMAS) {
    const ref = doc(db, 'turmas', String(t.id));
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, t);
      createdTurmas += 1;
    }
  }

  let createdVisitas = 0;
  let fixedVisitas = 0;
  for (const v of SEED_VISITAS) {
    const ref = doc(db, 'visitas', v.codigo);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, v);
      createdVisitas += 1;
    } else if (v.codigo === 'VIS-QDFV' && snap.data()?.data_av === '31/12/2118 23:47') {
      await deleteDoc(ref);
      await setDoc(ref, v);
      fixedVisitas += 1;
    }
  }

  console.log(
    `Migration complete: utilizadores +${createdUsers}, turmas +${createdTurmas}, visitas +${createdVisitas}, fixed ${fixedVisitas}`
  );
  process.exit(0);
}

migrate().catch((err) => {
  console.error('Migration failed:', err);
  process.exit(1);
});
