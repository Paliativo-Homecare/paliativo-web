import {
  addDoc,
  collection,
  doc,
  onSnapshot,
  setDoc,
  updateDoc,
  writeBatch,
} from "firebase/firestore";
import { db } from "../firebaseConfig";
import {
  buildSectorDoc,
  buildSettingsUpdate,
  compareSectors,
  moveSector,
  nextSectorOrder,
  sectorError,
  settingsError,
  settingsOf,
  type ProfessionalConfigSettings,
  type Sector,
  type SectorInput,
} from "../pages/AppSettings/model";

/**
 * Configurações do app Profissional (cartão c-pal-web-config). Pelas regras do Firestore do
 * app, coordenação e administração gravam `sectors`; `config/profissional` só a administração.
 * Setor não se apaga: desativar esconde de novas internações e mantém as antigas.
 */
const SECTORS = "sectors";
const CONFIG_DOC = ["config", "profissional"] as const;

/** Todos os setores (ativos e inativos), na ordem da configuração. */
export function watchSectors(onData: (items: Sector[]) => void, onError: (message: string) => void): () => void {
  return onSnapshot(
    collection(db, SECTORS),
    (snap) => {
      const items = snap.docs
        .map((d) => {
          const data = d.data() as Partial<Sector>;
          return {
            id: d.id,
            name: data.name ?? d.id,
            kind: data.kind ?? "outro",
            building: data.building ?? "",
            extension: data.extension ?? "",
            order: typeof data.order === "number" ? data.order : 0,
            active: data.active !== false,
          } as Sector;
        })
        .sort(compareSectors);
      onData(items);
    },
    (error) => onError(error.message),
  );
}

export async function createSector(input: SectorInput, existing: Sector[]): Promise<void> {
  const error = sectorError(input, existing);
  if (error) throw new Error(error);
  await addDoc(collection(db, SECTORS), buildSectorDoc(input, nextSectorOrder(existing)));
}

export async function updateSector(sector: Sector, input: SectorInput, existing: Sector[]): Promise<void> {
  const error = sectorError(input, existing, sector.id);
  if (error) throw new Error(error);
  await updateDoc(doc(db, SECTORS, sector.id), buildSectorDoc(input, sector.order));
}

export async function setSectorActive(sector: Sector, active: boolean): Promise<void> {
  await updateDoc(doc(db, SECTORS, sector.id), { active });
}

export async function moveSectorInList(sectors: Sector[], id: string, direction: -1 | 1): Promise<void> {
  const writes = moveSector(sectors, id, direction);
  if (writes.length === 0) return;
  const batch = writeBatch(db);
  writes.forEach((w) => batch.update(doc(db, SECTORS, w.id), { order: w.order }));
  await batch.commit();
}

/** Leito e registro oficial de `config/profissional` (padrões quando o documento não tem). */
export function watchProfessionalSettings(
  onData: (settings: ProfessionalConfigSettings) => void,
  onError: (message: string) => void,
): () => void {
  return onSnapshot(
    doc(db, ...CONFIG_DOC),
    (snap) => onData(settingsOf(snap.exists() ? (snap.data() as Record<string, unknown>) : null)),
    (error) => onError(error.message),
  );
}

/** Grava só os campos desta página, com merge: o resto de `config/profissional` não muda. */
export async function saveProfessionalSettings(settings: ProfessionalConfigSettings): Promise<void> {
  const error = settingsError(settings);
  if (error) throw new Error(error);
  await setDoc(doc(db, ...CONFIG_DOC), buildSettingsUpdate(settings), { merge: true });
}
