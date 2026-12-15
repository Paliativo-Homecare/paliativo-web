import {
  approvalDefaults,
  approvalError,
  assignableRoles,
  buildApprovalUpdate,
  buildDeactivateUpdate,
  canManage,
  isResidencyExpired,
  normalizeRole,
  residencyDays,
  residencyEndFromLastDay,
  residencyError,
  residencyStartFromFirstDay,
} from "./model";

const f = {
  timestamp: (date) => ({ ts: date.toISOString(), toDate: () => date }),
  serverTimestamp: () => "SERVER_TS",
  deleteField: () => "DELETE",
};
const ts = (iso) => ({ toDate: () => new Date(iso) });

describe("papéis", () => {
  test("aceita os nomes da v1", () => {
    expect(normalizeRole("enfermagem")).toBe("enf_domiciliar");
    expect(normalizeRole("coordenador")).toBe("coordenacao");
    expect(normalizeRole("residente")).toBe("residente");
    expect(normalizeRole("paciente")).toBeNull();
  });

  test("só admin atribui admin", () => {
    expect(assignableRoles("coordenacao")).not.toContain("admin");
    expect(assignableRoles("admin")).toContain("admin");
  });

  test("ninguém altera a si mesmo; coordenação não mexe em admin", () => {
    expect(canManage("eu", "coordenacao", { uid: "eu", role: "coordenacao" })).toBe(false);
    expect(canManage("eu", "coordenacao", { uid: "x", role: "admin" })).toBe(false);
    expect(canManage("eu", "admin", { uid: "x", role: "admin" })).toBe(true);
    expect(canManage("eu", "coordenacao", { uid: "x", requestedRole: "medico" })).toBe(true);
    expect(canManage("eu", "medico", { uid: "x" })).toBe(false);
    expect(canManage("eu", null, { uid: "x" })).toBe(false);
  });
});

describe("rodízio", () => {
  // Mesmos valores de residencyStartFromFirstDay/residencyEndFromLastDay do shared do app.
  test("início 00:00 e fim no dia seguinte 00:00, horário de Brasília", () => {
    expect(residencyStartFromFirstDay("2027-03-01").toISOString()).toBe("2027-03-01T03:00:00.000Z");
    expect(residencyEndFromLastDay("2027-03-31").toISOString()).toBe("2027-04-01T03:00:00.000Z");
    expect(residencyEndFromLastDay("2027-12-31").toISOString()).toBe("2028-01-01T03:00:00.000Z");
  });

  test("datas gravadas voltam a ser primeiro e último dia", () => {
    const period = {
      start: f.timestamp(residencyStartFromFirstDay("2027-03-01")),
      end: f.timestamp(residencyEndFromLastDay("2027-03-31")),
    };
    expect(residencyDays(period)).toEqual({ firstDay: "2027-03-01", lastDay: "2027-03-31" });
    expect(residencyDays(undefined)).toBeNull();
  });

  test("valida as datas", () => {
    expect(residencyError("", "2027-03-31")).toMatch(/Informe/);
    expect(residencyError("2027-02-30", "2027-03-31")).toMatch(/inválida/);
    expect(residencyError("2027-04-01", "2027-03-31")).toMatch(/antes/);
    expect(residencyError("2027-03-01", "2027-03-01")).toBeNull();
  });

  test("vencido só a partir do fim, e só para residente com período", () => {
    const p = { uid: "r", role: "residente", residencyPeriod: { start: ts("2027-03-01T03:00:00Z"), end: ts("2027-04-01T03:00:00Z") } };
    expect(isResidencyExpired(p, new Date("2027-04-01T02:59:59Z"))).toBe(false);
    expect(isResidencyExpired(p, new Date("2027-04-01T03:00:00Z"))).toBe(true);
    expect(isResidencyExpired({ uid: "r", role: "residente" })).toBe(false);
    expect(isResidencyExpired({ ...p, role: "medico" }, new Date("2030-01-01"))).toBe(false);
  });
});

describe("aprovação", () => {
  const pending = { uid: "u1", status: "pendente", requestedRole: "residente", specialties: [], activeMode: "hospitalar" };

  test("residente pendente: grava papel, modo, período e revisão", () => {
    const input = { role: "residente", canAllocate: false, specialties: ["onco"], residency: { firstDay: "2027-03-01", lastDay: "2027-03-31" } };
    expect(approvalError("coordenacao", input)).toBeNull();
    const update = buildApprovalUpdate(pending, input, "coord1", f);
    expect(update).toEqual({
      status: "ativo",
      role: "residente",
      canAllocate: false,
      specialties: ["onco"],
      activeMode: "hospitalar",
      residencyPeriod: {
        start: expect.objectContaining({ ts: "2027-03-01T03:00:00.000Z" }),
        end: expect.objectContaining({ ts: "2027-04-01T03:00:00.000Z" }),
      },
      reviewedBy: "coord1",
      reviewedAt: "SERVER_TS",
      updatedAt: "SERVER_TS",
    });
    // Só os campos que as regras deixam a coordenação alterar.
    const allowed = ["status", "role", "canAllocate", "specialties", "supervisorId", "residencyPeriod", "activeMode", "reviewedBy", "reviewedAt", "updatedAt"];
    expect(Object.keys(update).every((k) => allowed.includes(k))).toBe(true);
  });

  test("enfermagem do domiciliar abre no modo Domiciliar", () => {
    const update = buildApprovalUpdate({ ...pending, requestedRole: "enf_domiciliar" }, { role: "enf_domiciliar", canAllocate: false, specialties: [] }, "c", f);
    expect(update.activeMode).toBe("domiciliar");
    expect(update).not.toHaveProperty("residencyPeriod");
  });

  test("mantendo o papel, o modo escolhido pela pessoa fica", () => {
    const active = { uid: "u2", status: "ativo", role: "enfermagem", activeMode: "hospitalar" };
    const update = buildApprovalUpdate(active, { role: "enf_domiciliar", canAllocate: true, specialties: [] }, "c", f);
    expect(update).not.toHaveProperty("activeMode");
  });

  test("deixar de ser residente apaga o período", () => {
    const res = { uid: "u3", status: "ativo", role: "residente", residencyPeriod: { start: ts("2027-03-01T03:00:00Z"), end: ts("2027-04-01T03:00:00Z") } };
    const update = buildApprovalUpdate(res, { role: "medico", canAllocate: false, specialties: [] }, "c", f);
    expect(update.residencyPeriod).toBe("DELETE");
    expect(update.activeMode).toBe("hospitalar");
  });

  test("erros de aprovação", () => {
    expect(approvalError("medico", { role: "medico", canAllocate: false, specialties: [] })).toMatch(/coordenação/);
    expect(approvalError("coordenacao", { role: "admin", canAllocate: false, specialties: [] })).toMatch(/administração/);
    expect(approvalError("coordenacao", { role: "residente", canAllocate: false, specialties: [] })).toMatch(/rodízio/);
    expect(approvalError("admin", { role: "admin", canAllocate: false, specialties: [] })).toBeNull();
  });

  test("valores iniciais partem do papel pedido ou atual", () => {
    expect(approvalDefaults(pending)).toEqual({ role: "residente", canAllocate: false, specialties: [], residency: undefined });
    expect(approvalDefaults({ uid: "c", requestedRole: "coordenador" }).canAllocate).toBe(true);
  });

  test("desativar", () => {
    expect(buildDeactivateUpdate("c", () => "T")).toEqual({ status: "inativo", reviewedBy: "c", reviewedAt: "T", updatedAt: "T" });
  });
});
