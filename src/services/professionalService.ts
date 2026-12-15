import {
  collection,
  deleteField,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  Timestamp,
  updateDoc,
  where,
} from "firebase/firestore";
import { auth, db } from "../firebaseConfig";
import {
  approvalError,
  buildApprovalUpdate,
  buildDeactivateUpdate,
  normalizeRole,
  type ApprovalInput,
  type ProfessionalDoc,
  type ProfessionalRole,
  type ProfessionalStatus,
} from "../pages/Professionals/model";

/**
 * Profissionais do app Profissional (coleção `professionals`). As regras do Firestore do app
 * só deixam coordenação e administração ativas lerem a lista e aprovarem; o web usa a mesma
 * conta do Firebase Auth que a pessoa usa no app.
 */
const PROFESSIONALS = "professionals";
const SPECIALTIES = "specialties";

export interface SpecialtyOption {
  id: string;
  name: string;
}

function reviewerUid(): string {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sessão expirada: entre de novo.");
  return uid;
}

/** Papel v2 de quem está usando o web, se for profissional ativo; `null` se não for. */
export async function fetchMyProfessionalRole(uid: string): Promise<ProfessionalRole | null> {
  const snap = await getDoc(doc(db, PROFESSIONALS, uid));
  if (!snap.exists()) return null;
  const data = snap.data() as ProfessionalDoc;
  if (data.status !== "ativo") return null;
  return normalizeRole(data.role);
}

/** Profissionais de uma situação, em tempo real, mais recentes primeiro. */
export function watchProfessionals(
  status: ProfessionalStatus,
  onData: (items: ProfessionalDoc[]) => void,
  onError: (message: string) => void,
): () => void {
  const q = query(collection(db, PROFESSIONALS), where("status", "==", status));
  return onSnapshot(
    q,
    (snap) => {
      const items = snap.docs
        .map((d) => ({ ...(d.data() as Omit<ProfessionalDoc, "uid">), uid: d.id }))
        .sort((a, b) => (b.createdAt?.seconds ?? 0) - (a.createdAt?.seconds ?? 0));
      onData(items);
    },
    (error) => onError(error.message),
  );
}

/** Especialidades ativas (coleção `specialties`), em ordem alfabética. */
export function watchSpecialties(onData: (items: SpecialtyOption[]) => void): () => void {
  return onSnapshot(
    collection(db, SPECIALTIES),
    (snap) => {
      const items = snap.docs
        .map((d) => ({ id: d.id, ...(d.data() as { name?: string; active?: boolean }) }))
        .filter((s) => s.active !== false)
        .map((s) => ({ id: s.id, name: s.name ?? s.id }))
        .sort((a, b) => a.name.localeCompare(b.name, "pt-BR"));
      onData(items);
    },
    () => onData([]),
  );
}

/** Aprova ou altera o acesso, no formato que o app Profissional lê. */
export async function approveProfessional(
  managerRole: ProfessionalRole | null,
  professional: ProfessionalDoc,
  input: ApprovalInput,
): Promise<void> {
  const error = approvalError(managerRole, input);
  if (error) throw new Error(error);
  const update = buildApprovalUpdate(professional, input, reviewerUid(), {
    timestamp: (date) => Timestamp.fromDate(date),
    serverTimestamp,
    deleteField,
  });
  await updateDoc(doc(db, PROFESSIONALS, professional.uid), update);
}

/** Recusa uma solicitação ou desativa um profissional. */
export async function deactivateProfessional(uid: string): Promise<void> {
  await updateDoc(doc(db, PROFESSIONALS, uid), buildDeactivateUpdate(reviewerUid(), serverTimestamp));
}
