import { FieldOption } from "../../types/form";

export function normalizeOptions(raw: (string | FieldOption)[]): FieldOption[] {
  return raw.map((o) => {
    const opt = typeof o === "string" ? { label: o } : o;
    return opt.id ? opt : { ...opt, id: crypto.randomUUID() };
  });
}
