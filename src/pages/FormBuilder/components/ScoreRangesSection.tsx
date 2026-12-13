import { Alert, Box, Button, IconButton, TextField, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import FieldHelpHeader from "./FieldHelpHeader";
import { HELP } from "../constants";
import { ScoreRangeDraft, scoreRangesError } from "../scale";

type Props = {
  ranges: ScoreRangeDraft[];
  setRanges: React.Dispatch<React.SetStateAction<ScoreRangeDraft[]>>;
  bounds: { min: number; max: number } | null;
};

const toNumber = (v: string) => (v === "" ? null : Number(v));

const ScoreRangesSection: React.FC<Props> = ({ ranges, setRanges, bounds }) => {
  const update = (id: string, patch: Partial<ScoreRangeDraft>) =>
    setRanges((prev) => prev.map((r) => (r.id === id ? { ...r, ...patch } : r)));
  const error = scoreRangesError(ranges);

  return (
    <Box sx={{ mb: 2 }}>
      <FieldHelpHeader title="Faixas de interpretação (opcional)" help={HELP.scoreRanges} />
      <Typography variant="body2" color="text.secondary" sx={{ mb: 1.5 }}>
        {bounds
          ? `Com as perguntas atuais, o escore vai de ${bounds.min} a ${bounds.max}.`
          : "O escore possível aparece aqui depois que você criar as perguntas."}
      </Typography>

      {ranges.map((r) => (
        <Box key={r.id} sx={{ display: "flex", gap: 1, mb: 1.5, alignItems: "center" }}>
          <TextField
            size="small" type="number" label="De" sx={{ width: 100 }}
            value={r.min ?? ""}
            onChange={(e) => update(r.id, { min: toNumber(e.target.value) })}
          />
          <TextField
            size="small" type="number" label="Até" sx={{ width: 100 }}
            value={r.max ?? ""}
            onChange={(e) => update(r.id, { max: toNumber(e.target.value) })}
          />
          <TextField
            size="small" label="Interpretação" sx={{ flex: 1 }}
            value={r.label}
            onChange={(e) => update(r.id, { label: e.target.value })}
          />
          <IconButton
            size="small" color="error" aria-label="Remover faixa"
            onClick={() => setRanges((prev) => prev.filter((x) => x.id !== r.id))}
          >
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>
      ))}
      {error && <Alert severity="warning" variant="outlined" sx={{ mb: 1.5 }}>{error}</Alert>}

      <Button
        size="small" startIcon={<AddIcon />}
        onClick={() => setRanges((prev) => [...prev, { id: crypto.randomUUID(), min: null, max: null, label: "" }])}
      >
        Adicionar faixa
      </Button>
    </Box>
  );
};

export default ScoreRangesSection;
