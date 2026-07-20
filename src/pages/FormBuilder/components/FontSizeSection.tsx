import { Card, IconButton, ToggleButton, ToggleButtonGroup, Tooltip, Typography, Box } from "@mui/material";
import FormatSizeIcon from "@mui/icons-material/FormatSize";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { HELP } from "../constants";

type FontSizeSectionProps = {
  fontSize: "small" | "medium" | "large" | "xlarge";
  setFontSize: React.Dispatch<React.SetStateAction<"small" | "medium" | "large" | "xlarge">>;
};

const FontSizeSection: React.FC<FontSizeSectionProps> = ({ fontSize, setFontSize }) => (
  <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
    <Box sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
      <FormatSizeIcon color="action" fontSize="small" />
      <Typography variant="subtitle1">Tamanho do Texto</Typography>
      <Tooltip title={HELP.fontSize} arrow>
        <IconButton size="small" tabIndex={-1}><HelpOutlineIcon fontSize="small" /></IconButton>
      </Tooltip>
    </Box>
    <ToggleButtonGroup
      value={fontSize}
      exclusive
      onChange={(_, v) => { if (v) setFontSize(v as "small" | "medium" | "large" | "xlarge"); }}
      size="small"
    >
      <ToggleButton value="small">P</ToggleButton>
      <ToggleButton value="medium">M</ToggleButton>
      <ToggleButton value="large">G</ToggleButton>
      <ToggleButton value="xlarge">XG</ToggleButton>
    </ToggleButtonGroup>
    <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
      P = 13px · M = 15px · G = 18px · XG = 22px
    </Typography>
  </Card>
);

export default FontSizeSection;
