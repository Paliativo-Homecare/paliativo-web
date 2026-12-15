/**
 * Tipo de formulário "escala" — existe para o app Paliativo Profissional.
 *
 * Escalas (ex.: PPS, ESAS) são aplicadas pela equipe de saúde no app Profissional, não pelo
 * paciente. O app lê os documentos de `forms` com `formType: 'scale'` e calcula o escore.
 * O formato gravado aqui é um contrato com `packages/shared/src/scale.ts` do repositório
 * paliativo-profissional. Ao mudar um lado, confira o outro. Pontos que o app exige:
 *  - as perguntas ficam em `fields` (questionário e registro usam `formattedFields`);
 *  - cada opção é um objeto com `value` numérico; opção sem valor é ignorada pelo app;
 *  - slider tem limites inteiros, com no máximo 100 de diferença;
 *  - não pode haver duas perguntas com a mesma variável (a segunda seria descartada).
 *
 * O app do paciente só busca `formType == 'questionnaire'`, então escalas não aparecem nele.
 */
import { Field, FieldType, ScoreRange } from "../../types/form";

export const SCALE_FORM_TYPE = "scale";
export const SCALE_AUDIENCE = "profissional";

/** Tipos de pergunta que fazem sentido numa escala (a seção só organiza, não pontua). */
export const SCALE_FIELD_TYPES: FieldType[] = ["select", "card-select", "slider", "section"];
const OPTION_TYPES = ["select", "card-select"];
const MAX_SLIDER_SPAN = 100;

/** Faixa em edição: os números ficam vazios (null) até o usuário digitar. */
export interface ScoreRangeDraft {
  id: string;
  min: number | null;
  max: number | null;
  label: string;
}

const isNumber = (n: unknown): n is number => typeof n === "number" && Number.isFinite(n);

/** Menor e maior escore possíveis, ou null se ainda não há pergunta que pontue. */
export function scaleBounds(fields: Field[]): { min: number; max: number } | null {
  let min = 0;
  let max = 0;
  let scored = 0;
  fields.forEach((f) => {
    if (OPTION_TYPES.includes(f.type)) {
      const values = (f.options ?? []).map((o) => o.value).filter(isNumber);
      if (!values.length) return;
      min += Math.min(...values);
      max += Math.max(...values);
      scored += 1;
    } else if (f.type === "slider" && isNumber(f.min) && isNumber(f.max)) {
      min += f.min;
      max += f.max;
      scored += 1;
    }
  });
  return scored ? { min, max } : null;
}

/** Erros por pergunta que só valem para escala; somam-se à validação comum do FormBuilder. */
export function scaleFieldErrors(fields: Field[]): Record<number, Record<string, any>> {
  const errors: Record<number, Record<string, any>> = {};
  const add = (i: number, key: string, value: any) => {
    errors[i] = { ...errors[i], [key]: value };
  };
  const seen = new Set<string>();

  fields.forEach((f, i) => {
    if (!SCALE_FIELD_TYPES.includes(f.type as FieldType)) {
      add(i, "type", true);
      return;
    }
    if (f.type === "section") return;

    const key = f.variableName.trim();
    if (!key) add(i, "variableName", "Obrigatório");
    else if (seen.has(key)) add(i, "variableName", "Já usada em outra pergunta");
    seen.add(key);

    if (OPTION_TYPES.includes(f.type) && (f.options ?? []).some((o) => !isNumber(o.value))) {
      add(i, "optionValues", true);
    }
    if (f.type === "slider" && isNumber(f.min) && isNumber(f.max)) {
      if (!Number.isInteger(f.min)) add(i, "min", "Use um número inteiro.");
      if (!Number.isInteger(f.max)) add(i, "max", "Use um número inteiro.");
      else if (f.max - f.min > MAX_SLIDER_SPAN) {
        add(i, "max", `A diferença para o mínimo pode ser de até ${MAX_SLIDER_SPAN}.`);
      }
    }
  });
  return errors;
}

