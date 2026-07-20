import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Box, Button, Chip, Divider, Slider as MUISlider, TextField, Typography,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import { Field } from "../types/form";
import { computePages } from "../utils/pagination";

// ─── tipos ────────────────────────────────────────────────────────────────────

type IntroPageProp = { title: string; content: string; showAlways?: boolean };

type Props = {
  title?: string;
  fields: Field[];
  isPaginated?: boolean;
  introPage?: IntroPageProp;
  fontSize?: "small" | "medium" | "large" | "xlarge";
};

// ─── cores (espelhando o tema do app mobile) ──────────────────────────────────

const C = {
  primary: "#6200ee",
  primaryContainer: "rgba(98,0,238,0.10)",
  onPrimaryContainer: "#21005D",
  background: "#f6f6f6",
  surface: "#ffffff",
  outline: "rgba(0,0,0,0.23)",
  outlineVariant: "rgba(0,0,0,0.12)",
  onSurface: "#1c1b1f",
  onSurfaceVariant: "#49454f",
  secondary: "#8E9BAD",
};

// ─── tamanho de fonte ─────────────────────────────────────────────────────────

const FONT_SIZE_MAP: Record<string, number> = {
  small: 13,
  medium: 15,
  large: 18,
  xlarge: 22,
};

// tamanho do título/ícone específico do bloco de Seção — escala independente do fontSize global
const SECTION_SIZE_MAP: Record<string, number> = {
  small: 18,
  medium: 22,
  large: 28,
  xlarge: 34,
};

// ─── frame do celular ─────────────────────────────────────────────────────────

const PhoneFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box
    sx={{
      width: 380,
      height: 760,
      borderRadius: 6,
      border: "10px solid #111",
      boxShadow: "0 12px 40px rgba(0,0,0,0.35)",
      overflow: "hidden",
      bgcolor: C.background,
      position: "sticky",
      top: 16,
      display: "flex",
      flexDirection: "column",
    }}
  >
    {children}
  </Box>
);

// ─── AppBar (idêntico ao app) ─────────────────────────────────────────────────

const AppBarSim: React.FC<{
  title: string;
  onInfoClick?: () => void;
  progress?: { current: number; total: number };
}> = ({ title, onInfoClick, progress }) => (
  <Box sx={{ bgcolor: C.primary, flexShrink: 0 }}>
    <Box sx={{ display: "flex", alignItems: "center", px: 2, pt: 1.5, pb: progress ? 0.5 : 1.5, gap: 1 }}>
      <Typography sx={{ color: "rgba(255,255,255,0.85)", fontSize: "20px", lineHeight: 1, mr: 0.5 }}>←</Typography>
      <Typography
        sx={{ flex: 1, color: "#fff", fontWeight: 700, fontSize: "17px", lineHeight: 1.3 }}
        noWrap
      >
        {title}
      </Typography>
      {onInfoClick && (
        <InfoOutlinedIcon
          fontSize="small"
          sx={{ color: "#fff", cursor: "pointer", opacity: 0.9, "&:hover": { opacity: 1 } }}
          onClick={onInfoClick}
        />
      )}
    </Box>

    {progress && (
      <Box sx={{ px: 2.5, pb: 2, pt: 0.5, display: "flex", alignItems: "center", gap: 1.5 }}>
        <Box sx={{ flex: 1, height: 6, bgcolor: "rgba(255,255,255,0.3)", borderRadius: 3, overflow: "hidden" }}>
          <Box
            sx={{
              height: "100%", bgcolor: "#fff", borderRadius: 3,
              width: `${Math.min(100, (progress.current / progress.total) * 100)}%`,
              transition: "width 0.3s ease",
            }}
          />
        </Box>
        <Box sx={{ bgcolor: "rgba(255,255,255,0.2)", borderRadius: 1.5, px: 1.5, py: 0.5, textAlign: "center", minWidth: 60 }}>
          <Typography sx={{ fontSize: 9, fontWeight: 700, color: "#fff", textTransform: "uppercase", letterSpacing: 0.8, lineHeight: 1.3 }}>
            Questão
          </Typography>
          <Typography sx={{ fontSize: 14, fontWeight: 800, color: "#fff", lineHeight: 1.2 }}>
            {progress.current}/{progress.total}
          </Typography>
        </Box>
      </Box>
    )}
  </Box>
);

// ─── cabeçalho de pergunta ────────────────────────────────────────────────────

