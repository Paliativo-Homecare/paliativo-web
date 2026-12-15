import { Alert, Box, Button, Card, Chip, Divider, Stack, Typography } from "@mui/material";
import { Field, Metric } from "../../../types/form";
import { FIELD_TYPE_CATALOG } from "../constants";
import { cleanScoreRanges, scaleBounds, scaleWarnings, SCALE_FORM_TYPE, ScoreRangeDraft } from "../scale";

type FieldWithId = Field & { id: string };

type Props = {
  formType: string;
  quizName: string;
  fields: FieldWithId[];
  metrics: Metric[];
  scoreRanges: ScoreRangeDraft[];
  onSave: () => void;
};

const Step5Review: React.FC<Props> = ({ formType, quizName, fields, metrics, scoreRanges, onSave }) => {
  const countByType = fields.reduce<Record<string, number>>((acc, f) => {
    if (!f.type) return acc;
    acc[f.type] = (acc[f.type] ?? 0) + 1;
    return acc;
  }, {});
  const branchingCount = fields.filter((f) => f.branchMap && Object.keys(f.branchMap).length > 0).length;

  const isScale = formType === SCALE_FORM_TYPE;
  const bounds = isScale ? scaleBounds(fields) : null;
  const warnings = isScale ? scaleWarnings(fields, scoreRanges) : [];

  return (
    <Box>
      <Typography variant="h6" gutterBottom>Revisão</Typography>
      <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
        <Typography variant="subtitle2" gutterBottom>
          {isScale
            ? (quizName || "Escala sem nome")
            : formType === "questionnaire" ? (quizName || "Questionário sem nome") : "Registro de usuário"}
        </Typography>
        <Stack direction="row" spacing={1} flexWrap="wrap" useFlexGap sx={{ mb: 1.5 }}>
          {Object.entries(countByType).map(([type, count]) => {
            const entry = FIELD_TYPE_CATALOG.find((e) => e.type === type);
            return <Chip key={type} size="small" label={`${entry?.label ?? type}: ${count}`} />;
          })}
        </Stack>
        <Divider sx={{ my: 1.5 }} />
        <Typography variant="body2" color="text.secondary">
          {isScale
            ? `${fields.filter((f) => f.type !== "section").length} pergunta(s) · ${bounds ? `escore de ${bounds.min} a ${bounds.max}` : "sem pergunta que pontue"}`
            : `${fields.length} pergunta(s) · ${branchingCount} com lógica de branching · ${metrics.length} alerta(s) configurado(s)`}
        </Typography>
        {isScale && cleanScoreRanges(scoreRanges).map((r, i) => (
          <Typography key={i} variant="body2">{r.min} a {r.max}: {r.label}</Typography>
        ))}
      </Card>
      {warnings.map((w) => (
        <Alert key={w} severity="warning" variant="outlined" sx={{ mb: 2 }}>{w}</Alert>
      ))}
      <Button variant="contained" color="success" size="large" onClick={onSave}>
        Salvar Formulário
      </Button>
    </Box>
  );
};

export default Step5Review;
