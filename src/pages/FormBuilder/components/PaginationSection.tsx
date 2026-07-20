import {
  Box, Card, FormControlLabel, IconButton, Stack, Tooltip, Typography,
} from "@mui/material";
import Switch from "@mui/material/Switch";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { HELP } from "../constants";

type PaginationSectionProps = {
  isPaginated: boolean;
  setIsPaginated: (v: boolean) => void;
};

const PaginationSection: React.FC<PaginationSectionProps> = ({ isPaginated, setIsPaginated }) => (
  <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
      <Typography variant="subtitle1">Paginação</Typography>
      <Stack direction="row" alignItems="center" spacing={1}>
        <Tooltip title={HELP.isPaginated} arrow>
          <IconButton size="small" tabIndex={-1}><HelpOutlineIcon fontSize="small" /></IconButton>
        </Tooltip>
        <FormControlLabel
          sx={{ m: 0 }}
          control={<Switch checked={isPaginated} onChange={(e) => setIsPaginated(e.target.checked)} />}
          label="Questionário paginado?"
        />
      </Stack>
    </Box>
    {isPaginated && (
      <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 1.5 }}>
        As páginas são definidas inserindo quebras de página entre as perguntas, na etapa "Perguntas".
      </Typography>
    )}
  </Card>
);

export default PaginationSection;
