import { Box, Card, Typography } from "@mui/material";
import CheckCircleIcon from "@mui/icons-material/CheckCircle";
import { FieldType } from "../../../types/form";
import { FIELD_TYPE_CATALOG, FIELD_TYPE_CATEGORIES } from "../constants";

type Props = {
  value?: FieldType | "";
  onSelect: (type: FieldType) => void;
  /** Limita os tipos oferecidos (usado pelas escalas). Sem isso, mostra todos. */
  allowedTypes?: FieldType[];
};

// Galeria visual usada tanto para escolher o tipo de uma pergunta nova quanto
// para trocar o tipo de uma pergunta existente — mesmo catálogo nos dois casos,
// nenhum dos 9 tipos é filtrado/removido, exceto em escalas (allowedTypes).
const FieldTypeGallery: React.FC<Props> = ({ value, onSelect, allowedTypes }) => {
  const entries = FIELD_TYPE_CATALOG.filter((e) => !allowedTypes || allowedTypes.includes(e.type));
  return (
  <Box>
    {FIELD_TYPE_CATEGORIES.filter((c) => entries.some((e) => e.category === c)).map((category) => (
      <Box key={category} sx={{ mb: 2.5 }}>
        <Typography variant="overline" color="text.secondary">{category}</Typography>
        <Box sx={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(130px, 1fr))", gap: 1.5, mt: 0.5 }}>
          {entries.filter((entry) => entry.category === category).map((entry) => {
            const Icon = entry.icon;
            const selected = value === entry.type;
            return (
              <Card
                key={entry.type}
                variant="outlined"
                onClick={() => onSelect(entry.type)}
                sx={{
                  p: 1.5,
                  cursor: "pointer",
                  textAlign: "center",
                  position: "relative",
                  borderColor: selected ? "primary.main" : "divider",
                  borderWidth: selected ? 2 : 1,
                  bgcolor: selected ? "action.selected" : "background.paper",
                  "&:hover": { borderColor: "primary.main", bgcolor: "action.hover" },
                }}
              >
                {selected && (
                  <CheckCircleIcon color="primary" sx={{ position: "absolute", top: 4, right: 4, fontSize: 18 }} />
                )}
                <Icon color={selected ? "primary" : "action"} sx={{ fontSize: 28, mb: 0.5 }} />
                <Typography variant="body2" sx={{ fontWeight: selected ? 600 : 400 }}>
                  {entry.label}
                </Typography>
                <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.25, lineHeight: 1.3 }}>
                  {entry.help}
                </Typography>
              </Card>
            );
          })}
        </Box>
      </Box>
    ))}
  </Box>
  );
};

export default FieldTypeGallery;
