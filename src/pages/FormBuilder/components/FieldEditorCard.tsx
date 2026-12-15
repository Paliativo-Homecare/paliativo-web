import {
  Box, Checkbox, Chip, FormControlLabel, IconButton, Switch, TextField, ToggleButton,
  ToggleButtonGroup, Tooltip, Typography,
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import EmojiEmotionsIcon from "@mui/icons-material/EmojiEmotions";
import RecordVoiceOverIcon from "@mui/icons-material/RecordVoiceOver";
import PhotoCameraIcon from "@mui/icons-material/PhotoCamera";
import FormatBoldIcon from "@mui/icons-material/FormatBold";
import FormatItalicIcon from "@mui/icons-material/FormatItalic";
import EditNoteIcon from "@mui/icons-material/EditNote";
import { Field } from "../../../types/form";
import { HELP, FIELD_TYPE_CATALOG } from "../constants";
import { EmojiTarget } from "../types";
import FieldHelpHeader from "./FieldHelpHeader";
import ReorderControls from "./ReorderControls";

type FieldWithId = Field & { id: string };

type Props = {
  field: FieldWithId;
  index: number;
  errors: any;
  handleFieldChange: (index: number, key: string, value: any) => void;
  openEmojiPicker: (anchor: HTMLElement, target: EmojiTarget) => void;
  handleOptionChange: (fieldIndex: number, optionIndex: number, value: string) => void;
  addOption: (index: number) => void;
  removeOption: (fieldIndex: number, optionIndex: number) => void;
  handleOptionImageUpload: (fieldIndex: number, optionIndex: number, file: File) => void;
  toggleOptionFreeText: (fieldIndex: number, optionLabel: string) => void;
  /** Em escalas, cada opção tem um valor que soma no escore e não há resposta livre. */
  isScale: boolean;
  handleOptionValueChange: (fieldIndex: number, optionIndex: number, value: number | undefined) => void;
  pageNumber?: number;
  onOpenTypeGallery: () => void;
  onRemove: () => void;
  canMoveUp: boolean;
  canMoveDown: boolean;
  onMoveUp: () => void;
  onMoveDown: () => void;
};

const FieldEditorCard: React.FC<Props> = ({
  field, index, errors,
  handleFieldChange, openEmojiPicker, handleOptionChange, addOption, removeOption, handleOptionImageUpload,
  toggleOptionFreeText, isScale, handleOptionValueChange, pageNumber,
  onOpenTypeGallery, onRemove,
  canMoveUp, canMoveDown, onMoveUp, onMoveDown,
}) => {
  const catalogEntry = FIELD_TYPE_CATALOG.find((e) => e.type === field.type);
  const TypeIcon = catalogEntry?.icon;
  const reorder = (
    <ReorderControls canMoveUp={canMoveUp} canMoveDown={canMoveDown} onMoveUp={onMoveUp} onMoveDown={onMoveDown} />
  );

  const optionValueInput = (value: number | undefined, optionIndex: number) => (
    <Tooltip title={HELP.optionValue}>
      <TextField
        size="small"
        type="number"
        label="Valor"
        value={value ?? ""}
        onChange={(e) =>
          handleOptionValueChange(index, optionIndex, e.target.value === "" ? undefined : Number(e.target.value))
        }
        error={!!errors?.optionValues && value === undefined}
        sx={{ width: 90, flexShrink: 0 }}
      />
    </Tooltip>
  );

  // ── SEÇÃO: card especial ──
  if (field.type === "section") {
    return (
      <Box sx={{ border: "1px solid #ccc", borderRadius: 2, p: 2, mb: 2, display: "flex", gap: 1 }}>
        {reorder}
        <Box sx={{ flex: 1, minWidth: 0 }}>
          <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
            <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
              <Chip
                icon={TypeIcon ? <TypeIcon fontSize="small" /> : undefined}
                label="Seção / Separador · trocar tipo"
                size="small"
                color="secondary"
                onClick={onOpenTypeGallery}
              />
              {typeof pageNumber === "number" && (
                <Chip size="small" variant="outlined" label={`Pág. ${pageNumber}`} />
              )}
            </Box>
            <IconButton onClick={onRemove} color="error" size="small">
              <DeleteIcon fontSize="small" />
            </IconButton>
          </Box>
          <Box sx={{ display: "flex", gap: 1, mb: 2, alignItems: "flex-start" }}>
            <Tooltip title="Ícone exibido centralizado acima do título">
              <IconButton
                onClick={(e) => openEmojiPicker(e.currentTarget, { type: "field", fieldIdx: index })}
                sx={{ mt: 0.5, border: "1px solid #ddd", borderRadius: 1, minWidth: 42, height: 42, fontSize: 22 }}
              >
                {field.icon || <EmojiEmotionsIcon fontSize="small" color="action" />}
              </IconButton>
            </Tooltip>
            <TextField
              fullWidth
              label="Título da seção"
              value={field.displayText}
              onChange={(e) => handleFieldChange(index, "displayText", e.target.value)}
              error={!!errors?.displayText}
              helperText={errors?.displayText ? "Campo obrigatório" : ""}
            />
          </Box>
          <TextField
            fullWidth
            multiline
            rows={2}
            label="Texto explicativo (opcional)"
            value={field.description}
            onChange={(e) => handleFieldChange(index, "description", e.target.value)}
            sx={{ mb: 2 }}
          />
          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
            Tamanho do título e do ícone
          </Typography>
          <ToggleButtonGroup
            value={field.sectionTitleSize || "medium"}
            exclusive
            size="small"
            onChange={(_, v) => { if (v) handleFieldChange(index, "sectionTitleSize", v); }}
            sx={{ mb: 2 }}
          >
            <ToggleButton value="small">P</ToggleButton>
            <ToggleButton value="medium">M</ToggleButton>
            <ToggleButton value="large">G</ToggleButton>
            <ToggleButton value="xlarge">XG</ToggleButton>
          </ToggleButtonGroup>

          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
            Tamanho do texto explicativo
          </Typography>
          <ToggleButtonGroup
            value={field.sectionTextSize || "medium"}
            exclusive
            size="small"
            onChange={(_, v) => { if (v) handleFieldChange(index, "sectionTextSize", v); }}
            sx={{ mb: 2 }}
          >
            <ToggleButton value="small">P</ToggleButton>
            <ToggleButton value="medium">M</ToggleButton>
            <ToggleButton value="large">G</ToggleButton>
            <ToggleButton value="xlarge">XG</ToggleButton>
          </ToggleButtonGroup>

          <Typography variant="caption" color="text.secondary" sx={{ display: "block", mb: 0.5 }}>
            Estilo do texto explicativo
          </Typography>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <ToggleButton
              value="bold"
              selected={!!field.sectionTextBold}
              onChange={() => handleFieldChange(index, "sectionTextBold", !field.sectionTextBold)}
              size="small"
            >
              <FormatBoldIcon fontSize="small" />
            </ToggleButton>
            <ToggleButton
              value="italic"
              selected={!!field.sectionTextItalic}
              onChange={() => handleFieldChange(index, "sectionTextItalic", !field.sectionTextItalic)}
              size="small"
            >
              <FormatItalicIcon fontSize="small" />
            </ToggleButton>
            <Tooltip title="Cor do texto explicativo">
              <Box
                component="input"
                type="color"
                value={field.sectionTextColor || "#ffffff"}
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => handleFieldChange(index, "sectionTextColor", e.target.value)}
                style={{ width: 36, height: 36, padding: 2, border: "1px solid #ccc", borderRadius: 4, cursor: "pointer" }}
              />
            </Tooltip>
          </Box>
        </Box>
      </Box>
    );
  }

  // ── CAMPO NORMAL ──
  return (
    <Box sx={{ border: "1px solid #ccc", borderRadius: 2, p: 2, mb: 2, display: "flex", gap: 1 }}>
      {reorder}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", mb: 1.5 }}>
          <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
            <Chip
              icon={TypeIcon ? <TypeIcon fontSize="small" /> : undefined}
              label={catalogEntry ? `${catalogEntry.label} · trocar tipo` : "Escolher tipo"}
              size="small"
              color={errors?.type ? "error" : "primary"}
              variant={catalogEntry ? "filled" : "outlined"}
              onClick={onOpenTypeGallery}
            />
            {typeof pageNumber === "number" && (
              <Chip size="small" variant="outlined" label={`Pág. ${pageNumber}`} />
            )}
          </Box>
          <IconButton onClick={onRemove} color="error" size="small">
            <DeleteIcon fontSize="small" />
          </IconButton>
        </Box>

        {/* Linha: variableName + displayText com emoji */}
        <Box sx={{ display: "flex", gap: 1, mb: 2, alignItems: "flex-start" }}>
          <TextField
            sx={{ flex: 1 }}
            label="Nome da Variável"
            value={field.variableName}
            onChange={(e) => handleFieldChange(index, "variableName", e.target.value)}
            error={!!errors?.variableName}
            helperText={typeof errors?.variableName === "string" ? errors.variableName : errors?.variableName ? "Obrigatório" : ""}
          />
          {/* emoji da pergunta */}
          <Tooltip title={HELP.icon}>
            <IconButton
              onClick={(e) => openEmojiPicker(e.currentTarget, { type: "field", fieldIdx: index })}
              sx={{ mt: 0.5, border: "1px solid #ddd", borderRadius: 1, minWidth: 42, height: 42, fontSize: 22 }}
            >
              {field.icon || <EmojiEmotionsIcon fontSize="small" color="action" />}
            </IconButton>
          </Tooltip>
          <TextField
            sx={{ flex: 1.5 }}
            label="Texto Apresentado"
            value={field.displayText}
            onChange={(e) => handleFieldChange(index, "displayText", e.target.value)}
            error={!!errors?.displayText}
            helperText={errors?.displayText ? "Obrigatório" : ""}
          />
        </Box>

        {/* Sensível + TTS */}
        <Box sx={{ display: "flex", gap: 2, mb: 1, flexWrap: "wrap" }}>
          <FormControlLabel
            control={
              <Checkbox
                checked={field.sensitive}
                onChange={(e) => handleFieldChange(index, "sensitive", e.target.checked)}
              />
            }
            label="Variável Sensível"
          />
          <Tooltip title={HELP.readable}>
            <FormControlLabel
              control={
                <Switch
                  size="small"
                  checked={!!field.readable}
                  onChange={(e) => handleFieldChange(index, "readable", e.target.checked)}
                />
              }
              label={
                <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                  <RecordVoiceOverIcon fontSize="small" color="action" />
                  <Typography variant="caption">Leitura em voz</Typography>
                </Box>
              }
            />
          </Tooltip>
        </Box>

        {/* Opções — select / list / checkbox (com emoji) */}
        {(["select", "list", "checkbox"].includes(field.type as string)) && (
          <>
            <FieldHelpHeader title="Opções" help={HELP.options} />
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Adicione os valores:</Typography>
            {(field.options ?? []).map((option, optionIndex) => (
              <Box key={option.id ?? optionIndex} sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5 }}>
                <Tooltip title="Emoji da opção">
                  <IconButton
                    size="small"
                    onClick={(e) => openEmojiPicker(e.currentTarget, { type: "option", fieldIdx: index, optIdx: optionIndex })}
                    sx={{ border: "1px solid #ddd", borderRadius: 1, p: 0.5, fontSize: 18, minWidth: 36 }}
                  >
                    {option.icon || "😊"}
                  </IconButton>
                </Tooltip>
                <TextField
                  fullWidth
                  size="small"
                  label={`Opção ${optionIndex + 1}`}
                  value={option.label}
                  onChange={(e) => handleOptionChange(index, optionIndex, e.target.value)}
                  error={errors?.options}
                  helperText={errors?.options ? "Preencha todas as opções." : ""}
                />
                {isScale ? optionValueInput(option.value, optionIndex) : <Tooltip title="Permitir resposta livre nesta opção">
                  <IconButton
                    size="small"
                    onClick={() => toggleOptionFreeText(index, option.label)}
                    color={(field.freeTextOptions ?? []).includes(option.label) ? "primary" : "default"}
                    sx={{
                      border: "1px solid",
                      borderColor: (field.freeTextOptions ?? []).includes(option.label) ? "primary.main" : "#ddd",
                      borderRadius: 1,
                    }}
                  >
                    <EditNoteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>}
                {(field.options ?? []).length > 1 && (
                  <IconButton onClick={() => removeOption(index, optionIndex)} color="error" size="small">
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                )}
                <IconButton onClick={() => addOption(index)} color="primary" size="small">
                  <AddIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
          </>
        )}

        {/* card-select */}
        {field.type === "card-select" && (
          <>
            <FieldHelpHeader title="Cards / Opções" help={HELP.cardSelect} />
            <Typography variant="subtitle2" sx={{ mb: 1 }}>Configure cada card:</Typography>
            {(field.options ?? []).map((option, optionIndex) => (
              <Box
                key={option.id ?? optionIndex}
                sx={{ display: "flex", alignItems: "center", gap: 1, mb: 1.5, p: 1.5, border: "1px solid #eee", borderRadius: 2 }}
              >
                {option.image && (
                  <Box
                    component="img"
                    src={option.image}
                    sx={{ width: 48, height: 48, objectFit: "cover", borderRadius: 1, flexShrink: 0 }}
                  />
                )}
                <TextField
                  size="small"
                  label="Texto do card"
                  value={option.label}
                  onChange={(e) => handleOptionChange(index, optionIndex, e.target.value)}
                  error={errors?.options}
                  sx={{ flex: 1 }}
                />
                <Tooltip title="Emoji do card">
                  <IconButton
                    size="small"
                    onClick={(e) => openEmojiPicker(e.currentTarget, { type: "option", fieldIdx: index, optIdx: optionIndex })}
                    sx={{ border: "1px solid #ddd", borderRadius: 1, p: 0.5, fontSize: 18, minWidth: 36 }}
                  >
                    {option.icon || "😊"}
                  </IconButton>
                </Tooltip>
                <Tooltip title="Imagem do card">
                  <IconButton size="small" component="label">
                    <PhotoCameraIcon fontSize="small" />
                    <input
                      hidden
                      accept="image/*"
                      type="file"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) handleOptionImageUpload(index, optionIndex, file);
                      }}
                    />
                  </IconButton>
                </Tooltip>
                {isScale ? optionValueInput(option.value, optionIndex) : <Tooltip title="Permitir resposta livre nesta opção">
                  <IconButton
                    size="small"
                    onClick={() => toggleOptionFreeText(index, option.label)}
                    color={(field.freeTextOptions ?? []).includes(option.label) ? "primary" : "default"}
                    sx={{
                      border: "1px solid",
                      borderColor: (field.freeTextOptions ?? []).includes(option.label) ? "primary.main" : "#ddd",
                      borderRadius: 1,
                    }}
                  >
                    <EditNoteIcon fontSize="small" />
                  </IconButton>
                </Tooltip>}
                {(field.options ?? []).length > 1 && (
                  <IconButton size="small" onClick={() => removeOption(index, optionIndex)} color="error">
                    <DeleteIcon fontSize="small" />
                  </IconButton>
                )}
                <IconButton size="small" onClick={() => addOption(index)} color="primary">
                  <AddIcon fontSize="small" />
                </IconButton>
              </Box>
            ))}
            {errors?.options && (
              <Typography color="error" variant="caption">Preencha o texto de todos os cards.</Typography>
            )}
          </>
        )}

        {errors?.optionValues && (
          <Typography color="error" variant="caption">Informe o valor numérico de todas as opções.</Typography>
        )}

        {/* Slider */}
        {field.type === "slider" && (
          <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
            <Box sx={{ flex: 1 }}>
              <FieldHelpHeader title="Valor Mínimo" help={HELP.sliderMin} />
              <TextField
                fullWidth type="number" label="Valor Mínimo" value={field.min ?? ""}
                onChange={(e) => handleFieldChange(index, "min", e.target.value === "" ? null : Number(e.target.value))}
                error={!!errors?.min} helperText={errors?.min}
              />
            </Box>
            <Box sx={{ flex: 1 }}>
              <FieldHelpHeader title="Valor Máximo" help={HELP.sliderMax} />
              <TextField
                fullWidth type="number" label="Valor Máximo" value={field.max ?? ""}
                onChange={(e) => handleFieldChange(index, "max", e.target.value === "" ? null : Number(e.target.value))}
                error={!!errors?.max} helperText={errors?.max}
              />
            </Box>
          </Box>
        )}

        <FieldHelpHeader title="Texto do Campo" help={HELP.label} />
        <TextField
          fullWidth label="Texto do Campo" value={field.label}
          onChange={(e) => handleFieldChange(index, "label", e.target.value)}
          error={!!errors?.label}
          helperText={errors?.label ? "Campo obrigatório" : ""}
          sx={{ mb: 2, mt: 1 }}
        />

        <FieldHelpHeader title="Explicação do Campo" help={HELP.description} />
        <TextField
          fullWidth label="Explicação do Campo" value={field.description}
          onChange={(e) => handleFieldChange(index, "description", e.target.value)}
          error={!!errors?.description}
          helperText={errors?.description ? "Campo obrigatório" : ""}
          sx={{ mb: 0.5, mt: 1 }}
        />
      </Box>
    </Box>
  );
};

export default FieldEditorCard;
