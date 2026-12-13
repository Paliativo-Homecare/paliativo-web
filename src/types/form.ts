export interface FieldOption {
  id?: string;
  label: string;
  icon?: string;
  image?: string;
  value?: number;
  nextField?: string;
}

export type FieldType =
  | "text"
  | "number"
  | "select"
  | "date"
  | "slider"
  | "list"
  | "checkbox"
  | "card-select"
  | "section";

export interface FieldCondition {
  sourceField: string;
  operator: "==" | "!=" | ">=" | "<=" | ">" | "<";
  value: string | number;
  action: "show" | "hide" | "jump";
  targetField?: string;
}

export interface Field {
  id?: string;
  variableName: string;
  displayText: string;
  sensitive: boolean;
  type: FieldType | "";
  label: string;
  description: string;
  options?: FieldOption[];
  min?: number | null;
  max?: number | null;
  icon?: string;
  chartType?: "bar" | "line" | "polar";
  colorMap?: Record<string, string>;
  readable?: boolean;
  conditions?: FieldCondition[];
  branchMap?: Record<string, string>; // label → variableName | "__end__" | "__next__"
  freeTextOptions?: string[]; // labels de opções deste campo que permitem resposta livre
  pageBreakBefore?: boolean; // inicia uma nova página (questionário paginado) imediatamente antes deste campo
  // apenas para type === "section" — título e texto têm tamanho/estilo independentes
  sectionTitleSize?: "small" | "medium" | "large" | "xlarge";
  sectionTextSize?: "small" | "medium" | "large" | "xlarge";
  sectionTextBold?: boolean;
  sectionTextItalic?: boolean;
  sectionTextColor?: string;
}

export interface Metric {
  id: string;
  name: string;
  field: string;
  operator: ">=" | "<=" | "==" | "!=" | ">" | "<";
  threshold: number | string;
  alertMessage: string;
  alertLevel: "info" | "warning" | "danger";
}

export interface IntroPage {
  title: string;
  content: string;
  showAlways?: boolean;
}

/** Faixa de interpretação do escore de uma escala (inclusiva nas duas pontas). */
export interface ScoreRange {
  min: number;
  max: number;
  label: string;
}

export interface Form {
  id?: string;
  /**
   * "scale" existe para o app Paliativo Profissional: são escalas que a equipe de saúde aplica
   * (ex.: PPS, ESAS), não questionários do paciente. O formato é lido pelo app; antes de mudar,
   * veja src/pages/FormBuilder/scale.ts.
   */
  formType: "questionnaire" | "register" | "scale";
  /** Só em escalas: quem aplica. Ausente vale para o profissional. */
  audience?: "profissional";
  /** Só em escalas: interpretação do escore. */
  scoreRanges?: ScoreRange[];
  mandatory?: boolean;
  quizName?: string;
  isPaginated?: boolean;
  /** @deprecated legado — páginas agora são definidas por Field.pageBreakBefore, ver src/utils/pagination.ts */
  separatedByQuestion?: boolean;
  /** @deprecated legado — páginas agora são definidas por Field.pageBreakBefore, ver src/utils/pagination.ts */
  questionsPerPage?: number | null;
  fields?: Field[];
  formattedFields?: Field[];
  introPage?: IntroPage;
  fontSize?: "small" | "medium" | "large" | "xlarge";
  metrics?: Metric[];
}
