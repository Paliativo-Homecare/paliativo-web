import { useMemo, useState } from "react";
import {
  Box, Card, Typography, Button, TextField, MenuItem, Select, FormControl,
  InputLabel, Slider as MUISlider, FormControlLabel, Divider, List, ListItemButton, ListItemText, 
  Checkbox as MUICheckbox, FormGroup
} from "@mui/material";


type FieldType = "text" | "number" | "select" | "date" | "slider" | "checkbox" | 'list';
type Field = {
  id: string,
  variableName: string;
  displayText: string;
  sensitive?: boolean;
  type: FieldType | "";
  label: string;
  description: string;
  options?: string[];
  min?: number | null;
  max?: number | null;
};

type Props = {
  title?: string;
  fields: Field[];
  isPaginated?: boolean;
  separatedByQuestion?: boolean;
  questionsPerPage?: number | null;
};

const PhoneFrame: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Box
    sx={{
      width: 380,
      height: 760,
      borderRadius: 6,
      border: "10px solid #111",
      boxShadow: "0 12px 40px rgba(0,0,0,0.35)",
      overflow: "hidden",
      bgcolor: "#f6f6f6",
      position: "sticky",
      top: 16,
    }}
  >
    {children}
  </Box>
);

const AppBarSim: React.FC<{ title: string }> = ({ title }) => (
  <Box sx={{ bgcolor: "#6200ee", color: "#fff", p: 1.5 }}>
    <Typography variant="subtitle1" noWrap>{title}</Typography>
  </Box>
);

function chunk<T>(arr: T[], size: number): T[][] {
  if (size <= 0) return [arr];
  const out: T[][] = [];
  for (let i = 0; i < arr.length; i += size) out.push(arr.slice(i, i + size));
  return out;
}

const FieldRendererPreview: React.FC<{
  field: Field;
  value: any;
  onChange: (v: any) => void;
}> = ({ field, value, onChange }) => {
  return (
    <Card variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
      <Typography variant="subtitle2">{field.displayText}</Typography>
      {field.label && (
        <Typography variant="caption" color="text.secondary">
          {field.label}
        </Typography>
      )}

      {field.type === "text" && (
        <TextField
          fullWidth
          size="small"
          sx={{ mt: 1 }}
          value={value ?? ""}
          onChange={(e) => onChange(e.target.value)}
          placeholder="Digite aqui"
        />
      )}

      {field.type === "number" && (
        <TextField
          fullWidth
          size="small"
          sx={{ mt: 1 }}
          value={value ?? ""}
          onChange={(e) => {
            const t = e.target.value;
            if (!t.trim()) return onChange("");
            const num = Number(t.replace(",", "."));
            onChange(Number.isFinite(num) ? num : "");
          }}
          placeholder="0"
          inputProps={{ inputMode: "decimal" }}
        />
      )}

      {field.type === "select" && (
      <FormControl fullWidth size="small" sx={{ mt: 1 }}>
        <InputLabel>Selecione</InputLabel>
        <Select
          label="Selecione"
          value={value || ""}
          onChange={(e) => onChange(e.target.value)}
          // ✅ mostra o valor selecionado com quebra de linha
          renderValue={(selected) => (
            <Box sx={{ whiteSpace: "normal", wordBreak: "break-word", lineHeight: 1.4 }}>
              {selected
                ? selected
                : <Typography color="text.secondary">Selecione uma opção</Typography>}
            </Box>
          )}
          sx={{
            // ✅ faz o "campo" do Select aceitar múltiplas linhas
            "& .MuiSelect-select": {
              display: "block",
              whiteSpace: "normal",
              wordBreak: "break-word",
              py: 1.25, // altura mais confortável pra 2+ linhas
            },
          }}
          // ✅ itens do menu também sem truncar
          MenuProps={{
            PaperProps: {
              sx: {
                maxWidth: 480, // menu mais largo ajuda textos longos
                "& .MuiMenuItem-root": {
                  whiteSpace: "normal",
                  wordBreak: "break-word",
                  alignItems: "flex-start",
                },
              },
            },
          }}
        >
          {(field.options ?? []).map((opt, i) => (
            <MenuItem key={i} value={opt}>
              <ListItemText
                primary={opt}
                primaryTypographyProps={{
                  sx: { whiteSpace: "normal", wordBreak: "break-word" },
                }}
              />
            </MenuItem>
          ))}
        </Select>
      </FormControl>
    )}

      {field.type === "date" && (
        <TextField
          fullWidth
          size="small"
          sx={{ mt: 1 }}
          type="date"
          value={value ? value.slice(0, 10) : ""}
          onChange={(e) => {
            const iso = e.target.value ? new Date(e.target.value + "T00:00:00").toISOString() : "";
            onChange(iso);
          }}
        />
      )}

      {field.type === "slider" && (
        <Box sx={{ mt: 1 }}>
          <Typography variant="caption" color="text.secondary">
            Min: {field.min ?? 0} | Max: {field.max ?? 10}
          </Typography>
          <MUISlider
            sx={{ mt: 1, mx: 1 }}
            value={Number(value ?? field.min ?? 0)}
            min={Number(field.min ?? 0)}
            max={Number(field.max ?? 10)}
            step={1}
            onChange={(_, v) => onChange(v)}
          />
        </Box>
      )}

        {field.type === "checkbox" && (
        <Box sx={{ mt: 1 }}>
            {(field.options && field.options.length > 0) ? (
            <FormGroup>
                {(field.options ?? []).map((opt, i) => {
                const arr = Array.isArray(value) ? value as string[] : [];
                const checked = arr.includes(opt);
                return (
                    <FormControlLabel
                    key={i}
                    control={
                        <MUICheckbox
                        checked={checked}
                        onChange={(_, c) => {
                            const next = c ? [...arr, opt] : arr.filter(v => v !== opt);
                            onChange(next);
                        }}
                        />
                    }
                    label={opt}
                    sx={{
                        mb: 0.5,
                        borderRadius: 2,
                        px: 1,
                        '&:hover': { bgcolor: 'action.hover' }
                    }}
                    />
                );
                })}
            </FormGroup>
            ) : (
            // compat: sem options = boolean único
            <FormControlLabel
                control={
                <MUICheckbox
                    checked={!!value}
                    onChange={(_, c) => onChange(c)}
                />
                }
                label={field.displayText}
            />
            )}
        </Box>
        )}

      {field.type === "list" && (
        <Box sx={{ mt: 1 }}>
            <List disablePadding>
            {(field.options ?? []).map((opt, i) => {
                const selected = value === opt;
                return (
                <ListItemButton
                    key={i}
                    selected={selected}
                    onClick={() => onChange(opt)}
                    sx={{
                    mb: 1,
                    borderRadius: 2,
                    border: '1px solid',
                    borderColor: selected ? 'primary.main' : 'divider',
                    bgcolor: selected ? 'action.selected' : 'background.paper',
                    }}
                >
                    <ListItemText
                    primary={opt}
                    primaryTypographyProps={{
                        sx: { color: selected ? 'primary.main' : 'text.primary', fontWeight: selected ? 600 : 400 }
                    }}
                    />
                </ListItemButton>
                );
            })}
            </List>
        </Box>
        )}

      {field.description && (
        <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
          {field.description}
        </Typography>
      )}
    </Card>
  );
};

