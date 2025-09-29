// src/services/dashboardsService.ts
import API from "./api"; // seu axios preconfigurado
import { decryptDataWithCryptoJS } from "../utils/crypto"; // ajuste o path se necessário

// ---------------- Tipos vindos do backend ----------------
export type SensitiveAssetDTO = {
  encryptedPayload: string;
  timestamp: string; // ISO
};

export type QuestionnaireResponseDTO = {
  questionnaireId: string;                    // ex.: TEST-QST-001_1758820652086
  responseId: string;                         // docId
  userId: string;                             // dono da resposta
  createdAt: string;                          // ISO
  nonSensitiveResponses: Record<string, any>; // responses
  sensitiveResponses: SensitiveAssetDTO[];    // payloads criptografados
};

// ---------------- Tipos usados no dashboard ----------------
export type DashboardRow = {
  id: string;                                  // responseId
  questionnaireId: string;
  userId: string;
  createdAt: Date;
  // união de respostas não sensíveis + sensíveis (descriptografadas)
  responses: Record<string, any>;
};

// ---------------- Utils de descriptografia/merge ----------------

// Cada asset descriptografado deve resultar num array tipo:
//   [ { fieldTag: string, value: any }, ... ]
// Vamos convertê-los para { [fieldTag]: value }
function itemsArrayToObject(items: Array<{ fieldTag: string; value: any }> | any): Record<string, any> {
  if (!Array.isArray(items)) return {};
  const out: Record<string, any> = {};
  for (const it of items) {
    if (it && typeof it.fieldTag === "string") {
      out[it.fieldTag] = it.value;
    }
  }
  return out;
}

// Tenta descriptografar todos os assets (ordenados por timestamp).
// Se vários assets existirem, prevalece o mais recente (merge em ordem crescente e deixa o último sobrescrever).
async function decryptSensitivePayloads(
  assets: SensitiveAssetDTO[],
  keyUserId: string // usamos o userId do dono da resposta, porque a chave foi derivada dele no mobile
): Promise<Record<string, any>> {
  if (!assets?.length) return {};
  // ordena por timestamp asc, para o último sobrescrever
  const sorted = [...assets].sort((a, b) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime());

  const merged: Record<string, any> = {};
  for (const a of sorted) {
    try {
      const plaintext = await decryptDataWithCryptoJS(a.encryptedPayload, keyUserId);
      // plaintext esperado: Array<{ fieldTag, value }>
      const obj = itemsArrayToObject(plaintext);
      Object.assign(merged, obj);
    } catch (e) {
      // se falhar a descriptografia, apenas ignora esse asset
      // console.warn("Falha ao descriptografar asset", e);
    }
  }
  return merged;
}

// ---------------- Clients das rotas dashboards ----------------

export async function fetchDashboardUserQuestionnaires(userId: string): Promise<DashboardRow[]> {
  const { data } = await API.get<QuestionnaireResponseDTO[]>(`/dashboards/users/${userId}/questionnaires`);

  const rows: DashboardRow[] = [];
  for (const item of data) {
    const nonSensitive = item.nonSensitiveResponses || {};
    const sensObj = await decryptSensitivePayloads(item.sensitiveResponses || [], item.userId);
    rows.push({
      id: item.responseId,
      questionnaireId: item.questionnaireId,
      userId: item.userId,
      createdAt: new Date(item.createdAt),
      responses: { ...nonSensitive, ...sensObj },
    });
  }

  // ordena por data asc (melhor para gráficos de linha)
  rows.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return rows;
}

export type FetchByQuestionnaireParams = {
  baseId: string;               // questionário base (prefixo antes do _timestamp)
  userId?: string;              // "all" => omita
  startDate?: string;           // "YYYY-MM-DD"
  endDate?: string;             // "YYYY-MM-DD"
  limit?: number;
};

export async function fetchDashboardQuestionnaireResponses(
  params: FetchByQuestionnaireParams
): Promise<DashboardRow[]> {
  const { baseId, userId, startDate, endDate, limit } = params;

  const { data } = await API.get<QuestionnaireResponseDTO[]>(
    `/dashboards/questionnaires/${encodeURIComponent(baseId)}/responses`,
    { params: { userId, startDate, endDate, limit } }
  );

  const rows: DashboardRow[] = [];
  for (const item of data) {
    const nonSensitive = item.nonSensitiveResponses || {};
    const sensObj = await decryptSensitivePayloads(item.sensitiveResponses || [], item.userId);
    rows.push({
      id: item.responseId,
      questionnaireId: item.questionnaireId,
      userId: item.userId,
      createdAt: new Date(item.createdAt),
      responses: { ...nonSensitive, ...sensObj },
    });
  }

  // asc p/ linha
  rows.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
  return rows;
}
