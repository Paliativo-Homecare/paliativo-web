/**
 * Configurações do app Profissional editadas no web (cartão c-pal-web-config, parte 1):
 * setores e ramais (coleção `sectors`), campo leito ligado/desligado e registro oficial
 * (em `config/profissional`).
 *
 * Os tipos de setor foram copiados de `packages/shared/src/sectors.ts` e `types.ts`
 * (`ProfessionalAppConfig.bedFieldEnabled`) do repositório
 * Paliativo-Homecare/paliativo-profissional (cartão c-pal-v2-setores), porque o web não importa
 * o shared. As validações repetem as regras do Firestore do app (`match /sectors`): se mudar
 * lá, mude aqui também (e vice-versa).
 *
 * `officialRecord` é contrato novo, definido aqui: o app ainda não lê. Quem fizer o
 * "Copiar para o registro oficial" (c-pal-f304) copia `OfficialRecordConfig`,
 * `DEFAULT_OFFICIAL_RECORD`, `officialRecordOf` e `formatForOfficialRecord` para o shared.
 *
 * Lógica pura (sem Firebase) para ser testada; o serviço faz as gravações.
 */

export type SectorKind = "andar" | "uti" | "torre" | "outro";

export const SECTOR_KINDS: readonly SectorKind[] = ["andar", "uti", "torre", "outro"];

export const SECTOR_KIND_LABELS: Record<SectorKind, string> = {
  andar: "Andar",
  uti: "UTI",
  torre: "Torre",
  outro: "Outro",
};

/** sectors/{id} */
export interface Sector {
  id: string;
  /** Nome exibido, ex.: '5º andar' ou 'UTI 2'. */
  name: string;
  kind: SectorKind;
  /** Unidade do hospital (ex.: o nome do prédio), opcional. */
  building?: string;
  /** Ramal do setor, mostrado no grupo da lista diária. */
  extension?: string;
  order: number;
  active: boolean;
}

export type SectorInput = Omit<Sector, "id" | "order"> & { order?: number };

/** Limites das regras do Firestore do app (`match /sectors`). */
export const SECTOR_LIMITS = { name: 60, building: 60, extension: 20 } as const;

/** Só estes perfis gravam setores; `config/profissional` hoje é só do admin (regras do app). */
export const SECTOR_EDITORS = ["admin", "coordenacao"] as const;
export const CONFIG_EDITORS = ["admin"] as const;

export function canEditSectors(role: string | null | undefined): boolean {
  return !!role && (SECTOR_EDITORS as readonly string[]).includes(role);
}

export function canEditConfig(role: string | null | undefined): boolean {
  return !!role && (CONFIG_EDITORS as readonly string[]).includes(role);
}

/** Ordem da configuração (campo `order`), depois o nome. Igual a `compareSectors` do shared. */
export function compareSectors(a: Pick<Sector, "order" | "name">, b: Pick<Sector, "order" | "name">) {
  return a.order - b.order || a.name.localeCompare(b.name, "pt-BR", { numeric: true });
}

/** Mensagem de erro do setor, ou `null` se o formato passa nas regras do app. */
export function sectorError(input: SectorInput, others: Pick<Sector, "id" | "name">[] = [], id?: string): string | null {
  const name = input.name.trim();
  if (!name) return "Informe o nome do setor.";
  if (name.length > SECTOR_LIMITS.name) return `O nome tem no máximo ${SECTOR_LIMITS.name} letras.`;
  if (!SECTOR_KINDS.includes(input.kind)) return "Escolha o tipo do setor.";
  if ((input.building ?? "").trim().length > SECTOR_LIMITS.building)
    return `A unidade tem no máximo ${SECTOR_LIMITS.building} letras.`;
  if ((input.extension ?? "").trim().length > SECTOR_LIMITS.extension)
    return `O ramal tem no máximo ${SECTOR_LIMITS.extension} caracteres.`;
  const key = normalizeName(name);
  if (others.some((s) => s.id !== id && normalizeName(s.name) === key)) return "Já existe um setor com esse nome.";
  return null;
}

function normalizeName(name: string): string {
  return name
    .trim()
    .toLocaleLowerCase("pt-BR")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
}

/** Próximo valor de `order` (vai para o fim da lista). */
export function nextSectorOrder(sectors: Pick<Sector, "order">[]): number {
  return sectors.reduce((max, s) => Math.max(max, s.order), 0) + 1;
}

/** Documento gravado em `sectors/{id}` (campos opcionais vazios saem como string vazia). */
export function buildSectorDoc(input: SectorInput, order: number): Omit<Sector, "id"> {
  return {
    name: input.name.trim(),
    kind: input.kind,
    building: (input.building ?? "").trim(),
    extension: (input.extension ?? "").trim(),
    order,
    active: input.active !== false,
  };
}

