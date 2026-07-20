import { Box, IconButton, Popover } from "@mui/material";
import { COMMON_EMOJIS } from "../constants";

const EmojiPickerPopover: React.FC<{
  anchorEl: HTMLElement | null;
  onClose: () => void;
  onSelect: (emoji: string) => void;
}> = ({ anchorEl, onClose, onSelect }) => (
  <Popover
    open={Boolean(anchorEl)}
    anchorEl={anchorEl}
    onClose={onClose}
    anchorOrigin={{ vertical: "bottom", horizontal: "left" }}
  >
    <Box sx={{ p: 1, display: "flex", flexWrap: "wrap", maxWidth: 260, gap: 0.25 }}>
      {COMMON_EMOJIS.map((e) => (
        <IconButton
          key={e}
          size="small"
          onClick={() => { onSelect(e); onClose(); }}
          sx={{ fontSize: 20, p: 0.5 }}
        >
          {e}
        </IconButton>
      ))}
    </Box>
  </Popover>
);

export default EmojiPickerPopover;
