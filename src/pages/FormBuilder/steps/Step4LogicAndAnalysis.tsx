import { useState } from "react";
import {
  Alert, Box, Card, FormControl, InputLabel, MenuItem, Select, Typography,
} from "@mui/material";
import CallSplitIcon from "@mui/icons-material/CallSplit";
import BarChartIcon from "@mui/icons-material/BarChart";
import { Field, Metric } from "../../../types/form";
import MetricsSection from "../components/MetricsSection";

type FieldWithId = Field & { id: string };

type Props = {
  fields: FieldWithId[];
  handleFieldChange: (index: number, key: string, value: any) => void;
  handleBranchMapChange: (fieldIdx: number, optionLabel: string, targetVar: string) => void;
  handleOptionColorChange: (fieldIdx: number, label: string, color: string) => void;
  metrics: Metric[];
  metricsExpanded: boolean;
  setMetricsExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  addMetric: () => void;
  removeMetric: (i: number) => void;
  updateMetric: (i: number, key: string, value: any) => void;
};

const Step4LogicAndAnalysis: React.FC<Props> = ({
  fields, handleFieldChange, handleBranchMapChange, handleOptionColorChange,
  metrics, metricsExpanded, setMetricsExpanded, addMetric, removeMetric, updateMetric,
}) => {
  const eligibleFields = fields.filter((f) => f.type !== "section" && f.variableName);
  const [selectedId, setSelectedId] = useState<string>("");
  const selectedField = eligibleFields.find((f) => f.id === selectedId) ?? eligibleFields[0];
  const selectedIndex = selectedField ? fields.findIndex((f) => f.id === selectedField.id) : -1;
  const hasOptions = ["select", "list", "checkbox", "card-select"].includes(selectedField?.type as string);

  return (
    <Box>
      <Typography variant="h6" gutterBottom>Lógica e Análise (opcional)</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        Configure navegação condicional entre perguntas, cores para os gráficos do painel e alertas clínicos.
        Esta etapa é opcional — pode seguir direto para a revisão.
      </Typography>

      <MetricsSection
        metricsExpanded={metricsExpanded}
        setMetricsExpanded={setMetricsExpanded}
        metrics={metrics}
        fields={fields}
        addMetric={addMetric}
        removeMetric={removeMetric}
        updateMetric={updateMetric}
      />

      {eligibleFields.length === 0 ? (
        <Alert severity="info" variant="outlined">
          Adicione perguntas na etapa anterior para configurar lógica por pergunta.
        </Alert>
      ) : (
        <Card variant="outlined" sx={{ p: 2 }}>
          <FormControl size="small" sx={{ minWidth: 260, mb: 2 }}>
            <InputLabel>Escolha a pergunta</InputLabel>
            <Select
              label="Escolha a pergunta"
              value={selectedField?.id ?? ""}
              onChange={(e) => setSelectedId(e.target.value)}
            >
              {eligibleFields.map((f) => (
                <MenuItem key={f.id} value={f.id}>{f.displayText || f.variableName}</MenuItem>
              ))}
            </Select>
          </FormControl>

          {selectedField && selectedIndex >= 0 && (
            <>
              {hasOptions && (
                <Box sx={{ mb: 3 }}>
                  <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 1 }}>
                    <CallSplitIcon fontSize="small" color="action" />
                    <Typography variant="subtitle2">Lógica de Branching</Typography>
                  </Box>
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1.5 }}>
                    Define para qual pergunta ir quando cada opção for selecionada. Reordenar perguntas na etapa
                    anterior altera o destino de regras marcadas como "Próxima (padrão)".
                  </Typography>
                  {(selectedField.options ?? []).filter((o) => o.label.trim()).map((opt, oi) => (
                    <Box key={opt.id ?? oi} sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1 }}>
                      <Typography
                        variant="caption"
                        sx={{ minWidth: 110, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", fontStyle: "italic" }}
                      >
                        "{opt.label}":
                      </Typography>
                      <FormControl size="small" sx={{ flex: 1 }}>
                        <Select
                          value={selectedField.branchMap?.[opt.label] || "__next__"}
                          onChange={(e) => handleBranchMapChange(selectedIndex, opt.label, e.target.value)}
                        >
                          <MenuItem value="__next__">→ Próxima (padrão)</MenuItem>
                          {fields
                            .filter((f, fi) => fi !== selectedIndex && f.type !== "section" && f.variableName)
                            .map((f) => (
                              <MenuItem key={f.id} value={f.variableName}>
                                {f.displayText || f.variableName}
                              </MenuItem>
                            ))}
                          <MenuItem value="__end__">⏹ Finalizar questionário</MenuItem>
                        </Select>
                      </FormControl>
                    </Box>
                  ))}
                  {(selectedField.options ?? []).filter((o) => o.label.trim()).length === 0 && (
                    <Typography variant="caption" color="text.secondary">
                      Adicione opções a esta pergunta para configurar o branching.
                    </Typography>
                  )}
                </Box>
              )}

              <Box>
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.75, mb: 1 }}>
                  <BarChartIcon fontSize="small" color="action" />
                  <Typography variant="subtitle2">Visualização (Dashboard)</Typography>
                </Box>
                <FormControl size="small" sx={{ minWidth: 160, mb: 1.5 }}>
                  <InputLabel>Tipo de Gráfico</InputLabel>
                  <Select
                    value={selectedField.chartType || ""}
                    label="Tipo de Gráfico"
                    onChange={(e) => handleFieldChange(selectedIndex, "chartType", e.target.value || undefined)}
                  >
                    <MenuItem value="">Automático</MenuItem>
                    <MenuItem value="bar">Barras</MenuItem>
                    <MenuItem value="line">Linha</MenuItem>
                    <MenuItem value="polar">Área Polar</MenuItem>
                  </Select>
                </FormControl>

                {hasOptions ? (
                  <Box>
                    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 1 }}>
                      Cores por opção:
                    </Typography>
                    {(selectedField.options ?? []).filter((o) => o.label.trim()).map((opt, oi) => (
                      <Box key={opt.id ?? oi} sx={{ display: "flex", alignItems: "center", gap: 1, mb: 0.75 }}>
                        <Box
                          component="input"
                          type="color"
                          value={selectedField.colorMap?.[opt.label] || "#1976d2"}
                          onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                            handleOptionColorChange(selectedIndex, opt.label, e.target.value)
                          }
                          style={{ width: 32, height: 32, padding: 2, border: "1px solid #ccc", borderRadius: 4, cursor: "pointer" }}
                        />
                        <Typography variant="caption">{opt.label || `Opção ${oi + 1}`}</Typography>
                      </Box>
                    ))}
                  </Box>
                ) : (
                  <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                    <Typography variant="caption" color="text.secondary">Cor da variável:</Typography>
                    <Box
                      component="input"
                      type="color"
                      value={selectedField.colorMap?.["default"] || "#1976d2"}
                      onChange={(e: React.ChangeEvent<HTMLInputElement>) =>
                        handleOptionColorChange(selectedIndex, "default", e.target.value)
                      }
                      style={{ width: 32, height: 32, padding: 2, border: "1px solid #ccc", borderRadius: 4, cursor: "pointer" }}
                    />
                  </Box>
                )}
              </Box>
            </>
          )}
        </Card>
      )}
    </Box>
  );
};

export default Step4LogicAndAnalysis;
