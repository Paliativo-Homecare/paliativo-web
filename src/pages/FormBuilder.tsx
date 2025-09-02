import { useState, useEffect } from "react";
import { db } from "../firebaseConfig";
import { collection, addDoc, doc, getDoc, updateDoc } from "firebase/firestore";
import { useParams, useNavigate } from "react-router-dom";
import {
  Box,
  TextField,
  Button,
  Select,
  MenuItem,
  FormControl,
  InputLabel,
  Checkbox,
  FormControlLabel,
  Typography,
  IconButton,
  Container,
  Switch,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  CircularProgress,
  Tooltip
} from "@mui/material";
import MobilePreview from "../components/MobilePreview";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";
import HelpOutlineIcon from "@mui/icons-material/HelpOutline";
import { Card, Stack, InputAdornment } from "@mui/material"

type FieldHelpHeaderProps = {
  title: string;
  help: string;
  sx?: any;
};

const HELP = {
  quizName: "Nome que aparece no app e nas listagens.",
  isPaginated: "Se ativo, divide o questionário em telas.",
  separatedByQuestion: "Mostra uma pergunta por tela.",
  questionsPerPage: "Define quantas perguntas aparecem por tela.",
  variableName: "Identificador único (sem espaços/acentos). Usado como chave no app/Firestore.",
  displayText: "Título curto mostrado acima do campo no aplicativo.",
  sensitive: "Marca esta resposta como sensível (pode limitar quem pode ver/exportar).",
  label: "Rótulo detalhado exibido no app (instrução curta).",
  description: "Texto auxiliar/ajuda mostrado abaixo do campo.",
  options: "Lista de valores que o usuário pode escolher.",
  sliderMin: "Limite inferior do slider.",
  sliderMax: "Limite superior do slider (deve ser maior que o mínimo).",
};