const QuestionHeader: React.FC<{ field: Field; baseSize: number }> = ({ field, baseSize }) => (
  <Box sx={{ mb: 1.5 }}>
    <Box sx={{ display: "flex", alignItems: "flex-start", gap: 1 }}>
      {field.icon && (
        <Typography sx={{ fontSize: baseSize * 1.5, lineHeight: 1.3, flexShrink: 0 }}>
          {field.icon}
        </Typography>
      )}
      <Typography sx={{ fontSize: baseSize + 1, fontWeight: 700, color: C.onSurface, lineHeight: 1.4, flex: 1 }}>
        {field.displayText}
      </Typography>
    </Box>
    {field.label && (
      <Typography sx={{ fontSize: baseSize - 1, color: C.secondary, mt: 0.5, lineHeight: 1.4 }}>
        {field.label}
      </Typography>
    )}
  </Box>
);

// ─── card de campo (surface branco com sombra leve) ──────────────────────────
// IMPORTANTE: deve ficar FORA de FieldRendererPreview para evitar remount a cada render

const FieldCard: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box sx={{ bgcolor: C.surface, borderRadius: "16px", p: 2.5, mb: 2, boxShadow: "0 1px 4px rgba(0,0,0,0.08)" }}>
    {children}
  </Box>
);

// ─── rodapé de navegação ──────────────────────────────────────────────────────

const NavFooter: React.FC<{
  showPrev: boolean;
  isLast: boolean;
  onPrev: () => void;
  onNext: () => void;
}> = ({ showPrev, isLast, onPrev, onNext }) => (
  <Box
    sx={{
      flexShrink: 0,
      display: "flex", gap: 1.5, px: 2.5, pt: 1.5, pb: 2.5,
      bgcolor: C.surface,
      borderTop: `1px solid ${C.outlineVariant}`,
    }}
  >
    {showPrev && (
      <Button
        variant="outlined"
        onClick={onPrev}
        sx={{
          flex: 1, borderRadius: "24px", height: 48,
          fontWeight: 600, fontSize: "14px",
          borderColor: C.primary, color: C.primary,
          "&:hover": { borderColor: C.primary, bgcolor: C.primaryContainer },
        }}
      >
        ← Anterior
      </Button>
    )}
    <Button
      variant="contained"
      onClick={onNext}
      sx={{
        flex: 1, borderRadius: "24px", height: 48,
        fontWeight: 700, fontSize: "15px",
        bgcolor: C.primary,
        "&:hover": { bgcolor: "#5000ca" },
        boxShadow: "none",
      }}
    >
      {isLast ? "✓ Finalizar" : "Próximo →"}
    </Button>
  </Box>
);

// ─── renderização individual de campo ─────────────────────────────────────────

