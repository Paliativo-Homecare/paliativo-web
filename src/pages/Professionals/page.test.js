import React, { act } from "react";
import { createRoot } from "react-dom/client";
import { AuthContext } from "../../context/AuthContext";
import Professionals from "./index";
import * as service from "../../services/professionalService";

jest.mock("../../services/professionalService", () => ({
  fetchMyProfessionalRole: jest.fn(),
  watchProfessionals: jest.fn(),
  watchSpecialties: jest.fn(),
  approveProfessional: jest.fn(() => Promise.resolve()),
  deactivateProfessional: jest.fn(() => Promise.resolve()),
}));

global.IS_REACT_ACT_ENVIRONMENT = true;

const pendingResident = {
  uid: "r1",
  name: "Residente Teste",
  email: "r@teste.local",
  status: "pendente",
  requestedRole: "residente",
  crm: "000000",
  specialties: [],
  activeMode: "hospitalar",
};

let container;
let root;

async function render(role) {
  service.fetchMyProfessionalRole.mockResolvedValue(role);
  service.watchProfessionals.mockImplementation((status, onData) => {
    onData(status === "pendente" ? [pendingResident] : []);
    return () => {};
  });
  service.watchSpecialties.mockImplementation((onData) => {
    onData([{ id: "onco", name: "Oncologia" }]);
    return () => {};
  });
  container = document.createElement("div");
  document.body.appendChild(container);
  root = createRoot(container);
  await act(async () => {
    root.render(
      <AuthContext.Provider value={{ user: { uid: "coord1" } }}>
        <Professionals />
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

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  jest.clearAllMocks();
});

test("quem não é coordenação nem admin vê o aviso e não vê a lista", async () => {
  await render("medico");
  expect(container.textContent).toMatch(/coordenação e da administração/);
  expect(service.watchProfessionals).not.toHaveBeenCalled();
});

test("coordenação aprova residente só com as duas datas", async () => {
  await render("coordenacao");
  expect(container.textContent).toMatch(/Residente Teste/);
  expect(container.textContent).toMatch(/Pediu: Residente/);

  await act(async () => button("Aprovar").click());
  const approve = () => [...document.querySelectorAll("[role=dialog] button")].find((b) => b.textContent === "Aprovar");
  expect(approve().disabled).toBe(true);

  await act(async () => setInput(document.querySelector("[data-testid=primeiro-dia]"), "2027-03-01"));
  await act(async () => setInput(document.querySelector("[data-testid=ultimo-dia]"), "2027-03-31"));
  const onco = [...document.querySelectorAll("[role=dialog] label")].find((l) => l.textContent === "Oncologia");
  await act(async () => onco.querySelector("input").click());
  expect(approve().disabled).toBe(false);

  await act(async () => approve().click());
  expect(service.approveProfessional).toHaveBeenCalledWith("coordenacao", pendingResident, {
    role: "residente",
    canAllocate: false,
    specialties: ["onco"],
    residency: { firstDay: "2027-03-01", lastDay: "2027-03-31" },
  });
});

test("recusar pede confirmação", async () => {
  await render("admin");
  await act(async () => button("Recusar").click());
  expect(document.body.textContent).toMatch(/perde o acesso ao app na hora/);
  const confirm = [...document.querySelectorAll("[role=dialog] button")].find((b) => b.textContent === "Recusar");
  await act(async () => confirm.click());
  expect(service.deactivateProfessional).toHaveBeenCalledWith("r1");
});
