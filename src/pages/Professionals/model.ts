/**
 * Contrato de `professionals/{uid}` do app Profissional (perfis v2).
 *
 * Copiado de `packages/shared/src/roles.ts` e `types.ts` do repositório
 * Paliativo-Homecare/paliativo-profissional (cartão c-pal-v2-perfis), porque o web não importa
 * o shared. As regras do Firestore do app conferem este formato na aprovação: se mudar lá,
 * mude aqui também (e vice-versa).
 *
 * Esta lógica é pura (sem Firebase) para ser testada; o serviço injeta Timestamp,
 * serverTimestamp e deleteField.
 */

export const PROFESSIONAL_ROLES = [
  "medico",
  "residente",
  "enf_domiciliar",
  "enf_torre",
  "coordenacao",
  "admin",
] as const;

export type ProfessionalRole = (typeof PROFESSIONAL_ROLES)[number];
export type ProfessionalStatus = "pendente" | "ativo" | "inativo";
export type AppMode = "hospitalar" | "domiciliar";

/** Papéis da v1 que ainda podem existir em documentos antigos. */
const LEGACY_ROLES: Record<string, ProfessionalRole> = {
  enfermagem: "enf_domiciliar",
  coordenador: "coordenacao",
};

export const ROLE_LABELS: Record<ProfessionalRole, string> = {
  medico: "Médico(a)",
  residente: "Residente",
  enf_domiciliar: "Enfermagem do domiciliar",
  enf_torre: "Enfermagem da torre",
  coordenacao: "Coordenação",
  admin: "Administração",
};

/** Modo em que o app abre depois da aprovação (especificação v2, seção 3). */
export const INITIAL_MODE: Record<ProfessionalRole, AppMode> = {
  medico: "hospitalar",
  residente: "hospitalar",
  enf_domiciliar: "domiciliar",
  enf_torre: "hospitalar",
  coordenacao: "hospitalar",
  admin: "hospitalar",
};

/** Quem aprova, recusa e desativa profissionais. */
export const ACCESS_MANAGERS: readonly ProfessionalRole[] = ["coordenacao", "admin"];

interface TimestampLike {
  toDate(): Date;
}

export interface ProfessionalDoc {
  uid: string;
  name?: string;
  email?: string;
  requestedRole?: string;
  role?: string;
  residencyPeriod?: { start: TimestampLike; end: TimestampLike } | null;
  specialties?: string[];
  crm?: string;
  coren?: string;
  canAllocate?: boolean;
  status?: ProfessionalStatus;
  activeMode?: AppMode;
  createdAt?: { seconds?: number } | null;
}

export function isProfessionalRole(value: unknown): value is ProfessionalRole {
  return typeof value === "string" && (PROFESSIONAL_ROLES as readonly string[]).includes(value);
}

/** Papel v2 de um valor gravado (aceita os nomes da v1); `null` se não for papel de profissional. */
export function normalizeRole(value: unknown): ProfessionalRole | null {
  if (isProfessionalRole(value)) return value;
  if (typeof value === "string" && Object.prototype.hasOwnProperty.call(LEGACY_ROLES, value)) {
    return LEGACY_ROLES[value] ?? null;
  }
  return null;
}

export function roleLabelOf(value: unknown): string {
  const role = normalizeRole(value);
  if (role) return ROLE_LABELS[role];
  return typeof value === "string" ? value : "";
}

/** Papéis que o gestor pode atribuir: só admin cria outro admin. */
export function assignableRoles(managerRole: ProfessionalRole): ProfessionalRole[] {
  return managerRole === "admin"
    ? [...PROFESSIONAL_ROLES]
    : PROFESSIONAL_ROLES.filter((r) => r !== "admin");
}

/** Pode alterar este profissional? Ninguém altera a si mesmo; só admin mexe em admin. */
export function canManage(
  managerUid: string,
  managerRole: ProfessionalRole | null,
  professional: ProfessionalDoc,
): boolean {
  if (!managerRole || !ACCESS_MANAGERS.includes(managerRole)) return false;
  if (professional.uid === managerUid) return false;
  if (managerRole !== "admin" && normalizeRole(professional.role) === "admin") return false;
  return true;
}

// ---------- rodízio dos residentes (horário de Brasília, UTC-3) ----------

const DAY_RE = /^(\d{4})-(\d{2})-(\d{2})$/;

function parseDay(day: string): [number, number, number] | null {
  const m = DAY_RE.exec(day);
  if (!m) return null;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const check = new Date(Date.UTC(y, mo - 1, d));
  if (check.getUTCFullYear() !== y || check.getUTCMonth() !== mo - 1 || check.getUTCDate() !== d) {
    return null;
  }
  return [y, mo, d];
}

/** Início do rodízio: o primeiro dia (AAAA-MM-DD) às 00:00 de Brasília. */
export function residencyStartFromFirstDay(firstDay: string): Date {
  const [y, m, d] = parseDay(firstDay) ?? [NaN, NaN, NaN];
  return new Date(Date.UTC(y, m - 1, d, 3, 0, 0));
}

