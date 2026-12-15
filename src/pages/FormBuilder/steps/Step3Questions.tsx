import { useState } from "react";
import { Box, Button, Chip, Dialog, DialogContent, DialogTitle, Divider, Typography } from "@mui/material";
import AddIcon from "@mui/icons-material/Add";
import DeleteIcon from "@mui/icons-material/Delete";
import { Field, FieldType } from "../../../types/form";
import FieldEditorCard from "../components/FieldEditorCard";
import FieldTypeGallery from "../components/FieldTypeGallery";
import { EmojiTarget } from "../types";
import { SCALE_FIELD_TYPES } from "../scale";
import { computePages } from "../../../utils/pagination";

type FieldWithId = Field & { id: string };

type Props = {
  fields: FieldWithId[];
  errors: { [key: number]: any };
  handleFieldChange: (index: number, key: string, value: any) => void;
  addField: (type: FieldType) => void;
  removeField: (index: number) => void;
  moveFieldUp: (index: number) => void;
  moveFieldDown: (index: number) => void;
  handleOptionChange: (fieldIndex: number, optionIndex: number, value: string) => void;
  addOption: (index: number) => void;
  removeOption: (fieldIndex: number, optionIndex: number) => void;
  openEmojiPicker: (anchor: HTMLElement, target: EmojiTarget) => void;
  handleOptionImageUpload: (fieldIndex: number, optionIndex: number, file: File) => void;
  toggleOptionFreeText: (fieldIndex: number, optionLabel: string) => void;
  isPaginated: boolean;
  isScale: boolean;
  handleOptionValueChange: (fieldIndex: number, optionIndex: number, value: number | undefined) => void;
};

const PageBreakDivider: React.FC<{
  active: boolean;
  pageNumber?: number;
  onToggle: () => void;
}> = ({ active, pageNumber, onToggle }) => (
  <Box sx={{ display: "flex", alignItems: "center", my: 1.5 }}>
    <Divider sx={{ flex: 1, borderStyle: active ? "solid" : "dashed", borderColor: active ? "primary.main" : "divider" }} />
    {active ? (
      <Chip
        size="small"
        color="primary"
        label={`Página ${pageNumber}`}
        onDelete={onToggle}
        deleteIcon={<DeleteIcon fontSize="small" />}
        sx={{ mx: 1 }}
      />
    ) : (
      <Chip
        size="small"
        variant="outlined"
        icon={<AddIcon fontSize="small" />}
        label="Quebra de página"
        onClick={onToggle}
        sx={{ mx: 1, cursor: "pointer" }}
      />
    )}
    <Divider sx={{ flex: 1, borderStyle: active ? "solid" : "dashed", borderColor: active ? "primary.main" : "divider" }} />
  </Box>
);

const Step3Questions: React.FC<Props> = ({
  fields, errors, handleFieldChange, addField, removeField, moveFieldUp, moveFieldDown,
  handleOptionChange, addOption, removeOption, openEmojiPicker, handleOptionImageUpload, toggleOptionFreeText,
  isPaginated, isScale, handleOptionValueChange,
}) => {
  const [galleryTarget, setGalleryTarget] = useState<number | "new" | null>(null);

  const handleSelectType = (type: FieldType) => {
    if (galleryTarget === "new") addField(type);
    else if (typeof galleryTarget === "number") handleFieldChange(galleryTarget, "type", type);
    setGalleryTarget(null);
  };

  const pages = isPaginated ? computePages(fields, true) : [];
  const pageNumberByFieldId = new Map<string, number>();
  pages.forEach((group, i) => group.forEach((f) => pageNumberByFieldId.set(f.id, i + 1)));

  return (
    <Box>
      <Typography variant="h6" gutterBottom>Perguntas</Typography>
      <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
        {isScale
          ? "Adicione as perguntas da escala e o valor de cada opção: o app soma os valores para calcular o escore."
          : "Adicione as perguntas do questionário. Use as setas para reordenar — regras de lógica condicional e cores de gráfico ficam na próxima etapa, opcional."}
      </Typography>

      {isPaginated && (
        <Box sx={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 1, mb: 2, p: 1.5, border: "1px dashed", borderColor: "divider", borderRadius: 2 }}>
          <Typography variant="caption" color="text.secondary" sx={{ mr: 0.5 }}>📄 Páginas:</Typography>
          {pages.map((group, i) => (
            <Chip key={i} size="small" variant="outlined" label={`Página ${i + 1} (${group.length})`} />
          ))}
        </Box>
      )}

      {fields.map((field, index) => (
        <Box key={field.id}>
          {isPaginated && index > 0 && (
            <PageBreakDivider
              active={!!field.pageBreakBefore}
              pageNumber={pageNumberByFieldId.get(field.id)}
              onToggle={() => handleFieldChange(index, "pageBreakBefore", !field.pageBreakBefore)}
            />
          )}
          <FieldEditorCard
            field={field}
            index={index}
            errors={errors[index] ?? {}}
            handleFieldChange={handleFieldChange}
            openEmojiPicker={openEmojiPicker}
            handleOptionChange={handleOptionChange}
            addOption={addOption}
            removeOption={removeOption}
            handleOptionImageUpload={handleOptionImageUpload}
            toggleOptionFreeText={toggleOptionFreeText}
            isScale={isScale}
            handleOptionValueChange={handleOptionValueChange}
            pageNumber={isPaginated ? pageNumberByFieldId.get(field.id) : undefined}
            onOpenTypeGallery={() => setGalleryTarget(index)}
            onRemove={() => removeField(index)}
            canMoveUp={index > 0}
            canMoveDown={index < fields.length - 1}
            onMoveUp={() => moveFieldUp(index)}
            onMoveDown={() => moveFieldDown(index)}
          />
        </Box>
      ))}

      <Button
        variant="contained"
        color="primary"
        startIcon={<AddIcon />}
        onClick={() => setGalleryTarget("new")}
        sx={{ mt: 1 }}
      >
        Adicionar Pergunta
      </Button>

      <Dialog open={galleryTarget !== null} onClose={() => setGalleryTarget(null)} maxWidth="sm" fullWidth>
        <DialogTitle>{galleryTarget === "new" ? "Escolha o tipo da pergunta" : "Trocar tipo da pergunta"}</DialogTitle>
        <DialogContent>
          <FieldTypeGallery
            value={typeof galleryTarget === "number" ? fields[galleryTarget]?.type : ""}
            onSelect={handleSelectType}
            allowedTypes={isScale ? SCALE_FIELD_TYPES : undefined}
          />
        </DialogContent>
      </Dialog>
    </Box>
  );
};

export default Step3Questions;
