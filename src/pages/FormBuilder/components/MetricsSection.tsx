import {
  Alert, Box, Button, Card, Chip, FormControl, IconButton, InputLabel,
  MenuItem, Select, TextField, Typography, Collapse,
} from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import NotificationsActiveIcon from "@mui/icons-material/NotificationsActive";
import { Field, Metric } from "../../../types/form";

type MetricsSectionProps = {
  metricsExpanded: boolean;
  setMetricsExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  metrics: Metric[];
  fields: Field[];
  addMetric: () => void;
  removeMetric: (i: number) => void;
  updateMetric: (i: number, key: string, value: any) => void;
};

const MetricsSection: React.FC<MetricsSectionProps> = ({
  metricsExpanded, setMetricsExpanded,
  metrics, fields,
  addMetric, removeMetric, updateMetric,
}) => (
  <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <NotificationsActiveIcon color="warning" fontSize="small" />
        <Typography variant="subtitle1">Métricas e Alertas</Typography>
        {metrics.length > 0 && <Chip label={`${metrics.length}`} size="small" color="warning" />}
      </Box>
      <IconButton size="small" onClick={() => setMetricsExpanded((v) => !v)}>
        {metricsExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
      </IconButton>
    </Box>
    <Collapse in={metricsExpanded}>
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1, mb: 1.5 }}>
        Define regras que disparam alertas quando um campo atinge um valor específico.
      </Typography>
      {metrics.map((metric, mi) => (
        <Card key={metric.id} variant="outlined" sx={{ p: 1.5, mb: 1.5 }}>
          <Box sx={{ display: "flex", gap: 1, flexWrap: "wrap", alignItems: "flex-start" }}>
            <FormControl size="small" sx={{ minWidth: 150 }}>
              <InputLabel>Campo</InputLabel>
              <Select value={metric.field} label="Campo" onChange={(e) => updateMetric(mi, "field", e.target.value)}>
                {fields.filter((f) => f.type !== "section" && f.variableName).map((f) => (
                  <MenuItem key={f.id} value={f.variableName}>{f.displayText || f.variableName}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <FormControl size="small" sx={{ minWidth: 80 }}>
              <InputLabel>Op.</InputLabel>
              <Select value={metric.operator} label="Op." onChange={(e) => updateMetric(mi, "operator", e.target.value)}>
                {([">=", "<=", "==", "!=", ">", "<"] as const).map((op) => (
                  <MenuItem key={op} value={op}>{op}</MenuItem>
                ))}
              </Select>
            </FormControl>
            <TextField
              size="small" type="number" label="Limiar" sx={{ width: 100 }}
              value={metric.threshold}
              onChange={(e) => updateMetric(mi, "threshold", Number(e.target.value))}
            />
            <FormControl size="small" sx={{ minWidth: 120 }}>
              <InputLabel>Nível</InputLabel>
              <Select value={metric.alertLevel} label="Nível" onChange={(e) => updateMetric(mi, "alertLevel", e.target.value)}>
                <MenuItem value="info">ℹ Info</MenuItem>
                <MenuItem value="warning">⚠ Alerta</MenuItem>
                <MenuItem value="danger">🔴 Crítico</MenuItem>
              </Select>
            </FormControl>
            <TextField
              size="small" label="Mensagem de alerta" sx={{ flex: 1, minWidth: 180 }}
              value={metric.alertMessage}
              onChange={(e) => updateMetric(mi, "alertMessage", e.target.value)}
            />
            <IconButton size="small" onClick={() => removeMetric(mi)} color="error">
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
        </Card>
      ))}
      {metrics.length === 0 && (
        <Alert severity="info" variant="outlined" sx={{ mb: 1.5 }}>
          Nenhuma regra cadastrada. Clique em "Adicionar Regra" para começar.
        </Alert>
      )}
      <Button size="small" startIcon={<AddIcon />} onClick={addMetric} variant="outlined">
        Adicionar Regra
      </Button>
    </Collapse>
  </Card>
);

export default MetricsSection;
