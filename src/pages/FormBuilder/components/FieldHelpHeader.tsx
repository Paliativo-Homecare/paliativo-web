import { Box, IconButton, Tooltip, Typography } from "@mui/material";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { FieldHelpHeaderProps } from "../types";

const FieldHelpHeader: React.FC<FieldHelpHeaderProps> = ({ title, help, sx }) => (
  <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mt: 2, ...sx }}>
    <Typography variant="subtitle2">{title}</Typography>
    <Tooltip title={help} arrow>
      <IconButton size="small" tabIndex={-1}>
        <HelpOutlineIcon fontSize="small" />
      </IconButton>
    </Tooltip>
  </Box>
);

export default FieldHelpHeader;
