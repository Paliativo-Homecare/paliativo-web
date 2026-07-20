import {
  Box, Card, Collapse, FormControlLabel, IconButton, Switch, TextField, Tooltip, Typography,
} from "@mui/material";
import InfoOutlinedIcon from "@mui/icons-material/InfoOutlined";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";
import ExpandLessIcon from "@mui/icons-material/ExpandLess";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { HELP } from "../constants";

type IntroPageSectionProps = {
  introExpanded: boolean;
  setIntroExpanded: React.Dispatch<React.SetStateAction<boolean>>;
  introTitle: string;
  setIntroTitle: (v: string) => void;
  introContent: string;
  setIntroContent: (v: string) => void;
  introShowAlways: boolean;
  setIntroShowAlways: (v: boolean) => void;
};

const IntroPageSection: React.FC<IntroPageSectionProps> = ({
  introExpanded, setIntroExpanded,
  introTitle, setIntroTitle,
  introContent, setIntroContent,
  introShowAlways, setIntroShowAlways,
}) => (
  <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
    <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
      <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
        <InfoOutlinedIcon color="primary" fontSize="small" />
        <Typography variant="subtitle1">Página Inicial do Questionário</Typography>
        <Tooltip title={HELP.introPage} arrow>
          <IconButton size="small" tabIndex={-1}><HelpOutlineIcon fontSize="small" /></IconButton>
        </Tooltip>
      </Box>
      <IconButton size="small" onClick={() => setIntroExpanded((v) => !v)}>
        {introExpanded ? <ExpandLessIcon /> : <ExpandMoreIcon />}
      </IconButton>
    </Box>
    <Collapse in={introExpanded}>
      <Box sx={{ mt: 2 }}>
        <TextField
          fullWidth
          label="Título da página inicial"
          value={introTitle}
          onChange={(e) => setIntroTitle(e.target.value)}
          sx={{ mb: 2 }}
        />
        <TextField
          fullWidth
          multiline
          rows={4}
          label="Conteúdo explicativo"
          value={introContent}
          onChange={(e) => setIntroContent(e.target.value)}
          helperText="Texto exibido antes do questionário começar"
          sx={{ mb: 2 }}
        />
        <FormControlLabel
          control={
            <Switch
              checked={introShowAlways}
              onChange={(e) => setIntroShowAlways(e.target.checked)}
            />
          }
          label={
            <Typography variant="body2">
              Exibir sempre — gera botão <strong>ℹ</strong> no app para o paciente revisitar
            </Typography>
          }
        />
      </Box>
    </Collapse>
  </Card>
);

export default IntroPageSection;
