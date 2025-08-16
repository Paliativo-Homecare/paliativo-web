import { useState } from "react";
import { db } from "../firebaseConfig";
import { collection, addDoc } from "firebase/firestore";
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
} from "@mui/material";
import DeleteIcon from "@mui/icons-material/Delete";
import AddIcon from "@mui/icons-material/Add";

const FormBuilder = () => {
  const [formType, setFormType] = useState("");
  const [fields, setFields] = useState([
    { variableName: "", displayText: "", sensitive: false, type: "", label: "", description: "", options: [""], min: null, max: null  },
  ]);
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

  const handleFieldChange = (index: number, key: string, value: any) => {
    const updatedFields = [...fields];
    updatedFields[index][key] = value;
    setFields(updatedFields);

    // Remover erro ao preencher
    setErrors((prevErrors) => ({ ...prevErrors, [index]: { ...prevErrors[index], [key]: false } }));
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
    setFields([...fields, { variableName: "", displayText: "", sensitive: false, type: "", label: "", description: "", options: [""], min: null, max: null  }]);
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
    const updatedFields = fields.filter((_, i) => i !== index);
    setFields(updatedFields);
  };

  const handleOptionChange = (fieldIndex: number, optionIndex: number, value: string) => {
    const updatedFields = [...fields];
    updatedFields[fieldIndex].options[optionIndex] = value;
    setFields(updatedFields);
  };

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
      if (field.type === "select") {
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
      const formattedFields = fields.map((field) => {
        const formattedField = { ...field };
        
        // Remover "options" se não for do tipo "select"
        if (field.type !== "select") {
          delete formattedField.options;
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
      setFields([{ variableName: "", displayText: "",sensitive: false, type: "", label: "", description: "", options: [""], min: "", max: "" }]);
    } catch (error) {
      console.error("Erro ao salvar o formulário:", error);
    }
  };

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Criador de Formulários
      </Typography>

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
          <TextField
            fullWidth
            label="Nome do Questionário"
            value={quizName}
            onChange={(e) => setQuizName(e.target.value)}
            sx={{ mb: 2 }}
          />

          <Box sx={{ display: "flex", alignItems: "center", gap: 2 }}>
            <FormControlLabel
              control={<Switch checked={isPaginated} onChange={(e) => setIsPaginated(e.target.checked)} />}
              label="Questionário Paginado?"
            />

            {isPaginated && (
              <>
                <FormControlLabel
                  control={<Checkbox checked={separatedByQuestion} onChange={(e) => setSeparatedByQuestion(e.target.checked)} />}
                  label="Separado por questão"
                />

                {!separatedByQuestion && (
                  <TextField
                    type="number"
                    label="Separado por Quantidade de Questões"
                    value={questionsPerPage}
                    size="small"
                    onChange={(e) => setQuestionsPerPage(Number(e.target.value))}
                    sx={{ width: 250, mb: 2 }}
                  />
                )}
              </>
            )}
          </Box>
        </>
      )}

      {/* Lista de Campos */}
      {fields.map((field, index) => (
        <Box key={index} sx={{ border: "1px solid #ccc", borderRadius: 2, p: 2, mb: 2 }}>
          <Box sx={{ display: "flex", gap: 2, mb: 2 }}>
            <TextField
              fullWidth
              label="Nome da Variável"
              value={field.variableName}
              onChange={(e) => handleFieldChange(index, "variableName", e.target.value)}
              error={!!errors[index]?.variableName}
              helperText={errors[index]?.variableName ? "Campo obrigatório" : ""}
            />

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
              <MenuItem value="checkbox">Checkbox</MenuItem>
            </Select>
            {errors[index]?.type && <Typography color="error">Campo obrigatório</Typography>}
          </FormControl>
            {/* Campos Dinâmicos para "Selecionável" */}
          {field.type === "select" && (
            <>
              <Typography variant="subtitle1" sx={{mb: 1}}>Opções:</Typography>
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
              <TextField fullWidth 
                type="number" 
                label="Valor Mínimo" 
                value={field.min} 
                onChange={(e) => handleFieldChange(index, "min", e.target.value)}  
                error={!!errors[index]?.min}
                helperText={errors[index]?.min}/>
              <TextField fullWidth 
                type="number" 
                label="Valor Máximo" 
                value={field.max} 
                onChange={(e) => 
                handleFieldChange(index, "max", e.target.value)} 
                error={!!errors[index]?.max}
                helperText={errors[index]?.max}/>
            </Box>
          )}
          <TextField
            fullWidth
            label="Texto do Campo"
            value={field.label}
            onChange={(e) => handleFieldChange(index, "label", e.target.value)}
            error={errors[index]?.label}
            helperText={errors[index]?.label ? "Campo obrigatório" : ""}
            sx={{ mb: 2 }}
          />

          <TextField
            fullWidth
            label="Explicação do Campo"
            value={field.description}
            onChange={(e) => handleFieldChange(index, "description", e.target.value)}
            error={errors[index]?.description}
            helperText={errors[index]?.description ? "Campo obrigatório" : ""}
            sx={{ mb: 2 }}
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