const FieldRendererPreview: React.FC<{
  field: Field;
  value: any;
  onChange: (v: any) => void;
  baseSize: number;
  compact?: boolean;
}> = ({ field, value, onChange, baseSize, compact }) => {

  // hooks sempre no topo (antes de early returns)
  const [selectOpen, setSelectOpen] = useState(false);

  const freeTextSet = new Set(field.freeTextOptions ?? []);
  const isFreeText = (label: string) => freeTextSet.has(label);

  // opção "ativa" (valor único: select/list/card-select) — não pode ser `value === opt.label`
  // porque, numa opção de campo livre, `value` vira o texto digitado, não o label da opção
  const [activeOptionLabel, setActiveOptionLabel] = useState<string | null>(() => {
    if (value === undefined || value === null || value === "") return null;
    const direct = (field.options ?? []).find((o) => o.label === value);
    if (direct) return direct.label;
    return field.freeTextOptions?.length ? field.freeTextOptions[0] : null;
  });
  const [freeTextValue, setFreeTextValue] = useState<string>(() => {
    if (activeOptionLabel && isFreeText(activeOptionLabel) && value !== activeOptionLabel) {
      return String(value ?? "");
    }
    return "";
  });

  // texto digitado por opção de campo livre marcada (checkbox — valor múltiplo)
  const [freeTextValues, setFreeTextValues] = useState<Record<string, string>>(() => {
    const arr: string[] = Array.isArray(value) ? value : [];
    const normalLabels = new Set((field.options ?? []).filter((o) => !isFreeText(o.label)).map((o) => o.label));
    const unmatched = arr.filter((v) => !normalLabels.has(v));
    const freeOpts = field.freeTextOptions ?? [];
    const init: Record<string, string> = {};
    unmatched.forEach((v, i) => { if (freeOpts[i]) init[freeOpts[i]] = v; });
    return init;
  });

  // ── SECTION ── mensagem centralizada, título e texto com tamanho/estilo independentes.
  // Em modo compacto (agrupada com outras perguntas na mesma página paginada), usa um
  // tratamento bem menor — o "banner cheio" só faz sentido quando a seção está sozinha na tela.
  if (field.type === "section") {
    const scale = compact ? 0.7 : 1;
    const titleSize = (SECTION_SIZE_MAP[field.sectionTitleSize ?? "medium"] ?? SECTION_SIZE_MAP.medium) * scale;
    const textSize = (FONT_SIZE_MAP[field.sectionTextSize ?? "medium"] ?? FONT_SIZE_MAP.medium) * scale;
    return (
      <Box
        sx={{
          bgcolor: C.primary, borderRadius: compact ? "14px" : "20px", p: compact ? 1.75 : 3, mb: 2, width: "100%",
          display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center",
        }}
      >
        {field.icon && (
          <Typography sx={{ fontSize: titleSize * 1.6, lineHeight: 1.2, mb: 1 }}>
            {field.icon}
          </Typography>
        )}
        <Typography sx={{ fontSize: titleSize, fontWeight: 700, color: "#fff", lineHeight: 1.3, mb: field.description ? 1 : 0 }}>
          {field.displayText || "Seção"}
        </Typography>
        {field.description && (
          <Typography
            sx={{
              fontSize: textSize,
              color: field.sectionTextColor || "rgba(255,255,255,0.85)",
              fontWeight: field.sectionTextBold ? 700 : 400,
              fontStyle: field.sectionTextItalic ? "italic" : "normal",
              lineHeight: 1.5,
            }}
          >
            {field.description}
          </Typography>
        )}
      </Box>
    );
  }

  // helper inline para texto de ajuda (não é componente — evita remount)
  const helperText = field.description ? (
    <Typography sx={{ fontSize: `${baseSize - 2}px`, color: C.onSurfaceVariant, mt: 1, lineHeight: 1.4 }}>
      {field.description}
    </Typography>
  ) : null;

  // ── TEXT / NUMBER ──
  if (field.type === "text" || field.type === "number") {
    return (
      <FieldCard>
        {field.icon && (
          <Typography sx={{ fontSize: baseSize * 1.5, mb: 1 }}>{field.icon}</Typography>
        )}
        <TextField
          fullWidth
          variant="outlined"
          label={field.displayText}
          size="small"
          type={field.type === "number" ? "number" : "text"}
          value={value ?? ""}
          onChange={(e) => {
            if (field.type === "number") {
              const n = parseFloat(e.target.value);
              onChange(Number.isFinite(n) ? n : "");
            } else {
              onChange(e.target.value);
            }
          }}
          helperText={field.description || undefined}
          sx={{
            "& .MuiOutlinedInput-root": {
              bgcolor: C.surface,
              fontSize: `${baseSize}px`,
              "& fieldset": { borderColor: C.outline },
              "&:hover fieldset": { borderColor: C.primary },
              "&.Mui-focused fieldset": { borderColor: C.primary, borderWidth: "2px" },
            },
            "& .MuiInputLabel-root": { fontSize: `${baseSize}px` },
            "& .MuiInputLabel-root.Mui-focused": { color: C.primary },
          }}
        />
      </FieldCard>
    );
  }

  // ── SELECT ──
  if (field.type === "select") {
    return (
      <FieldCard>
        <QuestionHeader field={field} baseSize={baseSize} />
        <Box
          onClick={() => setSelectOpen((v) => !v)}
          sx={{
            display: "flex", alignItems: "center", justifyContent: "space-between",
            px: 2, py: 1.75, borderRadius: "12px",
            border: `1.5px solid ${selectOpen ? C.primary : C.outline}`,
            bgcolor: C.surface, cursor: "pointer",
            mb: selectOpen ? 0.75 : 0,
            transition: "border-color 0.15s",
          }}
        >
          <Typography sx={{ fontSize: `${baseSize}px`, color: value ? C.onSurface : C.onSurfaceVariant }}>
            {value || "Selecione..."}
          </Typography>
          <Typography sx={{ color: C.onSurfaceVariant, fontSize: "18px", lineHeight: 1 }}>
            {selectOpen ? "▴" : "▾"}
          </Typography>
        </Box>

        {selectOpen && (
          <Box sx={{ border: `1px solid ${C.outlineVariant}`, borderRadius: "14px", overflow: "hidden", mb: 0.5 }}>
            {(field.options ?? []).map((opt, i) => {
              const sel = activeOptionLabel === opt.label;
              return (
                <Box
                  key={i}
                  onClick={() => { setActiveOptionLabel(opt.label); onChange(opt.label); setSelectOpen(false); }}
                  sx={{
                    px: 2, py: 1.625, display: "flex", alignItems: "center", gap: 1,
                    bgcolor: sel ? "rgba(98,0,238,0.08)" : "transparent",
                    borderBottom: i < (field.options?.length ?? 1) - 1 ? `1px solid ${C.outlineVariant}` : "none",
                    cursor: "pointer",
                    "&:hover": { bgcolor: sel ? "rgba(98,0,238,0.08)" : "rgba(0,0,0,0.04)" },
                  }}
                >
                  {opt.icon && <Typography sx={{ fontSize: 18 }}>{opt.icon}</Typography>}
                  <Typography sx={{
                    fontSize: `${baseSize}px`, fontWeight: sel ? 600 : 400,
                    color: sel ? C.primary : C.onSurface, flex: 1,
                  }}>
                    {opt.label}
                  </Typography>
                </Box>
              );
            })}
          </Box>
        )}
        {activeOptionLabel && isFreeText(activeOptionLabel) && (
          <TextField
            fullWidth
            size="small"
            placeholder="Digite sua resposta"
            value={freeTextValue}
            onChange={(e) => { setFreeTextValue(e.target.value); onChange(e.target.value); }}
            sx={{ mt: 1, "& .MuiOutlinedInput-root": { bgcolor: C.surface, fontSize: `${baseSize}px` } }}
          />
        )}
        {helperText}
      </FieldCard>
    );
  }

  // ── DATE ──
  if (field.type === "date") {
    return (
      <FieldCard>
        <QuestionHeader field={field} baseSize={baseSize} />
        <Box
          sx={{
            display: "flex", alignItems: "center", gap: 1.5,
            px: 2, py: 1.75, borderRadius: "12px",
            border: `1.5px solid ${C.outline}`, bgcolor: C.surface,
          }}
        >
          <Typography sx={{ fontSize: "22px" }}>📅</Typography>
          <Typography sx={{ fontSize: `${baseSize}px`, color: value ? C.onSurface : C.onSurfaceVariant }}>
            {value
              ? new Date(value).toLocaleDateString("pt-BR", { day: "2-digit", month: "long", year: "numeric" })
              : "Selecione uma data"}
          </Typography>
        </Box>
        {helperText}
      </FieldCard>
    );
  }

  // ── SLIDER ──
  if (field.type === "slider") {
    const min = Number(field.min ?? 0);
    const max = Number(field.max ?? 10);
    const current = Number(value ?? min);
    return (
      <FieldCard>
        <QuestionHeader field={field} baseSize={baseSize} />
        <Box sx={{ display: "flex", justifyContent: "center", mb: 2 }}>
          <Box sx={{
            bgcolor: C.primary, borderRadius: "24px",
            px: 3.5, py: 1.25, minWidth: 72, textAlign: "center",
          }}>
            <Typography sx={{ fontSize: "26px", fontWeight: 700, color: "#fff", lineHeight: 1 }}>
              {current}
            </Typography>
          </Box>
        </Box>
        <MUISlider
          value={current}
          min={min}
          max={max}
          step={1}
          onChange={(_, v) => onChange(v)}
          sx={{
            color: C.primary,
            height: 6,
            "& .MuiSlider-rail": { bgcolor: "rgba(0,0,0,0.15)", opacity: 1 },
            "& .MuiSlider-thumb": { width: 22, height: 22, boxShadow: "none" },
          }}
        />
        <Box sx={{ display: "flex", justifyContent: "space-between", mt: 0.25 }}>
          <Typography sx={{ fontSize: `${baseSize - 2}px`, color: C.onSurfaceVariant }}>{min}</Typography>
          <Typography sx={{ fontSize: `${baseSize - 2}px`, color: C.onSurfaceVariant }}>{max}</Typography>
        </Box>
        {helperText}
      </FieldCard>
    );
  }

  // ── LIST (radio) ──
  if (field.type === "list") {
    return (
      <FieldCard>
        <QuestionHeader field={field} baseSize={baseSize} />
        {(field.options ?? []).map((opt, i) => {
          const selected = activeOptionLabel === opt.label;
          return (
            <Box key={i}>
            <Box
              onClick={() => { setActiveOptionLabel(opt.label); onChange(opt.label); }}
              sx={{
                display: "flex", alignItems: "center",
                px: 2, py: 1.75, borderRadius: "14px",
                border: `1.5px solid ${selected ? C.primary : C.outlineVariant}`,
                bgcolor: selected ? C.primaryContainer : C.surface,
                cursor: "pointer", mb: 1, transition: "all 0.15s",
              }}
            >
              {/* Radio dot */}
              <Box sx={{
                width: 22, height: 22, borderRadius: "50%",
                border: `2px solid ${selected ? C.primary : C.outline}`,
                bgcolor: selected ? C.primary : "transparent",
                mr: 1.75, flexShrink: 0,
                display: "flex", alignItems: "center", justifyContent: "center",
              }}>
                {selected && <Box sx={{ width: 8, height: 8, borderRadius: "50%", bgcolor: "#fff" }} />}
              </Box>
              {opt.icon && <Typography sx={{ fontSize: 18, mr: 1 }}>{opt.icon}</Typography>}
              <Typography sx={{
                fontSize: `${baseSize}px`, fontWeight: selected ? 600 : 400,
                color: selected ? C.onPrimaryContainer : C.onSurface,
                lineHeight: "22px", flex: 1,
              }}>
                {opt.label}
              </Typography>
            </Box>
            {selected && isFreeText(opt.label) && (
              <TextField
                fullWidth
                size="small"
                placeholder="Digite sua resposta"
                value={freeTextValue}
                onChange={(e) => { setFreeTextValue(e.target.value); onChange(e.target.value); }}
                sx={{ mb: 1, "& .MuiOutlinedInput-root": { bgcolor: C.surface, fontSize: `${baseSize}px` } }}
              />
            )}
            </Box>
          );
        })}
        {helperText}
      </FieldCard>
    );
  }

  // ── CHECKBOX ──
  if (field.type === "checkbox") {
    const arr = Array.isArray(value) ? (value as string[]) : [];

    if ((field.options ?? []).length > 0) {
      return (
        <FieldCard>
          <QuestionHeader field={field} baseSize={baseSize} />
          {(field.options ?? []).map((opt, i) => {
            const optionIsFreeText = isFreeText(opt.label);
            const checked = optionIsFreeText
              ? Object.prototype.hasOwnProperty.call(freeTextValues, opt.label)
              : arr.includes(opt.label);
            return (
              <Box key={i}>
              <Box
                onClick={() => {
                  if (optionIsFreeText) {
                    if (checked) {
                      const text = freeTextValues[opt.label] ?? "";
                      const next = { ...freeTextValues };
                      delete next[opt.label];
                      setFreeTextValues(next);
                      onChange(arr.filter((v) => v !== text));
                    } else {
                      setFreeTextValues((prev) => ({ ...prev, [opt.label]: "" }));
                    }
                    return;
                  }
                  onChange(checked ? arr.filter((v) => v !== opt.label) : [...arr, opt.label]);
                }}
                sx={{
                  display: "flex", alignItems: "center",
                  px: 2, py: 1.75, borderRadius: "14px",
                  border: `1.5px solid ${checked ? C.primary : C.outlineVariant}`,
                  bgcolor: checked ? C.primaryContainer : C.surface,
                  cursor: "pointer", mb: 1, transition: "all 0.15s",
                }}
              >
                {/* Checkbox square */}
                <Box sx={{
                  width: 22, height: 22, borderRadius: "6px",
                  border: `2px solid ${checked ? C.primary : C.outline}`,
                  bgcolor: checked ? C.primary : "transparent",
                  mr: 1.75, flexShrink: 0,
                  display: "flex", alignItems: "center", justifyContent: "center",
                }}>
                  {checked && (
                    <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#fff", lineHeight: 1 }}>✓</Typography>
                  )}
                </Box>
                {opt.icon && <Typography sx={{ fontSize: 18, mr: 1 }}>{opt.icon}</Typography>}
                <Typography sx={{
                  fontSize: `${baseSize}px`, fontWeight: checked ? 600 : 400,
                  color: checked ? C.onPrimaryContainer : C.onSurface,
                  lineHeight: "22px", flex: 1,
                }}>
                  {opt.label}
                </Typography>
              </Box>
              {checked && optionIsFreeText && (
                <TextField
                  fullWidth
                  size="small"
                  placeholder="Digite sua resposta"
                  value={freeTextValues[opt.label] ?? ""}
                  onChange={(e) => {
                    const text = e.target.value;
                    const normalLabels = new Set((field.options ?? []).filter((o) => !isFreeText(o.label)).map((o) => o.label));
                    const currentNormalChecked = arr.filter((v) => normalLabels.has(v));
                    const nextFreeTextValues = { ...freeTextValues, [opt.label]: text };
                    const contributions = Object.values(nextFreeTextValues).filter((v) => v.trim() !== "");
                    setFreeTextValues(nextFreeTextValues);
                    onChange([...currentNormalChecked, ...contributions]);
                  }}
                  sx={{ mb: 1, "& .MuiOutlinedInput-root": { bgcolor: C.surface, fontSize: `${baseSize}px` } }}
                />
              )}
              </Box>
            );
          })}
          {helperText}
        </FieldCard>
      );
    }

    // checkbox único (sem opções)
    return (
      <FieldCard>
        <Box
          onClick={() => onChange(!value)}
          sx={{
            display: "flex", alignItems: "center",
            px: 2, py: 1.75, borderRadius: "14px",
            border: `1.5px solid ${value ? C.primary : C.outlineVariant}`,
            bgcolor: value ? C.primaryContainer : C.surface,
            cursor: "pointer",
          }}
        >
          <Box sx={{
            width: 22, height: 22, borderRadius: "6px",
            border: `2px solid ${value ? C.primary : C.outline}`,
            bgcolor: value ? C.primary : "transparent",
            mr: 1.75, flexShrink: 0,
            display: "flex", alignItems: "center", justifyContent: "center",
          }}>
            {value && (
              <Typography sx={{ fontSize: "13px", fontWeight: 700, color: "#fff", lineHeight: 1 }}>✓</Typography>
            )}
          </Box>
          <Typography sx={{ fontSize: `${baseSize}px`, color: value ? C.onPrimaryContainer : C.onSurface, lineHeight: "22px" }}>
            {field.displayText}
          </Typography>
        </Box>
        {helperText}
      </FieldCard>
    );
  }

  // ── CARD-SELECT ──
  if (field.type === "card-select") {
    return (
      <FieldCard>
        <QuestionHeader field={field} baseSize={baseSize} />
        <Box sx={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 1 }}>
          {(field.options ?? []).map((opt, i) => {
            const selected = activeOptionLabel === opt.label;
            return (
              <Box
                key={i}
                onClick={() => { setActiveOptionLabel(opt.label); onChange(opt.label); }}
                sx={{
                  border: `2px solid ${selected ? C.primary : C.outlineVariant}`,
                  borderRadius: "14px", p: 1.5, cursor: "pointer",
                  display: "flex", flexDirection: "column", alignItems: "center",
                  bgcolor: selected ? C.primaryContainer : C.surface,
                  boxShadow: selected ? `0 0 0 1px ${C.primary}` : "none",
                  transition: "all 0.15s",
                }}
              >
                {opt.image && (
                  <Box
                    component="img"
                    src={opt.image}
                    sx={{ width: "100%", height: 60, objectFit: "cover", borderRadius: "8px", mb: 0.75 }}
                  />
                )}
                {opt.icon && (
                  <Typography sx={{ fontSize: 28, lineHeight: 1.3 }}>{opt.icon}</Typography>
                )}
                <Typography sx={{
                  fontSize: `${baseSize - 1}px`, fontWeight: selected ? 600 : 400,
                  color: selected ? C.onPrimaryContainer : C.onSurface,
                  textAlign: "center", mt: 0.5, lineHeight: 1.3,
                }}>
                  {opt.label}
                </Typography>
              </Box>
            );
          })}
        </Box>
        {activeOptionLabel && isFreeText(activeOptionLabel) && (
          <TextField
            fullWidth
            size="small"
            placeholder="Digite sua resposta"
            value={freeTextValue}
            onChange={(e) => { setFreeTextValue(e.target.value); onChange(e.target.value); }}
            sx={{ mt: 1.5, "& .MuiOutlinedInput-root": { bgcolor: C.surface, fontSize: `${baseSize}px` } }}
          />
        )}
        {helperText}
      </FieldCard>
    );
  }

  return null;
};

