import React, { useEffect, useState } from "react";
import { db } from "../firebaseConfig";
import { collection, getDocs } from "firebase/firestore";
import {
  Accordion,
  AccordionSummary,
  AccordionDetails,
  Typography,
  Container,
  CircularProgress,
  Box,
} from "@mui/material";
import ExpandMoreIcon from "@mui/icons-material/ExpandMore";

const ViewForms = () => {
  const [forms, setForms] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchForms = async () => {
      try {
        const querySnapshot = await getDocs(collection(db, "forms"));
        const formList = querySnapshot.docs.map((doc) => ({ id: doc.id, ...doc.data() }));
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
              {form?.fields?.length > 0 ? (
                form.fields.map((field: any, index: number) => (
                  <Box key={index} sx={{ mt: 1, p: 1, border: "1px solid #ccc", borderRadius: 2 }}>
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
          </Accordion>
        ))
      )}
    </Container>
  );
};

export default ViewForms;
