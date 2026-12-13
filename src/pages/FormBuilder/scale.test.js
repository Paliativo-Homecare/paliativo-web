import { buildScaleForm, scaleBounds, scaleFieldErrors, scaleWarnings, scoreRangesError } from "./scale";

const field = (over) => ({
  variableName: "v", displayText: "Pergunta", sensitive: false, type: "select", label: "Rótulo", description: "Ajuda", ...over,
});
const range = (min, max, label = "Faixa") => ({ id: `${min}-${max}`, min, max, label });

const section = field({ variableName: "", type: "section", displayText: "Parte 1" });
const pain = field({
  variableName: " dor ",
  options: [{ id: "a", label: " Nenhuma ", value: 0 }, { id: "b", label: "Forte", value: 3, icon: "😢" }],
});
const fatigue = field({ variableName: "cansaco", type: "slider", min: 0, max: 10 });
const fields = [section, pain, fatigue];

test("grava no formato do app Profissional", () => {
  expect(buildScaleForm(" ESAS ", fields, [range(7, 13, "Alto"), range(0, 6, " Baixo ")])).toEqual({
    formType: "scale",
    audience: "profissional",
    quizName: "ESAS",
    scoreRanges: [{ min: 0, max: 6, label: "Baixo" }, { min: 7, max: 13, label: "Alto" }],
    fields: [
      { variableName: "section_1", displayText: "Parte 1", description: "Ajuda", type: "section", sensitive: false },
      {
        variableName: "dor", displayText: "Pergunta", description: "Ajuda", type: "select", sensitive: false, label: "Rótulo",
        options: [{ label: "Nenhuma", value: 0 }, { label: "Forte", value: 3, icon: "😢" }],
      },
      {
        variableName: "cansaco", displayText: "Pergunta", description: "Ajuda", type: "slider", sensitive: false, label: "Rótulo",
        min: 0, max: 10,
      },
    ],
  });
});

test("calcula o escore possível", () => {
  expect(scaleBounds(fields)).toEqual({ min: 0, max: 13 });
  expect(scaleBounds([section])).toBeNull();
});

test("aponta o que o app descartaria em silêncio", () => {
  expect(scaleFieldErrors(fields)).toEqual({});
  expect(scaleFieldErrors([field({ type: "text" })])[0].type).toBe(true);
  expect(scaleFieldErrors([field({ options: [{ label: "Sem valor" }] })])[0].optionValues).toBe(true);
  expect(scaleFieldErrors([pain, field({ ...pain, variableName: "dor" })])[1].variableName).toBeTruthy();
  expect(scaleFieldErrors([field({ type: "slider", min: 0, max: 101 })])[0].max).toBeTruthy();
  expect(scaleFieldErrors([field({ type: "slider", min: 0.5, max: 10 })])[0].min).toBeTruthy();
});

test("valida as faixas", () => {
  expect(scoreRangesError([])).toBeNull();
  expect(scoreRangesError([range(7, 13), range(0, 6)])).toBeNull();
  expect(scoreRangesError([range(0, null)])).toContain("faixa 1");
  expect(scoreRangesError([range(0, 3, " ")])).toContain("faixa 1");
  expect(scoreRangesError([range(5, 1)])).toContain("maior que o fim");
  expect(scoreRangesError([range(0, 6), range(6, 13)])).toContain("sobrepõem");
});

test("avisa sobre lacunas e valores repetidos", () => {
  expect(scaleWarnings(fields, [range(0, 13)])).toEqual([]);
  expect(scaleWarnings(fields, [range(1, 5), range(7, 10)])[0]).toContain("0, 6, 11 a 13");
  expect(scaleWarnings([field({ options: [{ label: "A", value: 1 }, { label: "B", value: 1 }] })], [])).toHaveLength(1);
});