// ─── componente principal ─────────────────────────────────────────────────────

const MobilePreview: React.FC<Props> = ({
  title = "Questionário",
  fields,
  isPaginated = false,
  introPage,
  fontSize = "medium",
}) => {
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [cursor, setCursor] = useState(0);
  const [showIntro, setShowIntro] = useState(false);

  // 3a — branching
  const [branchHistory, setBranchHistory] = useState<string[]>([]);
  const [branchFinished, setBranchFinished] = useState(false);

  const baseSize = FONT_SIZE_MAP[fontSize] ?? 15;

  const hasBranching = useMemo(
    () => fields.some((f) => f.branchMap && Object.keys(f.branchMap).length > 0),
    [fields]
  );

  // mostra intro quando tem conteúdo
  useEffect(() => {
    if (introPage?.title || introPage?.content) {
      setShowIntro(true);
      setCursor(0);
    } else {
      setShowIntro(false);
    }
  }, [introPage?.title, introPage?.content]);

  // inicializa branching
  useEffect(() => {
    if (!hasBranching) return;
    const first = fields[0];
    if (first?.id) { setBranchHistory([first.id]); setBranchFinished(false); }
  }, [hasBranching, fields]);

  const handleBranchNext = useCallback(() => {
    const currentId = branchHistory[branchHistory.length - 1];
    const currentField = fields.find((f) => f.id === currentId);
    if (!currentField) return;

    const answer = answers[currentField.variableName];
    const answerKey = Array.isArray(answer) ? String(answer[0] ?? "") : String(answer ?? "");
    const target = currentField.branchMap?.[answerKey] ?? "__next__";

    if (target === "__end__") { setBranchFinished(true); return; }

    const currentIdx = fields.findIndex((f) => f.id === currentId);
    const nextField =
      target === "__next__"
        ? fields.slice(currentIdx + 1).find((f) => f.id)
        : fields.find((f) => f.variableName === target);

    if (!nextField?.id) { setBranchFinished(true); return; }
    setBranchHistory((prev) => [...prev, nextField.id!]);
  }, [branchHistory, fields, answers]);

  const handleBranchBack = useCallback(() => {
    if (branchHistory.length <= 1) return;
    setBranchHistory((prev) => prev.slice(0, -1));
    setBranchFinished(false);
  }, [branchHistory]);

  const hasInfoButton = !!introPage?.showAlways && !showIntro && (introPage?.title || introPage?.content);

  // ── tela de intro ──────────────────────────────────────────────────────────
  if (showIntro) {
    return (
      <PhoneFrame>
        <AppBarSim title={title} />
        <Box sx={{ flex: 1, overflowY: "auto", p: 2.5, display: "flex", flexDirection: "column" }}>
          {introPage?.title && (
            <Typography sx={{ fontSize: baseSize + 3, fontWeight: 700, color: C.onSurface, mb: 2, lineHeight: 1.3 }}>
              {introPage.title}
            </Typography>
          )}
          {introPage?.content && (
            <Typography sx={{ flex: 1, fontSize: `${baseSize}px`, color: C.onSurface, whiteSpace: "pre-wrap", lineHeight: 1.7, mb: 2 }}>
              {introPage.content}
            </Typography>
          )}
          {introPage?.showAlways && (
            <Typography sx={{ fontSize: `${baseSize - 2}px`, color: C.secondary, mb: 1.5, display: "flex", alignItems: "center", gap: 0.5 }}>
              <InfoOutlinedIcon sx={{ fontSize: 14 }} />
              Disponível para revisita durante o questionário
            </Typography>
          )}
        </Box>
        <Box sx={{ flexShrink: 0, px: 2.5, pt: 1.5, pb: 2.5, bgcolor: C.surface, borderTop: `1px solid ${C.outlineVariant}` }}>
          <Button
            variant="contained" fullWidth
            onClick={() => setShowIntro(false)}
            sx={{ borderRadius: "24px", height: 48, fontWeight: 700, fontSize: "15px", bgcolor: C.primary, boxShadow: "none" }}
          >
            Começar
          </Button>
        </Box>
      </PhoneFrame>
    );
  }

  // ── modo branching ─────────────────────────────────────────────────────────
  if (hasBranching) {
    const currentId = branchHistory[branchHistory.length - 1];
    const currentField = fields.find((f) => f.id === currentId);
    const isFirst = branchHistory.length <= 1;

    if (branchFinished) {
      return (
        <PhoneFrame>
          <AppBarSim title={title} onInfoClick={hasInfoButton ? () => setShowIntro(true) : undefined} />
          <Box sx={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", p: 3 }}>
            <Typography sx={{ fontSize: 40, mb: 1 }}>✅</Typography>
            <Typography sx={{ fontSize: baseSize + 3, fontWeight: 700, color: C.onSurface, mb: 0.5, textAlign: "center" }}>
              Questionário concluído
            </Typography>
            <Typography sx={{ fontSize: `${baseSize}px`, color: C.secondary, textAlign: "center" }}>
              Respostas registradas com sucesso.
            </Typography>
          </Box>
          <Box sx={{ flexShrink: 0, px: 2.5, pt: 1.5, pb: 2.5, bgcolor: C.surface, borderTop: `1px solid ${C.outlineVariant}` }}>
            <Button
              variant="outlined" fullWidth onClick={handleBranchBack}
              sx={{ borderRadius: "24px", height: 48, borderColor: C.primary, color: C.primary }}
            >
              ← Voltar
            </Button>
          </Box>
        </PhoneFrame>
      );
    }

    return (
      <PhoneFrame>
        <AppBarSim
          title={title}
          onInfoClick={hasInfoButton ? () => setShowIntro(true) : undefined}
          progress={{ current: branchHistory.length, total: fields.length }}
        />
        <Box
          sx={
            currentField?.type === "section"
              ? { flex: 1, overflowY: "auto", p: 1.5, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }
              : { flex: 1, overflowY: "auto", p: 1.5 }
          }
        >
          {!currentField ? (
            <Typography color="text.secondary">Campo não encontrado</Typography>
          ) : (
            <>
              <FieldRendererPreview
                key={currentField.id}
                field={currentField}
                value={answers[currentField.variableName]}
                onChange={(v) => setAnswers((prev) => ({ ...prev, [currentField.variableName]: v }))}
                baseSize={baseSize}
              />
              {currentField.branchMap && Object.keys(currentField.branchMap).length > 0 && (
                <Box sx={{ mb: 1 }}>
                  {Object.entries(currentField.branchMap).map(([opt, target]) => {
                    const tf = target === "__end__" ? null : fields.find((f) => f.variableName === target);
                    return (
                      <Chip
                        key={opt}
                        size="small" variant="outlined" color="primary"
                        label={`"${opt}" → ${target === "__end__" ? "Finalizar" : (tf?.displayText || target)}`}
                        sx={{ mr: 0.5, mb: 0.5, fontSize: "0.65rem" }}
                      />
                    );
                  })}
                </Box>
              )}
            </>
          )}
        </Box>
        <NavFooter showPrev={!isFirst} isLast={false} onPrev={handleBranchBack} onNext={handleBranchNext} />
      </PhoneFrame>
    );
  }

  // ── tela de questionário normal ────────────────────────────────────────────
  // sem paginação: uma pergunta por vez (espelha QuestionnaireDetailScreen no app quando
  // !isPaginated). Com paginação: agrupa por página (computePages), espelhando o app quando
  // isPaginated — cada página pode ter uma quantidade diferente de perguntas.
  const pages = computePages(fields, isPaginated);
  const currentPageFields = pages[cursor] ?? [];
  const isLastPage = cursor >= pages.length - 1;
  const progress = pages.length > 0 ? { current: cursor + 1, total: pages.length } : undefined;

  return (
    <PhoneFrame>
      <AppBarSim
        title={title}
        onInfoClick={hasInfoButton ? () => setShowIntro(true) : undefined}
        progress={progress}
      />
      <Box
        sx={
          currentPageFields.length === 1 && currentPageFields[0]?.type === "section"
            ? { flex: 1, overflowY: "auto", p: 1.5, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }
            : { flex: 1, overflowY: "auto", p: 1.5 }
        }
      >
        {fields.length === 0 ? (
          <Box sx={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", height: "100%", gap: 1 }}>
            <Typography sx={{ fontSize: 32 }}>📋</Typography>
            <Typography sx={{ fontSize: `${baseSize}px`, color: C.secondary, textAlign: "center" }}>
              Adicione campos ao questionário para visualizar o preview.
            </Typography>
          </Box>
        ) : (
          currentPageFields.map((f, i) => (
            <FieldRendererPreview
              key={f.id ?? `idx-${i}`}
              field={f}
              value={answers[f.variableName]}
              onChange={(v) => setAnswers((prev) => ({ ...prev, [f.variableName]: v }))}
              baseSize={baseSize}
              compact={currentPageFields.length > 1}
            />
          ))
        )}
      </Box>

      {fields.length > 0 && (
        <NavFooter
          showPrev={cursor > 0}
          isLast={isLastPage}
          onPrev={() => setCursor((c) => Math.max(0, c - 1))}
          onNext={() => {
            if (isLastPage) console.log("Finalizar → respostas:", answers);
            else setCursor((c) => Math.min(pages.length - 1, c + 1));
          }}
        />
      )}
    </PhoneFrame>
  );
};

export default MobilePreview;
