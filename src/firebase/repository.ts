import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  onSnapshot,
  query,
  setDoc,
  updateDoc,
  where,
  type Unsubscribe,
} from 'firebase/firestore';
import { SEED_TURMAS, SEED_UTILIZADORES, SEED_VISITAS } from '../data/seedData';
import type { AuthRole, RatingVisita, Turma, UtilizadorDoc, Visita } from '../types';
import {
  sanitizeField,
  sha256Hex,
  sortVisitasByCreatedDesc,
  validateTurmaForBlueprint,
  validateVisitaForBlueprint,
} from '../utils/visitas';
import { db, handleFirestoreError, OperationType } from './config';

let migrationPromise: Promise<void> | null = null;

const visitasListQuery = () =>
  query(collection(db, 'visitas'), where('estado', 'in', ['Pendente', 'Comprovado']));

const turmasListQuery = () =>
  query(collection(db, 'turmas'), where('id', '>=', 1));

export async function ensureMigratedFromSql(): Promise<void> {
  if (migrationPromise) return migrationPromise;

  migrationPromise = (async () => {
    // 1. Seed utilizadores (idempotent, create-only)
    for (const u of SEED_UTILIZADORES) {
      const path = `utilizadores/${u.role}`;
      try {
        const ref = doc(db, 'utilizadores', u.role);
        const snap = await getDoc(ref);
        if (!snap.exists()) {
          const passwordHash = await sha256Hex(u.password);
          const payload: UtilizadorDoc = {
            id: u.id,
            role: u.role,
            passwordHash,
          };
          await setDoc(ref, payload);
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.WRITE, path);
      }
    }

    // 2. Seed turmas if empty
    let existingTurmasCount = 0;
    try {
      const turmasSnap = await getDocs(turmasListQuery());
      existingTurmasCount = turmasSnap.size;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'turmas');
    }

    if (existingTurmasCount === 0) {
      for (const t of SEED_TURMAS) {
        const path = `turmas/${t.id}`;
        try {
          const ref = doc(db, 'turmas', String(t.id));
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, t);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
    }

    // 3. Seed visitas if empty
    let existingVisitasCount = 0;
    try {
      const visitasSnap = await getDocs(visitasListQuery());
      existingVisitasCount = visitasSnap.size;
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'visitas');
    }

    if (existingVisitasCount === 0) {
      for (const v of SEED_VISITAS) {
        const path = `visitas/${v.codigo}`;
        try {
          const ref = doc(db, 'visitas', v.codigo);
          const snap = await getDoc(ref);
          if (!snap.exists()) {
            await setDoc(ref, v);
          }
        } catch (error) {
          handleFirestoreError(error, OperationType.CREATE, path);
        }
      }
    }
  })().catch((err) => {
    migrationPromise = null;
    throw err;
  });

  return migrationPromise;
}

export async function verifyRolePassword(role: AuthRole, password: string): Promise<boolean> {
  await ensureMigratedFromSql();
  const path = `utilizadores/${role}`;
  try {
    const snap = await getDoc(doc(db, 'utilizadores', role));
    if (!snap.exists()) return false;
    const data = snap.data() as UtilizadorDoc;
    const inputHash = await sha256Hex(password);
    return data.passwordHash === inputHash;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchAllVisitas(): Promise<Visita[]> {
  try {
    const snap = await getDocs(visitasListQuery());
    const list = snap.docs.map((d) => d.data() as Visita);
    return sortVisitasByCreatedDesc(list);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'visitas');
  }
}

export function subscribeVisitas(
  onData: (visitas: Visita[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'visitas';
  return onSnapshot(
    visitasListQuery(),
    (snap) => {
      const list = snap.docs.map((d) => d.data() as Visita);
      onData(sortVisitasByCreatedDesc(list));
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function fetchVisitaByCode(codigo: string): Promise<Visita | null> {
  const clean = codigo.trim().toUpperCase();
  if (!clean) return null;
  const path = `visitas/${clean}`;
  try {
    const snap = await getDoc(doc(db, 'visitas', clean));
    if (!snap.exists()) return null;
    return snap.data() as Visita;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function createVisita(input: {
  codigo: string;
  escola: string;
  formando: string;
  turma: string;
  data: string;
  hora: string;
}): Promise<Visita> {
  const codigo = sanitizeField(input.codigo.toUpperCase(), 16);
  const nowIso = new Date().toISOString().replace('T', ' ').replace('Z', '');
  const id =
    typeof globalThis.crypto?.randomUUID === 'function'
      ? globalThis.crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(36).slice(2, 10)}`;

  const payload: Visita = {
    id: sanitizeField(id, 128),
    codigo,
    escola: sanitizeField(input.escola, 200),
    formando: sanitizeField(input.formando, 150),
    turma: sanitizeField(input.turma, 100),
    data: sanitizeField(input.data, 10),
    hora: sanitizeField(input.hora, 5),
    estado: 'Pendente',
    rating: '',
    feedback: '',
    data_av: '',
    created_at: sanitizeField(nowIso, 64),
  };

  const validationError = validateVisitaForBlueprint(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const path = `visitas/${codigo}`;
  try {
    await setDoc(doc(db, 'visitas', codigo), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function evaluateVisita(input: {
  codigo: string;
  rating: Exclude<RatingVisita, ''>;
  feedback: string;
  data_av: string;
}): Promise<void> {
  const codigo = sanitizeField(input.codigo.toUpperCase(), 16);
  const path = `visitas/${codigo}`;
  try {
    await updateDoc(doc(db, 'visitas', codigo), {
      estado: 'Comprovado',
      rating: input.rating,
      feedback: sanitizeField(input.feedback, 2000),
      data_av: sanitizeField(input.data_av, 40),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteVisita(codigo: string): Promise<void> {
  const clean = sanitizeField(codigo.toUpperCase(), 16);
  const path = `visitas/${clean}`;
  try {
    await deleteDoc(doc(db, 'visitas', clean));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchAllTurmas(): Promise<Turma[]> {
  try {
    const snap = await getDocs(turmasListQuery());
    return snap.docs
      .map((d) => d.data() as Turma)
      .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'turmas');
  }
}

export function subscribeTurmas(
  onData: (turmas: Turma[]) => void,
  onError?: (err: Error) => void
): Unsubscribe {
  const path = 'turmas';
  return onSnapshot(
    turmasListQuery(),
    (snap) => {
      const list = snap.docs
        .map((d) => d.data() as Turma)
        .sort((a, b) => a.nome.localeCompare(b.nome, 'pt'));
      onData(list);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, path);
      } catch (wrapped) {
        if (onError && wrapped instanceof Error) {
          onError(wrapped);
        }
      }
    }
  );
}

export async function createTurma(nome: string): Promise<Turma> {
  const cleanNome = sanitizeField(nome, 100);
  const id = Date.now();
  const created_at = new Date().toISOString().replace('T', ' ').replace('Z', '');
  const payload: Turma = {
    id,
    nome: cleanNome,
    created_at: sanitizeField(created_at, 64),
  };

  const validationError = validateTurmaForBlueprint(payload);
  if (validationError) {
    throw new Error(validationError);
  }

  const path = `turmas/${id}`;
  try {
    await setDoc(doc(db, 'turmas', String(id)), payload);
    return payload;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTurma(id: number): Promise<void> {
  const path = `turmas/${id}`;
  try {
    await deleteDoc(doc(db, 'turmas', String(id)));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