/**
 * Troca a posição do setor com o vizinho (`-1` sobe, `+1` desce). Devolve as gravações
 * `{id, order}` necessárias, ou lista vazia se não houver vizinho. Renumera 1..n quando há
 * ordens repetidas, para a troca sempre ter efeito.
 */
export function moveSector(sectors: Sector[], id: string, direction: -1 | 1): { id: string; order: number }[] {
  const sorted = [...sectors].sort(compareSectors);
  const index = sorted.findIndex((s) => s.id === id);
  const target = index + direction;
  if (index < 0 || target < 0 || target >= sorted.length) return [];
  [sorted[index], sorted[target]] = [sorted[target], sorted[index]];
  return sorted
    .map((s, i) => ({ id: s.id, order: i + 1 }))
    .filter((w) => sectors.find((s) => s.id === w.id)?.order !== w.order);
}

// ---------- config/profissional ----------

/** Registro oficial do hospital, para onde a evolução do app é copiada (especificação v2). */
export interface OfficialRecordConfig {
  /** Nome do sistema, mostrado no botão "Copiar para o <nome>". */
  name: string;
  /** Títulos das seções em maiúsculas (ex.: "SUBJETIVO:"). */
  upperCaseHeadings: boolean;
  /** Linha em branco entre as seções. */
  blankLineBetweenSections: boolean;
}

export const DEFAULT_OFFICIAL_RECORD: OfficialRecordConfig = {
  name: "Tasy",
  upperCaseHeadings: true,
  blankLineBetweenSections: true,
};

export const OFFICIAL_RECORD_NAME_MAX = 40;

/** Parte de `config/profissional` que esta página edita. */
export interface ProfessionalConfigSettings {
  /** Campo leito na internação (VALIDAR LGPD). Ausente = ligado. */
  bedFieldEnabled: boolean;
  officialRecord: OfficialRecordConfig;
}

/** Lê o documento como ele estiver (campos ausentes ou estranhos viram o padrão). */
export function officialRecordOf(data: unknown): OfficialRecordConfig {
  const raw = (data && typeof data === "object" ? data : {}) as Partial<Record<keyof OfficialRecordConfig, unknown>>;
  const name = typeof raw.name === "string" && raw.name.trim() ? raw.name.trim() : DEFAULT_OFFICIAL_RECORD.name;
  return {
    name,
    upperCaseHeadings:
      typeof raw.upperCaseHeadings === "boolean" ? raw.upperCaseHeadings : DEFAULT_OFFICIAL_RECORD.upperCaseHeadings,
    blankLineBetweenSections:
      typeof raw.blankLineBetweenSections === "boolean"
        ? raw.blankLineBetweenSections
        : DEFAULT_OFFICIAL_RECORD.blankLineBetweenSections,
  };
}

export function settingsOf(config: Record<string, unknown> | null | undefined): ProfessionalConfigSettings {
  return {
    bedFieldEnabled: config?.bedFieldEnabled !== false,
    officialRecord: officialRecordOf(config?.officialRecord),
  };
}

export function settingsError(settings: ProfessionalConfigSettings): string | null {
  const name = settings.officialRecord.name.trim();
  if (!name) return "Informe o nome do registro oficial.";
  if (name.length > OFFICIAL_RECORD_NAME_MAX)
    return `O nome do registro oficial tem no máximo ${OFFICIAL_RECORD_NAME_MAX} letras.`;
  return null;
}

/** Campos gravados com merge em `config/profissional` (os demais campos do documento ficam). */
export function buildSettingsUpdate(settings: ProfessionalConfigSettings) {
  return {
    bedFieldEnabled: settings.bedFieldEnabled,
    officialRecord: { ...settings.officialRecord, name: settings.officialRecord.name.trim() },
  };
}

export interface RecordSection {
  title: string;
  text: string;
}

/** Texto pronto para colar no registro oficial; seções vazias são omitidas. */
export function formatForOfficialRecord(sections: RecordSection[], config: OfficialRecordConfig): string {
  const parts = sections
    .filter((s) => s.text.trim())
    .map((s) => {
      const title = config.upperCaseHeadings ? s.title.toLocaleUpperCase("pt-BR") : s.title;
      return `${title}:\n${s.text.trim()}`;
    });
  return parts.join(config.blankLineBetweenSections ? "\n\n" : "\n");
}

/** Exemplo fictício para a prévia da página. */
export const PREVIEW_SECTIONS: RecordSection[] = [
  { title: "Subjetivo", text: "Paciente fictício refere dor leve, melhor que ontem." },
  { title: "Exame físico", text: "Corado, hidratado, sem desconforto respiratório." },
  { title: "Conduta", text: "Mantido o plano. Reavaliar amanhã." },
];
