import { Box, IconButton, Tooltip } from "@mui/material";
import ArrowUpwardIcon from "@mui/icons-material/ArrowUpward";
import ArrowDownwardIcon from "@mui/icons-material/ArrowDownward";

type Props = {
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
};

const ReorderControls: React.FC<Props> = ({ canMoveUp, canMoveDown, onMoveUp, onMoveDown }) => (
  <Box sx={{ display: "flex", flexDirection: "column", flexShrink: 0 }}>
    <Tooltip title="Mover pergunta para cima">
      <span>
        <IconButton size="small" onClick={onMoveUp} disabled={!canMoveUp}>
          <ArrowUpwardIcon fontSize="small" />
        </IconButton>
      </span>
    </Tooltip>
    <Tooltip title="Mover pergunta para baixo">
      <span>
        <IconButton size="small" onClick={onMoveDown} disabled={!canMoveDown}>
          <ArrowDownwardIcon fontSize="small" />
        </IconButton>
      </span>
    </Tooltip>
  </Box>
);

export default ReorderControls;
