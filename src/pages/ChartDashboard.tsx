import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Container, Typography, Select, MenuItem, FormControl, InputLabel,
  Button, CircularProgress, Box, TextField, Paper, Card, CardContent, Stack, Chip, Avatar,
  Checkbox, FormControlLabel, FormGroup, Alert,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { Bar, Line, PolarArea } from "react-chartjs-2";
import { Chart, registerables } from "chart.js";
import InsertChartOutlinedIcon from "@mui/icons-material/InsertChartOutlined";
import ShowChartOutlinedIcon from "@mui/icons-material/ShowChartOutlined";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";
import DonutLargeOutlinedIcon from "@mui/icons-material/DonutLargeOutlined";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";

import {
  fetchQuestionnaireList,
  fetchFormById,
} from "../services/questionnaireService";
import { fetchResponsesOnly } from "../services/responsesService";
import { fetchUsers } from "../services/userService";
import {
  fetchDashboardQuestionnaireResponses,
  DashboardRow,
} from "../services/dashboardService";
import { Field, Metric } from "../types/form";

Chart.register(...registerables);

type Questionnaire = { id: string; name: string };
type User = { id: string; name?: string; displayName?: string; email?: string };

// ─── utilitários numéricos ─────────────────────────────────────────────────────

function parseNumericish(v: any): number | null {
  if (v === null || v === undefined) return null;
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return null;
    const n = Number(s.replace(",", "."));
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

function isNumericLike(v: any): boolean {
  if (v === null || v === undefined || v === "") return false;
  if (typeof v === "number") return Number.isFinite(v);
  if (typeof v === "string") {
    const n = Number(v.trim().replace(",", "."));
    return Number.isFinite(n);
  }
  return false;
}

function normalizeCat(v: any): string {
  if (v === null || v === undefined) return "";
  return String(v).normalize("NFC").trim().replace(/\s+/g, " ");
}

function getDateLabel(d?: Date | string | number, i?: number) {
  if (!d && typeof i === "number") return `Resp. ${i + 1}`;
  const dt = d instanceof Date ? d : new Date(d ?? 0);
  return Number.isFinite(dt.getTime()) ? dt.toLocaleDateString() : `Resp. ${i! + 1}`;
}

function hasBarContent(data: any | null): boolean {
  return !!(data && Array.isArray(data.labels) && data.labels.length && data.datasets?.length);
}

function hasLineContent(data: any | null): boolean {
  if (!data || !data.datasets?.length) return false;
  return data.datasets.some((ds: any) => Array.isArray(ds.data) && ds.data.some((v: any) => typeof v === "number"));
}

// ─── mapeamento ordinal (Escala de Performance Paliativa) ─────────────────────

function normalizeForLookup(s: string): string {
  return s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim().replace(/\s+/g, " ");
}

const ORDINAL_FIELD_MAPS: Record<string, Record<string, number>> = {
  "deambulacao": {
    "completa": 5,
    "reduzida": 4,
    "maior parte do tempo sentado ou deitado": 3,
    "maior parte do tempo acamado": 2,
    "totalmente acamado": 1,
  },
  "atividades e evidencias de doencas": {
    "atividade normal e trabalho, sem evidencia de doenca": 5,
    "atividade normal e trabalho, alguma evidencia de doenca": 4,
    "atividade normal com esforco, alguma evidencia de doenca": 3,
    "incapaz para hobbes/trabalho domestico, doenca significativa": 2,
    "incapaz para o trabalho, doenca significativa": 2,
    "incapaz para a maioria das atividades, doenca extensa": 2,
    "incapacitado para qualquer trabalho, doencas extensa": 1,
  },
  "ingestao": {
    "normal": 4,
    "normal ou reduzida": 3,
    "minima a pequenos goles": 2,
    "cuidados com a boca": 1,
  },
  "autocuidado": {
    "completo": 5,
    "assistencia ocasional": 4,
    "assistencia quase consideravel": 3,
    "assistencia quase completa": 2,
    "dependencia completa": 1,
  },
  "nivel de consciencia": {
    "completo": 4,
    "normal ou reduzida": 3,
    "completa o periodo de confusao": 2,
    "sonolencia ou com": 1,
  },
};

function lookupOrdinal(fieldKey: string, value: string): number | null {
  const normKey = normalizeForLookup(fieldKey);
  for (const [mapKey, valMap] of Object.entries(ORDINAL_FIELD_MAPS)) {
    if (!normKey.includes(mapKey) && !mapKey.includes(normKey)) continue;
    const normVal = normalizeForLookup(value);
    if (valMap[normVal] !== undefined) return valMap[normVal];
    for (const [k, v] of Object.entries(valMap)) {
      if (normVal.startsWith(k) || k.startsWith(normVal)) return v;
    }
  }
  return null;
}

// 4b — resolveOrdinal: verifica option.value do FormBuilder antes do mapa hardcoded
function resolveOrdinal(formDef: any | null, fieldKey: string, value: string): number | null {
  if (formDef) {
    const fields: any[] = formDef.fields || formDef.formattedFields || [];
    const field = fields.find((f: any) => f.variableName === fieldKey);
    if (field?.valueMap && typeof field.valueMap === "object") {
      const mapped = field.valueMap[value] ?? field.valueMap[normalizeForLookup(value)];
      if (mapped !== undefined) return Number(mapped);
    }
    if (Array.isArray(field?.options)) {
      const opt = field.options.find((o: any) => {
        const label = typeof o === "string" ? o : (o.label ?? "");
        return normalizeForLookup(label) === normalizeForLookup(value);
      });
      if (opt && typeof opt === "object" && opt.value !== undefined) return Number(opt.value);
    }
  }
  return lookupOrdinal(fieldKey, value);
}

// 4e — cores a partir da definição do formulário
function getFieldColor(formDef: any | null, fieldKey: string): string | undefined {
  if (!formDef) return undefined;
  const fields: any[] = formDef.fields || formDef.formattedFields || [];
  const field = fields.find((f: any) => f.variableName === fieldKey);
  if (!field?.colorMap) return undefined;
  const colors = Object.values(field.colorMap as Record<string, string>);
  return colors.length ? colors[0] : undefined;
}

function getOptionColors(formDef: any | null, fieldKey: string, options: string[]): string[] {
  if (!formDef) return options.map(() => "rgba(25,118,210,0.7)");
  const fields: any[] = formDef.fields || formDef.formattedFields || [];
  const field = fields.find((f: any) => f.variableName === fieldKey);
  if (!field?.colorMap) return options.map(() => "rgba(25,118,210,0.7)");
  return options.map((opt) => {
    const c = (field.colorMap as Record<string, string>)[opt];
    return c || "rgba(25,118,210,0.7)";
  });
}

// ─── PPS ranges ───────────────────────────────────────────────────────────────

const PPS_RANGES = [
  { label: "10-30 (Crítico)", min: 10, max: 30, color: "rgba(244,67,54,0.75)" },
  { label: "40-60 (Comprometido)", min: 40, max: 60, color: "rgba(255,152,0,0.75)" },
  { label: "70-100 (Funcional)", min: 70, max: 100, color: "rgba(76,175,80,0.75)" },
];

// ─── agrupamento de sessões ───────────────────────────────────────────────────

function groupRowsBySession(rows: DashboardRow[]): DashboardRow[] {
  const map = new Map<string, DashboardRow>();
  for (const row of rows) {
    const existing = map.get(row.questionnaireId);
    if (!existing) {
      map.set(row.questionnaireId, { ...row, responses: { ...row.responses } });
    } else {
      Object.assign(existing.responses, row.responses);
      if (row.createdAt > existing.createdAt) existing.createdAt = row.createdAt;
    }
  }
  return Array.from(map.values()).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

// ─── card vazio ───────────────────────────────────────────────────────────────

function EmptyGraphCard({ icon, title, subtitle }: { icon: React.ReactNode; title: string; subtitle?: string }) {
  return (
    <Card
      variant="outlined"
      sx={{ height: "100%", borderStyle: "dashed", borderColor: "divider", display: "flex", alignItems: "center", justifyContent: "center", p: 2 }}
    >
      <CardContent sx={{ textAlign: "center" }}>
        <Box sx={{ display: "inline-flex", p: 1.5, borderRadius: "50%", bgcolor: "action.hover", mb: 1 }}>
          {icon}
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>{title}</Typography>
        {subtitle && <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>{subtitle}</Typography>}
      </CardContent>
    </Card>
  );
}

// ─── componente principal ─────────────────────────────────────────────────────

const ChartDashboard: React.FC = () => {
  const [questionnaires, setQuestionnaires] = useState<Questionnaire[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [selectedQuestionnaire, setSelectedQuestionnaire] = useState<string>("");
  const [selectedUser, setSelectedUser] = useState<string>("");
  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");

  const [rows, setRows] = useState<DashboardRow[]>([]);
  const [loadingPage, setLoadingPage] = useState(true);
  const [loadingChart, setLoadingChart] = useState(false);
  const [hasFetched, setHasFetched] = useState(false);

  // 4a/4b/4c/4e — form definition + derived state
  const [formDef, setFormDef] = useState<any | null>(null);
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [ppsField, setPpsField] = useState<string>("");
  const [ppsRows, setPpsRows] = useState<any[]>([]);
  const [loadingPps, setLoadingPps] = useState(false);
  const [hasFetchedPps, setHasFetchedPps] = useState(false);
  const [ppsMin, setPpsMin] = useState<string>("");
  const [ppsMax, setPpsMax] = useState<string>("");

  // carrega lista de questionários e usuários
  useEffect(() => {
    (async () => {
      try {
        setLoadingPage(true);
        const [qs, us] = await Promise.all([fetchQuestionnaireList(), fetchUsers()]);
        setQuestionnaires(qs);
        setUsers(us.map((u: any) => ({ id: u.id, name: u.name ?? u.displayName ?? u.email ?? u.id })));
      } finally {
        setLoadingPage(false);
      }
    })();
  }, []);

  // 4b/4e — carrega definição do formulário ao selecionar questionário
  useEffect(() => {
    if (!selectedQuestionnaire) { setFormDef(null); return; }
    setFormDef(null);
    setSelectedSymptoms([]);
    setPpsField("");
    setPpsRows([]);
    setHasFetchedPps(false);
    fetchFormById(selectedQuestionnaire).then(setFormDef);
  }, [selectedQuestionnaire]);

  // 4c — ESAS detection
  const isESAS = useMemo(() => {
    const name = (questionnaires.find((q) => q.id === selectedQuestionnaire)?.name || "").toUpperCase();
    return name.includes("ESAS") || name.includes("EDMONTON");
  }, [questionnaires, selectedQuestionnaire]);

  // detecção de questionário PPS
  const isPPS = useMemo(() => {
    const name = (questionnaires.find((q) => q.id === selectedQuestionnaire)?.name || "").toUpperCase();
    return name.includes("PPS") || name.includes("PERFORMANCE") || name.includes("PALIATIVA");
  }, [questionnaires, selectedQuestionnaire]);

  // campos elegíveis para o seletor PPS: numéricos, slider, list e select (PPS usa campos ordinais)
  const numericFormFields = useMemo((): Field[] => {
    if (!formDef) return [];
    const fields: any[] = formDef.fields || formDef.formattedFields || [];
    return fields.filter(
      (f: any) =>
        f.variableName &&
        (f.type === "number" || f.type === "slider" || f.type === "list" || f.type === "select")
    );
  }, [formDef]);

  // busca respostas do usuário
  const load = useCallback(async () => {
    if (!selectedQuestionnaire || !selectedUser) return;
    setLoadingChart(true);
    try {
      const data = await fetchDashboardQuestionnaireResponses({
        baseId: selectedQuestionnaire,
        userId: selectedUser,
        startDate: startDate || undefined,
        endDate: endDate || undefined,
      });
      setRows(data);
      setHasFetched(true);
    } finally {
      setLoadingChart(false);
    }
  }, [selectedQuestionnaire, selectedUser, startDate, endDate]);

  // 4a — busca respostas de todos os pacientes para o gráfico PPS
  const loadPps = useCallback(async () => {
    if (!selectedQuestionnaire) return;
    setLoadingPps(true);
    try {
      const data = await fetchResponsesOnly({ questionnaireBaseId: selectedQuestionnaire });
      setPpsRows(data);
      setHasFetchedPps(true);
    } finally {
      setLoadingPps(false);
    }
  }, [selectedQuestionnaire]);

  // ─── dados para gráficos de linha e barras ────────────────────────────────

  const { lineData, barData } = useMemo(() => {
    if (!rows.length) return { lineData: null, barData: null };

    const sessions = groupRowsBySession(rows);
    const allKeys = Array.from(new Set(rows.flatMap((r) => Object.keys(r.responses || {}))));
    const sessionLabels = sessions.map((r, i) => getDateLabel(r.createdAt, i));

    const numericKeys: string[] = [];
    const ordinalKeys: string[] = [];
    const categoricalKeys: string[] = [];

    allKeys.forEach((k) => {
      const vals = rows.map((r) => r.responses?.[k]).filter((v) => v !== undefined && v !== null && v !== "");
      if (!vals.length) return;

      if (vals.every((v) => isNumericLike(v))) {
        numericKeys.push(k);
        return;
      }

      const strVals = vals.filter((v): v is string => typeof v === "string");
      // 4b — usa resolveOrdinal que verifica option.value do FormBuilder
      const ordinalCount = strVals.filter((v) => resolveOrdinal(formDef, k, v) !== null).length;
      if (strVals.length > 0 && ordinalCount > strVals.length / 2) {
        ordinalKeys.push(k);
      }
      categoricalKeys.push(k);
    });

    // linhas — numéricos + ordinais com cores do FormBuilder (4e)
    const lineDatasets: any[] = [];

    numericKeys.forEach((k) => {
      const color = getFieldColor(formDef, k);
      lineDatasets.push({
        label: k.trim(),
        data: sessions.map((r) => parseNumericish(r.responses?.[k])),
        spanGaps: true,
        borderWidth: 2,
        fill: false,
        ...(color ? { borderColor: color, backgroundColor: color, pointBackgroundColor: color } : {}),
      });
    });

    ordinalKeys.forEach((k) => {
      const textLabels = sessions.map((r) => {
        const v = r.responses?.[k];
        return typeof v === "string" ? v.trim() : null;
      });
      const color = getFieldColor(formDef, k);
      lineDatasets.push({
        label: k.trim(),
        data: sessions.map((r) => {
          const v = r.responses?.[k];
          return typeof v === "string" ? resolveOrdinal(formDef, k, v) : null;
        }),
        textLabels,
        spanGaps: true,
        borderWidth: 2,
        fill: false,
        ...(color ? { borderColor: color, backgroundColor: color, pointBackgroundColor: color } : {}),
      });
    });

    const lineChartData = lineDatasets.length ? { labels: sessionLabels, datasets: lineDatasets } : null;

    // barras — categóricos com cores do FormBuilder (4e)
    type Block = { fieldLabel: string; fieldKey: string; optionLabels: string[]; counts: number[] };
    const blocks: Block[] = categoricalKeys.map((k) => {
      const optsSet = new Set<string>();
      sessions.forEach((r) => {
        const v = r.responses?.[k];
        if (Array.isArray(v)) v.map(normalizeCat).filter(Boolean).forEach((x) => optsSet.add(x));
        else if (typeof v === "boolean") optsSet.add(v ? "true" : "false");
        else if (v !== undefined && v !== null && v !== "") optsSet.add(normalizeCat(v));
      });
      const opts = Array.from(optsSet);
      const counts = opts.map((opt) => {
        let c = 0;
        sessions.forEach((r) => {
          const v = r.responses?.[k];
          if (Array.isArray(v)) {
            if (v.map(normalizeCat).includes(opt)) c += 1;
          } else if (typeof v === "boolean") {
            if ((opt === "true" && v) || (opt === "false" && !v)) c += 1;
          } else if (normalizeCat(v) === opt) {
            c += 1;
          }
        });
        return c;
      });
      return { fieldLabel: k.trim(), fieldKey: k, optionLabels: opts, counts };
    });

    let barChartData: any = null;

    if (!blocks.length) {
      const aggOpts = new Map<string, number>();
      sessions.forEach((r) => {
        Object.values(r.responses || {}).forEach((v) => {
          if (typeof v === "string" && !isNumericLike(v)) {
            const key = normalizeCat(v);
            if (!key) return;
            aggOpts.set(key, (aggOpts.get(key) || 0) + 1);
          } else if (Array.isArray(v)) {
            v.map(normalizeCat).filter(Boolean).forEach((x) => aggOpts.set(x, (aggOpts.get(x) || 0) + 1));
          } else if (typeof v === "boolean") {
            const key = v ? "true" : "false";
            aggOpts.set(key, (aggOpts.get(key) || 0) + 1);
          }
        });
      });
      const labelsAgg = Array.from(aggOpts.keys());
      const countsAgg = labelsAgg.map((k) => aggOpts.get(k) || 0);
      if (labelsAgg.length) {
        barChartData = {
          labels: labelsAgg,
          datasets: [{ label: "Todas as respostas", data: countsAgg, borderWidth: 1 }],
        };
      }
    }

    if (!barChartData && blocks.length) {
      const allCats = Array.from(new Set(blocks.flatMap((b) => b.optionLabels)));
      if (allCats.length === 1) {
        const single = allCats[0];
        const transposedLabels = blocks.map((b) => b.fieldLabel);
        const data = blocks.map((b) => {
          const idx = b.optionLabels.indexOf(single);
          return idx >= 0 ? b.counts[idx] : 0;
        });
        barChartData = { labels: transposedLabels, datasets: [{ label: single, data, borderWidth: 1 }] };
      } else if (allCats.length > 1) {
        const datasets = blocks.map((b) => {
          const aligned = allCats.map((cat) => {
            const idx = b.optionLabels.indexOf(cat);
            return idx >= 0 ? b.counts[idx] : 0;
          });
          const colors = getOptionColors(formDef, b.fieldKey, allCats);
          return { label: b.fieldLabel, data: aligned, borderWidth: 1, backgroundColor: colors };
        });
        barChartData = { labels: allCats, datasets };
      }
    }

    return { lineData: lineChartData, barData: barChartData };
  }, [rows, formDef]);

  // 4c — filtra sintomas ESAS na linha
  const filteredLineData = useMemo(() => {
    if (!lineData) return null;
    if (!isESAS || selectedSymptoms.length === 0) return lineData;
    return {
      ...lineData,
      datasets: lineData.datasets.filter((ds: any) => selectedSymptoms.includes(ds.label)),
    };
  }, [lineData, isESAS, selectedSymptoms]);

  // 4a — dados do gráfico polar PPS
  const polarData = useMemo(() => {
    if (!ppsRows.length || !ppsField) return null;

    const latestByUser = new Map<string, { value: number; ts: number }>();
    for (const row of ppsRows) {
      // responses está em row.responses (estrutura ResponseRow do Firestore)
      const val = row.responses?.[ppsField];
      if (val === undefined || val === null) continue;
      // tenta numérico direto; se for string ordinal, usa resolveOrdinal
      let num = parseNumericish(val);
      if (num === null && typeof val === "string") {
        num = resolveOrdinal(formDef, ppsField, val);
      }
      if (num === null) continue;
      const ts = row.createdAt instanceof Date
        ? row.createdAt.getTime()
        : row.createdAt ? new Date(row.createdAt).getTime() : 0;
      const existing = latestByUser.get(row.userId);
      if (!existing || ts > existing.ts) {
        latestByUser.set(row.userId, { value: num, ts });
      }
    }

    let values = Array.from(latestByUser.values()).map((e) => e.value);
    if (ppsMin !== "") values = values.filter((v) => v >= Number(ppsMin));
    if (ppsMax !== "") values = values.filter((v) => v <= Number(ppsMax));

    const counts = PPS_RANGES.map((r) => values.filter((v) => v >= r.min && v <= r.max).length);
    if (counts.every((c) => c === 0)) return null;

    return {
      labels: PPS_RANGES.map((r) => r.label),
      datasets: [{
        data: counts,
        backgroundColor: PPS_RANGES.map((r) => r.color),
        borderColor: PPS_RANGES.map((r) => r.color.replace("0.75", "1")),
        borderWidth: 1,
      }],
    };
  }, [ppsRows, ppsField, ppsMin, ppsMax]);

  // 3b — alertas disparados pelas métricas do formulário
  const triggeredAlerts = useMemo(() => {
    if (!formDef?.metrics?.length || !rows.length) return [];
    const sessions = groupRowsBySession(rows);
    const result: Array<{ session: string; metric: Metric; value: number }> = [];

    for (const session of sessions) {
      for (const metric of formDef.metrics as Metric[]) {
        const val = session.responses?.[metric.field];
        if (val === undefined || val === null) continue;
        const num = parseNumericish(val);
        if (num === null) continue;
        const threshold = Number(metric.threshold);
        let triggered = false;
        switch (metric.operator) {
          case ">=": triggered = num >= threshold; break;
          case "<=": triggered = num <= threshold; break;
          case "==": triggered = num === threshold; break;
          case "!=": triggered = num !== threshold; break;
          case ">":  triggered = num > threshold;  break;
          case "<":  triggered = num < threshold;  break;
        }
        if (triggered) result.push({ session: getDateLabel(session.createdAt), metric, value: num });
      }
    }
    return result;
  }, [rows, formDef]);

  // ─── chips de filtro ──────────────────────────────────────────────────────

  const selectedUserObj = users.find((u) => u.id === selectedUser);
  const userChip = selectedUserObj ? (selectedUserObj.name || selectedUserObj.email || selectedUserObj.id) : "—";
  const dateChip = startDate || endDate ? `${startDate || "início"} → ${endDate || "fim"}` : "Período completo";

  // ─── render ───────────────────────────────────────────────────────────────

  return (
    <Container>
      <Typography variant="h4" gutterBottom>Painel Dashboard</Typography>

      {loadingPage ? (
        <Box display="flex" justifyContent="center" my={4}><CircularProgress /></Box>
      ) : (
        <>
          {/* Filtros */}
          <Card variant="outlined" sx={{ mb: 2 }}>
            <CardContent>
              <Grid container spacing={2} alignItems="center">
                <Grid size={{ xs: 12, md: 3 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Questionário</InputLabel>
                    <Select
                      label="Questionário"
                      value={selectedQuestionnaire}
                      onChange={(e) => { setSelectedQuestionnaire(e.target.value); setRows([]); setHasFetched(false); }}
                    >
                      {questionnaires.map((q) => (
                        <MenuItem key={q.id} value={q.id}>{q.name}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, md: 3 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Usuário</InputLabel>
                    <Select label="Usuário" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
                      {users.map((u) => (
                        <MenuItem key={u.id} value={u.id}>{u.name || u.displayName || u.email || u.id}</MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, md: 2 }}>
                  <TextField
                    fullWidth size="small" type="date" label="Início" InputLabelProps={{ shrink: true }}
                    value={startDate} onChange={(e) => setStartDate(e.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, md: 2 }}>
                  <TextField
                    fullWidth size="small" type="date" label="Fim" InputLabelProps={{ shrink: true }}
                    value={endDate} onChange={(e) => setEndDate(e.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, md: 2 }}>
                  <Button
                    fullWidth variant="contained" startIcon={<FilterAltOutlinedIcon />}
                    onClick={load}
                    disabled={loadingChart || !selectedQuestionnaire || !selectedUser}
                  >
                    {loadingChart ? "Carregando..." : "Filtrar"}
                  </Button>
                </Grid>
              </Grid>

              <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
                <Chip variant="outlined" avatar={<Avatar><PersonOutlineIcon fontSize="small" /></Avatar>} label={`Usuário: ${userChip}`} />
                <Chip variant="outlined" label={`Período: ${dateChip}`} />
              </Stack>
            </CardContent>
          </Card>

          {!hasFetched && (
            <Paper variant="outlined" sx={{ p: 3, textAlign: "center", color: "text.secondary" }}>
              Selecione <b>Questionário</b> e <b>Usuário</b>, defina o período (opcional) e clique em <b>Filtrar</b>.
            </Paper>
          )}

          {hasFetched && triggeredAlerts.length > 0 && (
            <Box sx={{ mt: 2 }}>
              <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                <NotificationsActiveIcon color="warning" /> Alertas Disparados
              </Typography>
              <Stack spacing={1}>
                {triggeredAlerts.map((item, i) => (
                  <Alert
                    key={i}
                    severity={item.metric.alertLevel === "danger" ? "error" : item.metric.alertLevel === "warning" ? "warning" : "info"}
                    variant="outlined"
                  >
                    <strong>{item.session}</strong> — {item.metric.alertMessage}{" "}
                    <Typography component="span" variant="caption" color="text.secondary">
                      ({item.metric.field} {item.metric.operator} {item.metric.threshold}, valor registrado: {item.value})
                    </Typography>
                  </Alert>
                ))}
              </Stack>
            </Box>
          )}

          {/* 4a — Distribuição PPS (todos os pacientes) — aparece antes dos gráficos por usuário */}
          {isPPS && (
            <Box sx={{ mt: 3 }}>
              {/* <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                <DonutLargeOutlinedIcon /> Distribuição PPS — Todos os Pacientes
              </Typography> */}
              <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
                <Stack direction={{ xs: "column", sm: "row" }} spacing={2} alignItems={{ sm: "center" }} flexWrap="wrap">
                  <FormControl size="small" sx={{ minWidth: 200 }}>
                    <InputLabel>Campo PPS</InputLabel>
                    <Select value={ppsField} label="Campo PPS" onChange={(e) => setPpsField(e.target.value)}>
                      {numericFormFields.map((f) => (
                        <MenuItem key={f.variableName} value={f.variableName}>
                          {f.displayText || f.variableName}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                  <TextField
                    size="small" type="number" label="PPS mínimo (%)"
                    value={ppsMin} onChange={(e) => setPpsMin(e.target.value)}
                    sx={{ width: 140 }}
                  />
                  <TextField
                    size="small" type="number" label="PPS máximo (%)"
                    value={ppsMax} onChange={(e) => setPpsMax(e.target.value)}
                    sx={{ width: 140 }}
                  />
                  <Button
                    variant="contained" size="small"
                    startIcon={loadingPps ? <CircularProgress size={16} color="inherit" /> : <FilterAltOutlinedIcon />}
                    onClick={loadPps}
                    disabled={loadingPps || !selectedQuestionnaire || !ppsField}
                  >
                    Buscar
                  </Button>
                </Stack>
                {!numericFormFields.length && formDef && (
                  <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1 }}>
                    Nenhum campo elegível encontrado na definição do formulário.
                  </Typography>
                )}
              </Card>

              {hasFetchedPps && (
                <Box sx={{ position: "relative", height: 420 }}>
                  {polarData ? (
                    <PolarArea
                      data={polarData}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        resizeDelay: 150,
                        plugins: {
                          legend: { position: "bottom" as const },
                          tooltip: {
                            callbacks: {
                              label: (ctx) => `${ctx.label}: ${ctx.raw} paciente(s)`,
                            },
                          },
                        },
                      }}
                    />
                  ) : (
                    <EmptyGraphCard
                      icon={<DonutLargeOutlinedIcon />}
                      title="Sem dados PPS"
                      subtitle="Nenhum valor encontrado para o campo selecionado no intervalo filtrado."
                    />
                  )}
                </Box>
              )}
            </Box>
          )}

          {hasFetched && (
            <>
              {/* 4c — Filtro ESAS */}
              {isESAS && lineData && lineData.datasets.length > 0 && (
                <Card variant="outlined" sx={{ mb: 2, p: 2, mt: isPPS ? 5 : 0 }}>
                  <Typography variant="subtitle2" gutterBottom>Filtrar sintomas ESAS:</Typography>
                  <FormGroup row>
                    {lineData.datasets.map((ds: any) => (
                      <FormControlLabel
                        key={ds.label}
                        control={
                          <Checkbox
                            size="small"
                            checked={selectedSymptoms.includes(ds.label)}
                            onChange={(_, checked) =>
                              setSelectedSymptoms((prev) =>
                                checked ? [...prev, ds.label] : prev.filter((s) => s !== ds.label)
                              )
                            }
                          />
                        }
                        label={<Typography variant="caption">{ds.label}</Typography>}
                      />
                    ))}
                  </FormGroup>
                </Card>
              )}

              {/* Gráfico de Barras — oculto quando vazio */}
              {hasBarContent(barData) && (
                <Box sx={{ mt: 3 }}>
                  <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                    <InsertChartOutlinedIcon /> Distribuições (categóricos)
                  </Typography>
                  <Box sx={{ position: "relative", height: 420 }}>
                    <Bar
                      data={barData!}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        resizeDelay: 150,
                        scales: {
                          x: { stacked: true },
                          y: { stacked: true, beginAtZero: true, ticks: { precision: 0 } },
                        },
                        plugins: {
                          legend: { position: "bottom" as const },
                          tooltip: { mode: "index", intersect: false },
                        },
                      }}
                    />
                  </Box>
                </Box>
              )}

              {/* Gráfico de Linhas — oculto quando vazio */}
              {hasLineContent(filteredLineData) && (
                <Box sx={{ mt: 5 }}>
                  <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                    <ShowChartOutlinedIcon /> Evolução por avaliação
                  </Typography>
                  <Box sx={{ position: "relative", height: 420 }}>
                    <Line
                      data={filteredLineData!}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        resizeDelay: 150,
                        interaction: { mode: "index", axis: "x", intersect: false },
                        scales: { y: { beginAtZero: false, ticks: { stepSize: 1 } } },
                        plugins: {
                          legend: { position: "bottom" as const },
                          tooltip: {
                            mode: "index" as const,
                            intersect: false,
                            callbacks: {
                              label: (ctx) => {
                                const ds = ctx.dataset as any;
                                const text = ds.textLabels?.[ctx.dataIndex];
                                if (text) return `${ds.label}: ${text}`;
                                return `${ds.label}: ${ctx.parsed.y}`;
                              },
                            },
                          },
                        },
                      }}
                    />
                  </Box>
                </Box>
              )}

              {/* nenhum dado encontrado após Filtrar */}
              {!hasBarContent(barData) && !hasLineContent(filteredLineData) && (
                <Paper variant="outlined" sx={{ p: 3, textAlign: "center", color: "text.secondary", mt: 3 }}>
                  Nenhum dado encontrado para o filtro selecionado.
                </Paper>
              )}
            </>
          )}
        </>
      )}
    </Container>
  );
};

export default ChartDashboard;
