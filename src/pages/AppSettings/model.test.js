import {
  buildSectorDoc,
  buildSettingsUpdate,
  canEditConfig,
  canEditSectors,
  DEFAULT_OFFICIAL_RECORD,
  formatForOfficialRecord,
  moveSector,
  nextSectorOrder,
  sectorError,
  settingsError,
  settingsOf,
} from "./model";

const sector = (id, name, order, extra = {}) => ({
  id,
  name,
  kind: "andar",
  building: "",
  extension: "",
  order,
  active: true,
  ...extra,
});

describe("setores", () => {
  test("valida como as regras do app", () => {
    const ok = { name: "5º andar", kind: "andar", building: "", extension: "5501", active: true };
    expect(sectorError(ok)).toBeNull();
    expect(sectorError({ ...ok, name: "  " })).toMatch(/nome/);
    expect(sectorError({ ...ok, name: "x".repeat(61) })).toMatch(/60/);
    expect(sectorError({ ...ok, kind: "enfermaria" })).toMatch(/tipo/);
    expect(sectorError({ ...ok, extension: "1".repeat(21) })).toMatch(/ramal/);
    expect(sectorError({ ...ok, building: "x".repeat(61) })).toMatch(/unidade/);
  });

  test("não aceita nome repetido (sem acento e maiúsculas), mas aceita o próprio", () => {
    const list = [sector("a", "UTI Clínica", 1)];
    const input = { name: "uti clinica", kind: "uti", active: true };
    expect(sectorError(input, list)).toMatch(/Já existe/);
    expect(sectorError(input, list, "a")).toBeNull();
  });

  test("documento gravado tem todos os campos que as regras conferem", () => {
    const docData = buildSectorDoc({ name: " UTI 2 ", kind: "uti", extension: " 4402 " }, 3);
    expect(docData).toEqual({ name: "UTI 2", kind: "uti", building: "", extension: "4402", order: 3, active: true });
    expect(nextSectorOrder([])).toBe(1);
    expect(nextSectorOrder([sector("a", "A", 2), sector("b", "B", 7)])).toBe(8);
  });

  test("subir e descer troca a ordem e renumera repetidos", () => {
    const list = [sector("a", "A", 1), sector("b", "B", 2), sector("c", "C", 3)];
    expect(moveSector(list, "b", -1)).toEqual([
      { id: "b", order: 1 },
      { id: "a", order: 2 },
    ]);
    expect(moveSector(list, "a", -1)).toEqual([]);
    expect(moveSector(list, "c", 1)).toEqual([]);
    const repeated = [sector("a", "A", 0), sector("b", "B", 0)];
    expect(moveSector(repeated, "b", -1)).toEqual([
      { id: "b", order: 1 },
      { id: "a", order: 2 },
    ]);
  });

  test("quem edita: setores coordenação e admin; config só admin", () => {
    expect(canEditSectors("coordenacao")).toBe(true);
    expect(canEditSectors("admin")).toBe(true);
    expect(canEditSectors("medico")).toBe(false);
    expect(canEditSectors(null)).toBe(false);
    expect(canEditConfig("admin")).toBe(true);
    expect(canEditConfig("coordenacao")).toBe(false);
  });
});

describe("config/profissional", () => {
  test("documento vazio ou antigo vira o padrão (leito ligado, Tasy)", () => {
    expect(settingsOf(null)).toEqual({ bedFieldEnabled: true, officialRecord: DEFAULT_OFFICIAL_RECORD });
    expect(settingsOf({ symptoms: [], officialRecord: { name: "", upperCaseHeadings: "sim" } })).toEqual({
      bedFieldEnabled: true,
      officialRecord: DEFAULT_OFFICIAL_RECORD,
    });
    expect(settingsOf({ bedFieldEnabled: false }).bedFieldEnabled).toBe(false);
  });

  test("grava só os campos desta página", () => {
    const update = buildSettingsUpdate({
      bedFieldEnabled: false,
      officialRecord: { name: " MV Soul ", upperCaseHeadings: false, blankLineBetweenSections: false },
    });
    expect(update).toEqual({
      bedFieldEnabled: false,
      officialRecord: { name: "MV Soul", upperCaseHeadings: false, blankLineBetweenSections: false },
    });
    expect(Object.keys(update).sort()).toEqual(["bedFieldEnabled", "officialRecord"]);
  });

  test("nome do registro é obrigatório", () => {
    expect(settingsError({ bedFieldEnabled: true, officialRecord: { ...DEFAULT_OFFICIAL_RECORD, name: " " } })).toMatch(
      /nome/,
    );
    expect(settingsError({ bedFieldEnabled: true, officialRecord: DEFAULT_OFFICIAL_RECORD })).toBeNull();
  });

  test("texto para o registro oficial segue o formato configurado", () => {
    const sections = [
      { title: "Subjetivo", text: "Dor leve." },
      { title: "Exame", text: "  " },
      { title: "Conduta", text: "Manter." },
    ];
    expect(formatForOfficialRecord(sections, DEFAULT_OFFICIAL_RECORD)).toBe("SUBJETIVO:\nDor leve.\n\nCONDUTA:\nManter.");
    expect(
      formatForOfficialRecord(sections, { name: "X", upperCaseHeadings: false, blankLineBetweenSections: false }),
    ).toBe("Subjetivo:\nDor leve.\nConduta:\nManter.");
  });
});