const MobilePreview: React.FC<Props> = ({
  title = "Questionário",
  fields,
  isPaginated = false,
  separatedByQuestion = false,
  questionsPerPage = null,
}) => {
  const [answers, setAnswers] = useState<Record<string, any>>({});
  const [cursor, setCursor] = useState(0);

  const pages = useMemo(() => {
    if (!isPaginated) return [fields];
    if (separatedByQuestion) return fields.map((f) => [f]);
    const size = Math.max(1, Number(questionsPerPage ?? 1));
    return chunk(fields, size);
  }, [fields, isPaginated, separatedByQuestion, questionsPerPage]);

  const pageFields = pages[cursor] ?? [];
  const totalPages = pages.length;
  const isLastPage = cursor >= totalPages - 1;
  const showPagerNav = isPaginated && totalPages > 1;

  const canPrev = cursor > 0;
  const canNext = cursor < pages.length - 1;

  const handleFinish = () => {
    // aqui você pode abrir um dialog de resumo, salvar, etc.
    // por enquanto, só loga:
    console.log("Finalizar (preview) → answers:", answers);
  };

  return (
    <PhoneFrame>
      <AppBarSim title={title} />
      <Box sx={{ p: 1.5, height: "calc(100% - 48px)", overflowY: "auto" }}>
        {fields.length === 0 ? (
          <Typography color="text.secondary">Sem perguntas</Typography>
        ) : (
          <>
            {pageFields.map((field, i) => (
              <FieldRendererPreview
                key={field.id ?? `idx-${i}`}
                field={field}
                value={answers[field.variableName]}
                onChange={(v) =>
                  setAnswers((prev) => ({ ...prev, [field.variableName]: v }))
                }
              />
            ))}

            <Divider sx={{ my: 1.5 }} />

            {showPagerNav ? (

        <Box sx={{ display: "flex", justifyContent: "space-between", gap: 1 }}>
            <Button
            variant="outlined"
            size="small"
            disabled={!canPrev}
            onClick={() => setCursor((c) => Math.max(0, c - 1))}
            >
            Anterior
            </Button>

            <Typography
            variant="caption"
            color="text.secondary"
            sx={{ alignSelf: "center" }}
            >
            Página {cursor + 1}/{totalPages}
            </Typography>

            <Button
            variant="contained"
            size="small"
            onClick={() => {
                if (isLastPage) handleFinish();
                else setCursor((c) => Math.min(totalPages - 1, c + 1));
            }}
            >
            {isLastPage ? "Finalizar" : "Próximo"}
            </Button>
        </Box>
        ) : (
        // NÃO PAGINADO (ou só 1 página) → apenas "Finalizar"
        <Box sx={{ display: "flex", justifyContent: "flex-end" }}>
            <Button variant="contained" size="small" onClick={handleFinish}>
            Finalizar
            </Button>
        </Box>
        )}
                </>
        )}
      </Box>
    </PhoneFrame>
  );
};

export default MobilePreview;
