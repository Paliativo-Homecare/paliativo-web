import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { db } from "../firebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  AccordionActions,
  Typography,
  Container,
  CircularProgress,
  Box,
  Button,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

type Field = {
  variableName: string;
  type: string;
  label: string;
  description: string;
  sensitive?: boolean;
};

type FormDoc = {
  id: string;
  formType: 'register' | 'questionnaire' | string;
  quizName?: string;
  isPaginated?: boolean;
  separatedByQuestion?: boolean;
  questionsPerPage?: number | null;
  fields: Field[]; // <- sempre presente após normalizar
};

const ViewForms = () => {
  const [forms, setForms] = useState<FormDoc[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const fetchForms = async () => {
      try {
        const qs = await getDocs(collection(db, "forms"));
        const formList: FormDoc[] = qs.docs.map((doc) => {
          const data: any = doc.data();
          const fields: Field[] =
            Array.isArray(data.fields) && data.fields.length
              ? data.fields
              : Array.isArray(data.formattedFields)
              ? data.formattedFields
              : [];
          return { id: doc.id, ...data, fields };
        });
        setForms(formList);
      } catch (error) {
        console.error("Erro ao buscar formulários:", error);
      } finally {
        setLoading(false);
      }
    };
    fetchForms();
  }, []);

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Formulários Cadastrados
      </Typography>

      {loading ? (
        <Box sx={{ display: "flex", justifyContent: "center", mt: 4 }}>
          <CircularProgress />
        </Box>
      ) : (
        forms.map((form) => (
          <Accordion key={form.id} sx={{ mb: 2 }}>
            <AccordionSummary expandIcon={<ExpandMoreIcon />}>
              <Typography variant="h6">{form.formType === "register" ? "Registro de Usuário" : form.quizName || "Registro de Questionário"}</Typography>
            </AccordionSummary>

            <AccordionDetails>
              <Typography variant="subtitle1" sx={{ fontWeight: "bold", mb: 1 }}>
                Tipo: {form.formType === "register" ? "Registro de Usuário" : "Registro de Questionário"}
              </Typography>

              {form.formType === "questionnaire" && (
                <>
                  <Typography><strong>Nome do Questionário:</strong> {form.quizName}</Typography>
                  <Typography><strong>Questionário Paginado:</strong> {form.isPaginated ? "Sim" : "Não"}</Typography>
                  {form.isPaginated && (
                    <>
                      <Typography><strong>Separado por Questão:</strong> {form.separatedByQuestion ? "Sim" : "Não"}</Typography>
                      {!form.separatedByQuestion && (
                        <Typography><strong>Quantidade de Questões por Página:</strong> {form.questionsPerPage}</Typography>
                      )}
                    </>
                  )}
                </>
              )}

              <Typography variant="subtitle1" sx={{ fontWeight: "bold", mt: 2 }}>
                Campos do Formulário: 
              </Typography>
              {form.fields.length ? (
                form.fields.map((field, index) => (
                  <Box key={field.variableName ?? index} sx={{ mt: 1, p: 1, border: "1px solid #ccc", borderRadius: 2 }}>
                    <Typography><strong>Nome da Variável:</strong> {field.variableName}</Typography>
                    <Typography><strong>Tipo:</strong> {field.type}</Typography>
                    <Typography><strong>Texto do Campo:</strong> {field.label}</Typography>
                    <Typography><strong>Explicação:</strong> {field.description}</Typography>
                    <Typography><strong>Variável Sensível:</strong> {field.sensitive ? "Sim" : "Não"}</Typography>
                  </Box>
                ))
              ) : (
                <Typography>Nenhum campo cadastrado.</Typography>
              )}
            </AccordionDetails>

            <AccordionActions>
              <Button size="small" variant="contained" onClick={() => navigate(`/form-builder/${form.id}`)}>
                Editar
              </Button>
            </AccordionActions>
          </Accordion>
        ))
      )}
    </Container>
  );
};

export default ViewForms;