/** Primeiro problema nas faixas, ou null se estiverem corretas. Sem faixas também é válido. */
export function scoreRangesError(ranges: ScoreRangeDraft[]): string | null {
  for (let i = 0; i < ranges.length; i++) {
    const { min, max, label } = ranges[i];
    if (!isNumber(min) || !isNumber(max) || !label.trim()) {
      return `Preencha início, fim e interpretação da faixa ${i + 1}.`;
    }
    if (min > max) return `Na faixa ${i + 1}, o início é maior que o fim.`;
  }
  const sorted = cleanScoreRanges(ranges);
  for (let i = 1; i < sorted.length; i++) {
    if (sorted[i].min <= sorted[i - 1].max) {
      return `As faixas "${sorted[i - 1].label}" e "${sorted[i].label}" se sobrepõem.`;
    }
  }
  return null;
}

/** Avisos que não impedem salvar, mas que costumam ser engano. */
export function scaleWarnings(fields: Field[], ranges: ScoreRangeDraft[]): string[] {
  const warnings: string[] = [];
  fields.forEach((f, i) => {
    if (!OPTION_TYPES.includes(f.type)) return;
    const values = (f.options ?? []).map((o) => o.value).filter(isNumber);
    if (new Set(values).size < values.length) {
      warnings.push(`A pergunta ${i + 1} tem opções com o mesmo valor: no app, elas aparecem marcadas juntas.`);
    }
  });

  const bounds = scaleBounds(fields);
  if (bounds && ranges.length && !scoreRangesError(ranges)) {
    const gaps: string[] = [];
    const addGap = (from: number, to: number) => {
      if (from <= to) gaps.push(from === to ? `${from}` : `${from} a ${to}`);
    };
    let next = bounds.min;
    cleanScoreRanges(ranges).forEach((r) => {
      addGap(next, Math.min(r.min - 1, bounds.max));
      next = Math.max(next, r.max + 1);
    });
    addGap(next, bounds.max);
    if (gaps.length) warnings.push(`Escores sem interpretação: ${gaps.join(", ")}.`);
  }
  return warnings;
}

/** Faixas prontas para gravar, em ordem crescente. */
export function cleanScoreRanges(ranges: ScoreRangeDraft[]): ScoreRange[] {
  return ranges
    .filter((r) => isNumber(r.min) && isNumber(r.max))
    .map((r) => ({ min: r.min as number, max: r.max as number, label: r.label.trim() }))
    .sort((a, b) => a.min - b.min);
}

/** Perguntas no formato que o app Profissional lê, sem `undefined` (o Firestore recusa). */
export function formatScaleFields(fields: Field[]): Record<string, any>[] {
  return fields.map((f, i) => {
    const base = {
      variableName: f.variableName.trim() || `section_${i + 1}`,
      displayText: f.displayText,
      description: f.description,
      type: f.type,
      sensitive: !!f.sensitive,
      ...(f.icon ? { icon: f.icon } : {}),
    };
    if (f.type === "section") return base;
    if (f.type === "slider") return { ...base, label: f.label, min: f.min, max: f.max };
    return {
      ...base,
      label: f.label,
      options: (f.options ?? []).map((o) => ({
        label: o.label.trim(),
        value: o.value,
        ...(o.icon ? { icon: o.icon } : {}),
        ...(o.image ? { image: o.image } : {}),
      })),
    };
  });
}

/** Documento `forms/{id}` de uma escala. `scoreRanges` vai sempre, para que apagar faixas funcione com merge. */
export function buildScaleForm(quizName: string, fields: Field[], ranges: ScoreRangeDraft[]) {
  return {
    formType: SCALE_FORM_TYPE,
    audience: SCALE_AUDIENCE,
    quizName: quizName.trim(),
    fields: formatScaleFields(fields),
    scoreRanges: cleanScoreRanges(ranges),
  };
}
