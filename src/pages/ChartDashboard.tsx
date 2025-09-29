import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Container, Typography, Select, MenuItem, FormControl, InputLabel,
  Button, CircularProgress, Box, TextField, Paper, Card, CardContent, Stack, Chip, Avatar,
} from "@mui/material";
import Grid from "@mui/material/Grid2";
import { Bar, Line } from "react-chartjs-2";
import { Chart, registerables } from "chart.js";
import InsertChartOutlinedIcon from "@mui/icons-material/InsertChartOutlined";
import ShowChartOutlinedIcon from "@mui/icons-material/ShowChartOutlined";
import FilterAltOutlinedIcon from "@mui/icons-material/FilterAltOutlined";
import PersonOutlineIcon from "@mui/icons-material/PersonOutline";

import { fetchQuestionnaireList } from "../services/questionnaireService";
import { fetchUsers } from "../services/userService";
import {
  fetchDashboardQuestionnaireResponses,
  DashboardRow,
} from "../services/dashboardService";

Chart.register(...registerables);

type Questionnaire = { id: string; name: string };
type User = { id: string; name?: string; displayName?: string; email?: string };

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
function isCategoricalLike(v: any): boolean {
  if (v === null || v === undefined || v === "") return false;
  if (Array.isArray(v)) return true;
  if (typeof v === "boolean") return true;
  if (typeof v === "string") {
    const s = v.trim();
    if (!s) return false;
    if (/[A-Za-zÀ-ÿ ]/.test(s)) return true;
    return !isNumericLike(s);
  }
  if (typeof v === "object") return true;
  return !isNumericLike(v);
}
function normalizeCat(v: any): string {
  if (v === null || v === undefined) return "";
  const s = String(v).normalize("NFC").trim().replace(/\s+/g, " ");
  return s;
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

// UI: card vazio
function EmptyGraphCard({
  icon,
  title,
  subtitle,
}: {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <Card
      variant="outlined"
      sx={{
        height: "100%",
        borderStyle: "dashed",
        borderColor: "divider",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        p: 2,
      }}
    >
      <CardContent sx={{ textAlign: "center" }}>
        <Box sx={{ display: "inline-flex", p: 1.5, borderRadius: "50%", bgcolor: "action.hover", mb: 1 }}>
          {icon}
        </Box>
        <Typography variant="subtitle1" sx={{ fontWeight: 600 }}>
          {title}
        </Typography>
        {subtitle && (
          <Typography variant="body2" color="text.secondary" sx={{ mt: 0.5 }}>
            {subtitle}
          </Typography>
        )}
      </CardContent>
    </Card>
  );
}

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

  useEffect(() => {
    (async () => {
      try {
        setLoadingPage(true);
        const [qs, us] = await Promise.all([fetchQuestionnaireList(), fetchUsers()]);
        setQuestionnaires(qs);
        setUsers(
          us.map((u: any) => ({
            id: u.id,
            name: u.name ?? u.displayName ?? u.email ?? u.id,
          }))
        );
      } finally {
        setLoadingPage(false);
      }
    })();
  }, []);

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

  const { lineData, barData } = useMemo(() => {
    if (!rows.length) return { lineData: null, barData: null };

    const allKeys = Array.from(new Set(rows.flatMap(r => Object.keys(r.responses || {}))));
    const labels = rows.map((r, i) => getDateLabel(r.createdAt, i));

    const numericKeys: string[] = [];
    const categoricalKeys: string[] = [];

    allKeys.forEach((k) => {
      const vals = rows
        .map(r => r.responses?.[k])
        .filter(v => v !== undefined && v !== null && v !== "");
      if (!vals.length) return;

      const anyNonNumeric = vals.some(v => !isNumericLike(v));
      const anyCategorical = vals.some(v => isCategoricalLike(v));

      if (!anyNonNumeric && !anyCategorical) {
        // todos são numéricos
        numericKeys.push(k);
      } else {
        categoricalKeys.push(k);
      }
    });

    // --- LINHAS ---
    const lineDatasets = numericKeys.map((k) => ({
      label: k,
      data: rows.map(r => {
        const n = parseNumericish(r.responses?.[k]);
        return n === null ? null : n;
      }),
      spanGaps: true,
      borderWidth: 2,
      fill: false,
    }));
    const lineChartData = lineDatasets.length ? { labels, datasets: lineDatasets } : null;

    // --- BARRAS ---
    type Block = { fieldLabel: string; optionLabels: string[]; counts: number[] };
    const blocks: Block[] = categoricalKeys.map((k) => {
      const optsSet = new Set<string>();
      rows.forEach((r) => {
        const v = r.responses?.[k];
        if (Array.isArray(v)) v.map(normalizeCat).filter(Boolean).forEach(x => optsSet.add(x));
        else if (typeof v === "boolean") optsSet.add(v ? "true" : "false");
        else if (v !== undefined && v !== null && v !== "") optsSet.add(normalizeCat(v));
      });
      const opts = Array.from(optsSet);

      const counts = opts.map((opt) => {
        let c = 0;
        rows.forEach((r) => {
          const v = r.responses?.[k];
          if (Array.isArray(v)) {
            const arr = v.map(normalizeCat);
            if (arr.includes(opt)) c += 1;
          } else if (typeof v === "boolean") {
            if ((opt === "true" && v) || (opt === "false" && !v)) c += 1;
          } else if (normalizeCat(v) === opt) {
            c += 1;
          }
        });
        return c;
      });

      return { fieldLabel: k, optionLabels: opts, counts };
    });

    let barChartData: any = null;

    if (!blocks.length) {
      const aggOpts = new Map<string, number>();
      rows.forEach((r) => {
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
      const allCats = Array.from(new Set(blocks.flatMap(b => b.optionLabels)));
      if (allCats.length === 1) {
        const single = allCats[0];
        const transposedLabels = blocks.map(b => b.fieldLabel);
        const data = blocks.map(b => {
          const idx = b.optionLabels.indexOf(single);
          return idx >= 0 ? b.counts[idx] : 0;
        });
        barChartData = { labels: transposedLabels, datasets: [{ label: single, data, borderWidth: 1 }] };
      } else if (allCats.length > 1) {
        const datasets = blocks.map((b) => {
          const aligned = allCats.map(cat => {
            const idx = b.optionLabels.indexOf(cat);
            return idx >= 0 ? b.counts[idx] : 0;
          });
          return { label: b.fieldLabel, data: aligned, borderWidth: 1 };
        });
        barChartData = { labels: allCats, datasets };
      }
    }

    return { lineData: lineChartData, barData: barChartData };
  }, [rows]);

  const selectedUserObj = users.find((u) => u.id === selectedUser);
  const userChip = selectedUserObj ? (selectedUserObj.name || selectedUserObj.email || selectedUserObj.id) : "—";
  const dateChip =
    startDate || endDate
      ? `${startDate || "início"} → ${endDate || "fim"}`
      : "Período completo";

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Painel Dashboard
      </Typography>

      {loadingPage ? (
        <Box display="flex" justifyContent="center" my={4}>
          <CircularProgress />
        </Box>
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
                      onChange={(e) => setSelectedQuestionnaire(e.target.value)}
                    >
                      {questionnaires.map((q) => (
                        <MenuItem key={q.id} value={q.id}>
                          {q.name}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, md: 3 }}>
                  <FormControl fullWidth size="small">
                    <InputLabel>Usuário</InputLabel>
                    <Select
                      label="Usuário"
                      value={selectedUser}
                      onChange={(e) => setSelectedUser(e.target.value)}
                    >
                      {users.map((u) => (
                        <MenuItem key={u.id} value={u.id}>
                          {u.name || u.displayName || u.email || u.id}
                        </MenuItem>
                      ))}
                    </Select>
                  </FormControl>
                </Grid>

                <Grid size={{ xs: 12, md: 2 }}>
                  <TextField
                    fullWidth size="small" type="date"
                    label="Início" InputLabelProps={{ shrink: true }}
                    value={startDate} onChange={(e) => setStartDate(e.target.value)}
                  />
                </Grid>

                <Grid size={{ xs: 12, md: 2 }}>
                  <TextField
                    fullWidth size="small" type="date"
                    label="Fim" InputLabelProps={{ shrink: true }}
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

              {/* Chips do filtro */}
              <Stack direction="row" spacing={1} sx={{ mt: 2 }} flexWrap="wrap">
                <Chip
                  variant="outlined"
                  avatar={<Avatar><PersonOutlineIcon fontSize="small" /></Avatar>}
                  label={`Usuário: ${userChip}`}
                />
                <Chip variant="outlined" label={`Período: ${dateChip}`} />
              </Stack>
            </CardContent>
          </Card>

          {/* Mensagem antes de buscar */}
          {!hasFetched && (
            <Paper variant="outlined" sx={{ p: 3, textAlign: "center", color: "text.secondary" }}>
              Selecione <b>Questionário</b> e <b>Usuário</b>, defina o período (opcional) e clique em <b>Filtrar</b>.
            </Paper>
          )}

          {hasFetched && (
            <>
              {/* Barras (categóricos) */}
              <Box sx={{ mt: 3 }}>
                <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                  <InsertChartOutlinedIcon /> Distribuições (categóricos)
                </Typography>
                <Box sx={{ position: "relative", height: 420 }}>
                  {hasBarContent(barData) ? (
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
                  ) : (
                    <EmptyGraphCard
                      icon={<InsertChartOutlinedIcon />}
                      title="Sem dados para distribuição"
                      subtitle={`Não há variáveis categóricas para o usuário "${userChip}" no período "${dateChip}".`}
                    />
                  )}
                </Box>
              </Box>

              {/* Linhas (numéricos) */}
              <Box sx={{ mt: 5 }}>
                <Typography variant="h6" gutterBottom display="flex" alignItems="center" gap={1}>
                  <ShowChartOutlinedIcon /> Evolução (numéricos)
                </Typography>
                <Box sx={{ position: "relative", height: 420 }}>
                  {hasLineContent(lineData) ? (
                    <Line
                      data={lineData!}
                      options={{
                        responsive: true,
                        maintainAspectRatio: false,
                        resizeDelay: 150,
                        interaction: { mode: "nearest", axis: "x", intersect: false },
                        scales: { y: { beginAtZero: true } },
                        plugins: { legend: { position: "bottom" as const } },
                      }}
                    />
                  ) : (
                    <EmptyGraphCard
                      icon={<ShowChartOutlinedIcon />}
                      title="Sem dados numéricos"
                      subtitle={`Não há variáveis numéricas para o usuário "${userChip}" no período "${dateChip}".`}
                    />
                  )}
                </Box>
              </Box>
            </>
          )}
        </>
      )}
    </Container>
  );
};

export default ChartDashboard;
