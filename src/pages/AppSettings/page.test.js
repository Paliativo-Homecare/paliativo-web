import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { AuthContext } from "../../context/AuthContext";
import AppSettings from "./index";
import * as profService from "../../services/professionalService";
import * as service from "../../services/appSettingsService";

jest.mock("../../services/professionalService", () => ({
  fetchMyProfessionalRole: jest.fn(),
}));

jest.mock("../../services/appSettingsService", () => ({
  watchSectors: jest.fn(),
  watchProfessionalSettings: jest.fn(),
  createSector: jest.fn(() => Promise.resolve()),
  updateSector: jest.fn(() => Promise.resolve()),
  setSectorActive: jest.fn(() => Promise.resolve()),
  moveSectorInList: jest.fn(() => Promise.resolve()),
  saveProfessionalSettings: jest.fn(() => Promise.resolve()),
}));

global.IS_REACT_ACT_ENVIRONMENT = true;

const sectors = [
  { id: "s1", name: "5º andar", kind: "andar", building: "", extension: "5501", order: 1, active: true },
  { id: "s2", name: "UTI 2", kind: "uti", building: "", extension: "", order: 2, active: false },
];

let container;
let root;

async function render(role) {
  profService.fetchMyProfessionalRole.mockResolvedValue(role);
  service.watchSectors.mockImplementation((onData) => {
    onData(sectors);
    return () => {};
  });
  service.watchProfessionalSettings.mockImplementation((onData) => {
    onData({
      bedFieldEnabled: true,
      officialRecord: { name: "Tasy", upperCaseHeadings: true, blankLineBetweenSections: true },
    });
    return () => {};
  });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <AuthContext.Provider value={{ user: { uid: "u1" } }}>
        <AppSettings />
      </AuthContext.Provider>,
    );
  });
}

function setInput(input, value) {
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value").set;
  setter.call(input, value);
  input.dispatchEvent(new Event("input", { bubbles: true }));
}

const button = (text) =>
  [...document.querySelectorAll("button")].find((b) => b.textContent.trim() === text);
const byLabel = (label) => document.querySelector(`input[aria-label="${label}"]`);
const click = (el) => act(async () => el.dispatchEvent(new MouseEvent("click", { bubbles: true })));

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  document.body.innerHTML = "";
  jest.clearAllMocks();
});

test("quem não é gestor vê só o aviso", async () => {
  await render("medico");
  expect(document.body.textContent).toMatch(/coordenação e da administração/);
  expect(service.watchSectors).not.toHaveBeenCalled();
});

test("coordenação cria setor, mas não altera config/profissional", async () => {
  await render("coordenacao");
  expect(document.body.textContent).toMatch(/5º andar/);
  expect(document.body.textContent).toMatch(/Inativo/);
  expect(document.body.textContent).toMatch(/Só a administração altera/);
  expect(button("Salvar configuração")).toBeUndefined();

  await click(button("Novo setor"));
  await act(async () => setInput(byLabel("Nome do setor"), "7º andar"));
  await act(async () => setInput(byLabel("Ramal"), "7701"));
  await click(button("Salvar setor"));
  expect(service.createSector).toHaveBeenCalledWith(
    expect.objectContaining({ name: "7º andar", kind: "andar", extension: "7701" }),
    sectors,
  );
});

test("nome repetido não chega ao serviço", async () => {
  await render("coordenacao");
  await click(button("Novo setor"));
  await act(async () => setInput(byLabel("Nome do setor"), "5º ANDAR"));
  await click(button("Salvar setor"));
  expect(document.body.textContent).toMatch(/Já existe um setor/);
  expect(service.createSector).not.toHaveBeenCalled();
});

test("desativar e subir setor", async () => {
  await render("admin");
  await click(button("Desativar"));
  expect(service.setSectorActive).toHaveBeenCalledWith(sectors[0], false);
  await click(document.querySelector('button[aria-label="Subir UTI 2"]'));
  expect(service.moveSectorInList).toHaveBeenCalledWith(sectors, "s2", -1);
});

test("admin desliga o leito, troca o registro e vê a prévia", async () => {
  await render("admin");
  const preview = () => document.querySelector('[data-testid="official-record-preview"]').textContent;
  expect(preview()).toMatch(/^SUBJETIVO:/);
  await click(byLabel("Mostrar o campo leito"));
  await act(async () => setInput(byLabel("Nome do registro oficial"), "MV Soul"));
  await click(byLabel("Títulos em maiúsculas"));
  expect(preview()).toMatch(/^Subjetivo:/);
  expect(document.body.textContent).toMatch(/Copiar para o MV Soul/);
  await click(button("Salvar configuração"));
  expect(service.saveProfessionalSettings).toHaveBeenCalledWith({
    bedFieldEnabled: false,
    officialRecord: { name: "MV Soul", upperCaseHeadings: false, blankLineBetweenSections: true },
  });
});