const FormBuilder = () => {
  const makeField = () => ({
    id: crypto.randomUUID(),  
    variableName: "",
    displayText: "",
    sensitive: false,
    type: "",
    label: "",
    description: "",
    options: [""],
    min: null,
    max: null,
  })

  const [formType, setFormType] = useState("");
  const [fields, setFields] = useState([ makeField() ]);
  const [errors, setErrors] = useState<{ [key: number]: any }>({});
  const [formTypeError, setFormTypeError] = useState(false);
  const [quizName, setQuizName] = useState("");
  const [isPaginated, setIsPaginated] = useState(false);
  const [separatedByQuestion, setSeparatedByQuestion] = useState(false);
  const [questionsPerPage, setQuestionsPerPage] = useState(2);
  const [showModal, setShowModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [loading, setLoading] = useState(false);
  const [successDialog, setSuccessDialog] = useState(false);

  const { id: formId } = useParams();
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      if (!formId) return;
      setLoading(true);
      try {
        const ref = doc(db, "forms", formId);
        const snap = await getDoc(ref);
        if (snap.exists()) {
          const data: any = snap.data();

          // 1) cabeçalho
          setFormType(data.formType || "");
          if (data.formType === "questionnaire") {
            setQuizName(data.quizName || "");
            setIsPaginated(!!data.isPaginated);
            setSeparatedByQuestion(!!data.separatedByQuestion);
            setQuestionsPerPage(
              typeof data.questionsPerPage === "number" ? data.questionsPerPage : 2
            );
          } else {
            setQuizName("");
            setIsPaginated(false);
            setSeparatedByQuestion(false);
            setQuestionsPerPage(2);
          }

          // 2) fields: aceita 'fields' (preferido) ou 'formattedFields'
          const rawFields: any[] = data.fields || data.formattedFields || [];
          const withIds = rawFields.map((f) => ({
            id: crypto.randomUUID(),
            variableName: f.variableName || "",
            displayText: f.displayText || "",
            sensitive: !!f.sensitive,
            type: f.type || "",
            label: f.label || "",
            description: f.description || "",
            options: Array.isArray(f.options) ? f.options : [""],
            min: f.min ?? null,
            max: f.max ?? null,
          }));

          setFields(withIds.length ? withIds : [makeField()]);
          setErrors({}); // limpa erros antigos
        }
      } catch (e) {
        console.error("Erro ao carregar formulário:", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [formId]);

  const handleFieldChange = (index: number, key: string, value: any) => {
    // const updatedFields = [...fields];
    // updatedFields[index][key] = value;
    // setFields(updatedFields);

    // // Remover erro ao preencher
    // setErrors((prevErrors) => ({ ...prevErrors, [index]: { ...prevErrors[index], [key]: false } }));
  setFields(prev => {
    const next = [...prev];
    const curr = { ...next[index] };

    if (key === 'type') {
      const nextType = value as any;

      // se o tipo não mudou, não reseta nada
      if (curr.type === nextType) return next;

      // aplica o novo tipo
      curr.type = nextType;

      // zera apenas os campos que vêm DEPOIS do "Tipo do Campo"
      curr.label = '';
      curr.description = '';
      curr.min = null;
      curr.max = null;

      // prepara opções (para tipos que usam) — manter 1 campo vazio
      if (nextType === 'select' || nextType === 'list' || nextType === 'checkbox') {
        curr.options = [''];
      } else {
        // pode manter o shape (['']) ou remover; ambas opções funcionam
        curr.options = [''];
      }

      next[index] = curr;
      return next;
    }

    // fluxo normal: apenas atualiza a chave editada
    (curr as any)[key] = value;
    next[index] = curr;
    return next;
  });

  // limpar erros do campo editado
  setErrors(prev => {
    const prevIndexErrors = prev?.[index] ?? {};
    const nextIndexErrors = { ...prevIndexErrors, [key]: false };

    // se trocou o tipo, limpe os erros subsequentes também
    if (key === 'type') {
      delete nextIndexErrors.label;
      delete nextIndexErrors.description;
      delete nextIndexErrors.min;
      delete nextIndexErrors.max;
      delete nextIndexErrors.options;
    }

    return { ...prev, [index]: nextIndexErrors };
  });
};

  

  const addField = () => {
    // Validação: impedir adicionar mais questões que o permitido
    if (formType === "questionnaire" && isPaginated && !separatedByQuestion) {
        if (fields.length >= questionsPerPage) {
          setModalMessage(`O questionário permite no máximo ${questionsPerPage} questões.`);
          setShowModal(true);
          return;
        }
      }
     const newIndex = fields.length; 
     setFields(prev => [...prev, makeField()]);
     setErrors(prev => ({ ...prev, [newIndex]: {} })); // evita “nascer com erro”
  };

  const addOption = (index: number) => {
    const updatedFields = [...fields];
    updatedFields[index].options.push("");
    setFields(updatedFields);
  };

  const removeOption = (fieldIndex: number, optionIndex: number) => {
    const updatedFields = [...fields];

    // Garante que sempre haja pelo menos uma opção
    if (updatedFields[fieldIndex].options.length > 1) {
      updatedFields[fieldIndex].options.splice(optionIndex, 1);
      setFields(updatedFields);
    }
  };

  const removeField = (index: number) => {
    // remove a questão
    setFields(prev => prev.filter((_, i) => i !== index));

    // realinha os índices de errors (como a lista muda de índice)
    setErrors(prev => {
      const next: { [k: number]: any } = {};
      Object.keys(prev).forEach(k => {
        const i = Number(k);
        if (i === index) return; // descarta erros do removido
        const newIdx = i > index ? i - 1 : i;
        next[newIdx] = prev[i];
      });
      return next;
    });
  };

  const handleOptionChange = (fieldIndex: number, optionIndex: number, value: string) => {
    const updatedFields = [...fields];
    updatedFields[fieldIndex].options[optionIndex] = value;
    setFields(updatedFields);
  };

  useEffect(() => {
    if (formType) setFormTypeError(false);
  }, [formType]);

  const validateFields = () => {
    let valid = true;
    const newErrors: { [key: number]: any } = {};

     // Validação do Tipo de Formulário
    if (!formType) {
      setFormTypeError(true);
      valid = false;
    } else {
      setFormTypeError(false);
    }


    fields.forEach((field, index) => {
      newErrors[index] = {};
      if (!field.variableName) {
        newErrors[index].variableName = true;
        valid = false;
      }
      if (!field.displayText) {
        newErrors[index].displayText = true;
        valid = false;
      }
      if (!field.type) {
        newErrors[index].type = true;
        valid = false;
      }
      if (!field.label) {
        newErrors[index].label = true;
        valid = false;
      }
      if (!field.description) {
        newErrors[index].description = true;
        valid = false;
      }

      // Validação para "Selecionável"
      if (field.type === "select" || field.type === "list" || field.type === "checkbox") {
        if (field.options.length === 0 || field.options.some((option) => option.trim() === "")) {
          newErrors[index].options = true;
          valid = false;
        }
      }

     // Validação para "Slider"
     if (field.type === "slider") {
        if (!field.min) {
          newErrors[index].min = "O valor mínimo é obrigatório.";
          valid = false;
        }
        if (!field.max) {
          newErrors[index].max = "O valor máximo é obrigatório.";
          valid = false;
        }
        if (field.min && field.max && parseInt(field.min) >= parseInt(field.max)) {
          newErrors[index].min = "O valor mínimo deve ser menor que o máximo.";
          newErrors[index].max = "O valor máximo deve ser maior que o mínimo.";
          valid = false;
        }
      }
    });
    

    setErrors(newErrors);

    if (formType === "questionnaire" && !quizName.trim()) {
        setModalMessage("O nome do questionário é obrigatório.");
        setShowModal(true);
        return false;
    }

    // Validação específica para questionários paginados
    if (formType === "questionnaire" && isPaginated && !separatedByQuestion) {
        if (fields.length < questionsPerPage) {
          setModalMessage(`O formulário deve conter no mínimo ${questionsPerPage} questões.`);
          setShowModal(true);
          return false;
        }
    }

    return valid;
  };

  const saveForm = async () => {
    if (!validateFields()) {
      return;
    }
    setLoading(true);
    try {
      const formattedFields = fields.map((f) => {
        const { id, ...field } = f; // remove id
        const formattedField: any = { ...field };

        // mantém options só para tipos que usam
        if (field.type === "select" || field.type === "list" || field.type === "checkbox") {
          formattedField.options = (field.options ?? []).map((o: string) => o.trim()).filter(Boolean);
        } else {
          delete formattedField.options;
        }

        // slider: garante números, remove nos demais
        if (field.type === "slider") {
          formattedField.min = field.min == null ? null : Number(field.min);
          formattedField.max = field.max == null ? null : Number(field.max);
        } else {
          delete formattedField.min;
          delete formattedField.max;
        }

        return formattedField;
      });

      const formData = {
        formType,
        formattedFields,
        ...(formType === "questionnaire" && {
          quizName,
          isPaginated,
          separatedByQuestion,
          questionsPerPage: isPaginated && !separatedByQuestion ? questionsPerPage : null,
        }),
      };

      await addDoc(collection(db, "forms"), formData);
      setLoading(false);
      setSuccessDialog(true);
      setFormType("");
      setFields([ makeField() ]);
      setErrors({});
    } catch (error) {
      console.error("Erro ao salvar o formulário:", error);
    }
  };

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

  const PaginationSection: React.FC<{
    isPaginated: boolean;
    setIsPaginated: (v: boolean) => void;
    separatedByQuestion: boolean;
    setSeparatedByQuestion: (v: boolean) => void;
    questionsPerPage: number;
    setQuestionsPerPage: (v: number) => void;
  }> = ({
    isPaginated,
    setIsPaginated,
    separatedByQuestion,
    setSeparatedByQuestion,
    questionsPerPage,
    setQuestionsPerPage,
  }) => {
    return (
      <Card variant="outlined" sx={{ p: 2, mb: 2 }}>
        {/* Header */}
        <Box sx={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 2 }}>
          <Typography variant="subtitle1">Paginação</Typography>

          <Stack direction="row" alignItems="center" spacing={1}>
            <Tooltip title={HELP.isPaginated} arrow>
              <IconButton size="small" tabIndex={-1}>
                <HelpOutlineIcon fontSize="small" />
              </IconButton>
            </Tooltip>
            <FormControlLabel
              sx={{ m: 0 }}
              control={
                <Switch
                  checked={isPaginated}
                  onChange={(e) => setIsPaginated(e.target.checked)}
                />
              }
              label="Questionário paginado?"
            />
          </Stack>
        </Box>

        {/* Conteúdo quando paginado */}
        {isPaginated && (
          <Stack direction={{ xs: "column", sm: "row" }} spacing={2} sx={{ mt: 2 }}>
            {/* Modo de separação */}
            <Box sx={{ flex: 1, minWidth: 240 }}>
              <FieldHelpHeader title="Modo de separação" help={HELP.separatedByQuestion} />
              <FormControlLabel
                sx={{ mt: 1 }}
                control={
                  <Checkbox
                    checked={separatedByQuestion}
                    onChange={(e) => setSeparatedByQuestion(e.target.checked)}
                  />
                }
                label="Separado por questão"
              />
              <Typography variant="caption" color="text.secondary" sx={{ display: "block", mt: 0.5 }}>
                Quando ativo, mostra 1 pergunta por tela.
              </Typography>
            </Box>

            {/* Quantidade por tela (só quando NÃO for separado por questão) */}
            {!separatedByQuestion && (
              <Box sx={{ flex: 1, minWidth: 240 }}>
                <FieldHelpHeader title="Quantidade por tela" help={HELP.questionsPerPage} />
                <TextField
                  sx={{ mt: 1, maxWidth: 240 }}
                  type="number"
                  size="small"
                  label="Quantidade por tela"
                  value={questionsPerPage}
                  onChange={(e) => {
                    const n = Math.max(1, Number(e.target.value || 1));
                    setQuestionsPerPage(n);
                  }}
                  InputProps={{
                    inputProps: { min: 1 },
                    endAdornment: <InputAdornment position="end">Qtd</InputAdornment>,
                  }}
                  helperText="Número de perguntas exibidas por página"
                />
              </Box>
            )}
          </Stack>
        )}
      </Card>
    );
  };

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Criador de Formulários
      </Typography>

   <Box sx={{ display: "grid", gridTemplateColumns: "1fr 400px", gap: 2 }}>
        {/* COLUNA ESQUERDA: seu editor atual */}
        <Box>
          {/* Seletor de Tipo de Formulário */}
          <FormControl fullWidth sx={{ mb: 2 }} error={formTypeError}>
            <InputLabel>Tipo de Formulário</InputLabel>
            <Select value={formType} label="Texto de Formulário" onChange={(e) => setFormType(e.target.value)}>
              <MenuItem value="register">Registro de Usuário</MenuItem>
              <MenuItem value="questionnaire">Registro de Questionário</MenuItem>
            </Select>
            {formTypeError && <Typography color="error">Campo obrigatório</Typography>}
          </FormControl>

          {/* Campos adicionais para Questionário */}
          {formType === "questionnaire" && (
      <>
        <FieldHelpHeader title="Nome do Questionário" help={HELP.quizName} />
        <TextField
          fullWidth
          label="Nome do Questionário"
          value={quizName}
          onChange={(e) => setQuizName(e.target.value)}
          sx={{ mb: 2, mt: 1 }}
        />

        <PaginationSection
          isPaginated={isPaginated}
          setIsPaginated={setIsPaginated}
          separatedByQuestion={separatedByQuestion}
          setSeparatedByQuestion={setSeparatedByQuestion}
          questionsPerPage={questionsPerPage}
          setQuestionsPerPage={setQuestionsPerPage}
        />
      </>
    )}

      {/* Lista de Campos */}
      {fields.map((field, index) => (
        <Box key={field.id} sx={{ border: "1px solid #ccc", borderRadius: 2, p: 2, mb: 2 }}>
          <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
            <FieldHelpHeader title="Nome da Variável" help={HELP.variableName} />
            <TextField
              fullWidth
              label="Nome da Variável"
              value={field.variableName}
              onChange={(e) => handleFieldChange(index, "variableName", e.target.value)}
              error={!!errors[index]?.variableName}
              helperText={errors[index]?.variableName ? "Campo obrigatório" : ""}
            />
            <FieldHelpHeader title="Texto Apresentado" help={HELP.displayText} />
            <TextField
              fullWidth
              label="Texto Apresentado"
              value={field.displayText}
              onChange={(e) => handleFieldChange(index, "displayText", e.target.value)}
              error={!!errors[index]?.displayText}
              helperText={errors[index]?.displayText ? "Campo obrigatório" : ""}
            />
          </Box>
          <FormControl fullWidth sx={{ mb: 2  }} error={errors[index]?.type}>
            <FieldHelpHeader title="Variável Sensível" help={HELP.sensitive} />
            <FormControlLabel
              control={
                <Checkbox
                  checked={field.sensitive}
                  onChange={(e) => handleFieldChange(index, "sensitive", e.target.checked)}
                />
              }
              label="Variável Sensível"
            />
          </FormControl>
          <FormControl fullWidth sx={{ mb: 2 }} error={errors[index]?.type}>
            <InputLabel>Tipo do Campo</InputLabel>
            <Select
              value={field.type || ""}
              label="Tipo do Campo"
              onChange={(e) => handleFieldChange(index, "type", e.target.value)}
            >
              <MenuItem value="text">Texto</MenuItem>
              <MenuItem value="number">Numérico</MenuItem>
              <MenuItem value="select">Selecionável</MenuItem>
              <MenuItem value="date">Data</MenuItem>
              <MenuItem value="slider">Slider</MenuItem>
              <MenuItem value="list">Seleção por listagem</MenuItem>
              <MenuItem value="checkbox">Checkbox</MenuItem>
            </Select>
            {errors[index]?.type && <Typography color="error">Campo obrigatório</Typography>}
          </FormControl>
            {/* Campos Dinâmicos para "Selecionável" */}
          {(field.type === "select" || field.type === "list" || field.type === "checkbox") && (
            <>
              <FieldHelpHeader title="Opções" help={HELP.options} />
              <Typography variant="subtitle1" sx={{mb: 1}}>Adicione novos valores:</Typography>
              {field.options.map((option, optionIndex) => (
                <Box key={optionIndex} sx={{ display: "flex", alignItems: "center", gap: 1, mb: 2 }}>
                  <TextField
                    fullWidth
                    label={`Opção ${optionIndex + 1}`}
                    value={option}
                    onChange={(e) => handleOptionChange(index, optionIndex, e.target.value)}
                    error={errors[index]?.options}
                    helperText={errors[index]?.options ? "Preencha todas as opções." : ""}
                    
                  />
                  {field.options.length > 1 && (
                    <IconButton onClick={() => removeOption(index, optionIndex)} color="error">
                      <DeleteIcon />
                    </IconButton>
                  )}
                  <IconButton onClick={() => addOption(index)} color="primary">
                  <AddIcon />
                </IconButton>
                </Box>
              ))}
              
            </>
          )}

          {/* Campos Dinâmicos para "Slider" */}
          {field.type === "slider" && (
            <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
               <Box sx={{ flex: 1 }}>
                 <FieldHelpHeader title="Valor Mínimo" help={HELP.sliderMin} />
                <TextField fullWidth 
                  type="number" 
                  label="Valor Mínimo" 
                  value={field.min} 
                  onChange={(e) => handleFieldChange(index, "min", e.target.value)}  
                  error={!!errors[index]?.min}
                  helperText={errors[index]?.min}/>
               </Box>
              <Box sx={{ flex: 1 }}>
                <FieldHelpHeader title="Valor Máximo" help={HELP.sliderMax} />
                <TextField fullWidth 
                  type="number" 
                  label="Valor Máximo" 
                  value={field.max} 
                  onChange={(e) => 
                  handleFieldChange(index, "max", e.target.value)} 
                  error={!!errors[index]?.max}
                  helperText={errors[index]?.max}/>
              </Box>
              
            </Box>
          )}
          <FieldHelpHeader title="Texto do Campo" help={HELP.label} />
          <TextField
            fullWidth
            label="Texto do Campo"
            value={field.label}
            onChange={(e) => handleFieldChange(index, "label", e.target.value)}
            error={errors[index]?.label}
            helperText={errors[index]?.label ? "Campo obrigatório" : ""}
            sx={{ mb: 2, mt: 1 }}
          />
          <FieldHelpHeader title="Explicação do Campo" help={HELP.description} />
          <TextField
            fullWidth
            label="Explicação do Campo"
            value={field.description}
            onChange={(e) => handleFieldChange(index, "description", e.target.value)}
            error={errors[index]?.description}
            helperText={errors[index]?.description ? "Campo obrigatório" : ""}
            sx={{ mb: 2, mt: 1 }}
          />

          <IconButton onClick={() => removeField(index)} color="error">
            <DeleteIcon />
          </IconButton>
        </Box>
      ))}

      {/* Botões */}
      <Button variant="contained" color="primary" onClick={addField} sx={{ mt: 2, mr: 2 }}>
        Adicionar nova Questão
      </Button>

      <Button variant="contained" color="success" onClick={saveForm} sx={{ mt: 2 }}>
        Salvar Formulário
      </Button>
      </Box>
       <Box>
          <MobilePreview
            title={quizName || "Questionário"}
            fields={fields as any}
            isPaginated={isPaginated}
            separatedByQuestion={separatedByQuestion}
            questionsPerPage={isPaginated && !separatedByQuestion ? questionsPerPage : null}
          />
        </Box>
      </Box>

    {/* Modal de erro */}
    <Dialog open={showModal} onClose={() => setShowModal(false)}>
        <DialogTitle>Aviso</DialogTitle>
        <DialogContent>{modalMessage}</DialogContent>
        <DialogActions>
          <Button onClick={() => setShowModal(false)}>OK</Button>
        </DialogActions>
      </Dialog>

      {/* Modal de Loading */}
      <Dialog open={loading}>
        <DialogContent>
          <CircularProgress />
          <Typography>Salvando formulário...</Typography>
        </DialogContent>
      </Dialog>

      {/* Modal de Sucesso */}
      <Dialog open={successDialog} onClose={() => setSuccessDialog(false)}>
        <DialogTitle>Sucesso!</DialogTitle>
        <DialogContent>
          <Typography>O formulário foi salvo com sucesso!</Typography>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setSuccessDialog(false)}>Fechar</Button>
        </DialogActions>
      </Dialog>
    </Container>
  );
};

export default FormBuilder;
