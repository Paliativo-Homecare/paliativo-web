// Paginação de questionários — ver checklist de paridade também em mobile/src/utils/pagination.ts:
// (1) !isPaginated => 1 campo por página, sempre, sem exceção.
// (2) pageBreakBefore explícito vence dados legados assim que QUALQUER campo o tiver.
// (3) ordem de fallback legado: separatedByQuestion antes de questionsPerPage.
// (4) step_choice sempre isolado (o campo em si E o campo seguinte sempre iniciam nova página).
// (5) nenhuma das duas funções muta o array de entrada.

type PageBreakField = { pageBreakBefore?: boolean; type?: string };

/**
 * Migra dados legados de paginação (separatedByQuestion / questionsPerPage) para
 * pageBreakBefore explícito por campo. Roda uma única vez, ao carregar um formulário
 * existente para edição — se algum campo já tiver pageBreakBefore, não faz nada
 * (dados já migrados/reais, nunca sobrescreve).
 */
export function synthesizeLegacyPageBreaks<T extends PageBreakField>(
  fields: T[],
  legacy: { separatedByQuestion?: boolean; questionsPerPage?: number | null }
): T[] {
  if (fields.some((f) => f.pageBreakBefore)) return fields;

  if (legacy.separatedByQuestion) {
    return fields.map((f, i) => (i === 0 ? f : { ...f, pageBreakBefore: true }));
  }

  if (typeof legacy.questionsPerPage === "number" && legacy.questionsPerPage > 0) {
    const size = legacy.questionsPerPage;
    return fields.map((f, i) => (i > 0 && i % size === 0 ? { ...f, pageBreakBefore: true } : f));
  }

  return fields;
}

/**
 * Agrupa campos em páginas. Quando isPaginated é falso, cada campo fica em sua própria
 * página (reproduz exatamente o comportamento de "uma pergunta por tela" de hoje).
 */
export function computePages<T extends PageBreakField>(fields: T[], isPaginated?: boolean): T[][] {
  if (!isPaginated) return fields.map((f) => [f]);

  const pages: T[][] = [];
  let current: T[] = [];

  fields.forEach((field, i) => {
    const prev = fields[i - 1];
    const startsNewPage =
      i > 0 && (!!field.pageBreakBefore || field.type === "step_choice" || prev?.type === "step_choice");

    if (startsNewPage && current.length) {
      pages.push(current);
      current = [];
    }
    current.push(field);
  });

  if (current.length) pages.push(current);
  return pages;
}