/** Fim do rodízio (exclusivo): o dia seguinte ao último, às 00:00 de Brasília. */
export function residencyEndFromLastDay(lastDay: string): Date {
  const [y, m, d] = parseDay(lastDay) ?? [NaN, NaN, NaN];
  return new Date(Date.UTC(y, m - 1, d + 1, 3, 0, 0));
}

function brasiliaDay(date: Date): string {
  return new Date(date.getTime() - 3 * 3600 * 1000).toISOString().slice(0, 10);
}

/** Primeiro e último dia (AAAA-MM-DD) de um período gravado, para mostrar e editar. */
export function residencyDays(
  period: ProfessionalDoc["residencyPeriod"],
): { firstDay: string; lastDay: string } | null {
  if (!period?.start || !period?.end) return null;
  const start = period.start.toDate();
  const end = period.end.toDate();
  return {
    firstDay: brasiliaDay(start),
    lastDay: brasiliaDay(new Date(end.getTime() - 24 * 3600 * 1000)),
  };
}

/** Rodízio vencido (mesma regra do app: residente sem período não expira). */
export function isResidencyExpired(professional: ProfessionalDoc, now: Date = new Date()): boolean {
  if (normalizeRole(professional.role) !== "residente") return false;
  const end = professional.residencyPeriod?.end;
  if (!end) return false;
  return now.getTime() >= end.toDate().getTime();
}

/** Erro das datas do rodízio, ou `null` se estão boas. */
export function residencyError(firstDay: string, lastDay: string): string | null {
  if (!firstDay || !lastDay) return "Informe o primeiro e o último dia do rodízio.";
  if (!parseDay(firstDay) || !parseDay(lastDay)) return "Data inválida.";
  if (lastDay < firstDay) return "O último dia não pode ser antes do primeiro.";
  return null;
}

// ---------- aprovação ----------

export interface ApprovalInput {
  role: ProfessionalRole;
  canAllocate: boolean;
  specialties: string[];
  /** Só residente: primeiro e último dia do rodízio (AAAA-MM-DD, horário de Brasília). */
  residency?: { firstDay: string; lastDay: string };
}

/** O que o serviço injeta (no Firebase: Timestamp.fromDate, serverTimestamp, deleteField). */
export interface FieldFactories<T, S, D> {
  timestamp: (date: Date) => T;
  serverTimestamp: () => S;
  deleteField: () => D;
}

/** Erro da aprovação, ou `null` se pode gravar. */
export function approvalError(
  managerRole: ProfessionalRole | null,
  input: ApprovalInput,
): string | null {
  if (!managerRole || !ACCESS_MANAGERS.includes(managerRole)) {
    return "Só coordenação ou administração aprovam profissionais.";
  }
  if (!assignableRoles(managerRole).includes(input.role)) {
    return "Só a administração pode dar o perfil de administração.";
  }
  if (input.role === "residente") {
    if (!input.residency) return "Residente precisa do período do rodízio.";
    return residencyError(input.residency.firstDay, input.residency.lastDay);
  }
  return null;
}

/**
 * Campos que a aprovação grava, iguais aos de `approveProfessional` do app
 * (apps/profissional/src/features/access/useProfessionals.ts). Ao aprovar ou trocar o papel,
 * o modo inicial passa a ser o do papel; mantendo o papel, a escolha de modo da pessoa fica.
 */
export function buildApprovalUpdate<T, S, D>(
  professional: ProfessionalDoc,
  input: ApprovalInput,
  reviewerUid: string,
  f: FieldFactories<T, S, D>,
): Record<string, unknown> {
  const roleChanged =
    professional.status !== "ativo" || normalizeRole(professional.role) !== input.role;
  const update: Record<string, unknown> = {
    status: "ativo",
    role: input.role,
    canAllocate: input.canAllocate,
    specialties: input.specialties,
  };
  if (roleChanged) update.activeMode = INITIAL_MODE[input.role];
  if (input.role === "residente" && input.residency) {
    update.residencyPeriod = {
      start: f.timestamp(residencyStartFromFirstDay(input.residency.firstDay)),
      end: f.timestamp(residencyEndFromLastDay(input.residency.lastDay)),
    };
  } else if (professional.residencyPeriod) {
    update.residencyPeriod = f.deleteField();
  }
  update.reviewedBy = reviewerUid;
  update.reviewedAt = f.serverTimestamp();
  update.updatedAt = f.serverTimestamp();
  return update;
}

/** Campos que a recusa ou desativação grava (o acesso cai na hora). */
export function buildDeactivateUpdate<S>(reviewerUid: string, serverTimestamp: () => S) {
  return {
    status: "inativo" as const,
    reviewedBy: reviewerUid,
    reviewedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
}

/** Valores iniciais do formulário de aprovação para um profissional. */
export function approvalDefaults(professional: ProfessionalDoc): ApprovalInput {
  const role =
    normalizeRole(professional.role) ?? normalizeRole(professional.requestedRole) ?? "medico";
  const days = residencyDays(professional.residencyPeriod);
  return {
    role,
    canAllocate: professional.canAllocate ?? role === "coordenacao",
    specialties: professional.specialties ?? [],
    residency: days ?? undefined,
  };
}
