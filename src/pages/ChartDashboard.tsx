import React, { useEffect, useState } from "react";
import { Container, Typography, Select, MenuItem, FormControl, InputLabel, Button, CircularProgress } from "@mui/material";
import Grid from '@mui/material/Grid2';
import { Bar, Line, Pie } from "react-chartjs-2";
import { fetchGeneralQuestionnaireData, fetchUserQuestionnaireData, fetchQuestionnaireList } from "../services/questionnaireService";
import { fetchUsers } from "../services/userService";
import { Chart, registerables } from "chart.js";

Chart.register(...registerables);

const ChartDashboard = () => {
  const [questionnaires, setQuestionnaires] = useState<{ id: string; name: string }[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [selectedQuestionnaire, setSelectedQuestionnaire] = useState<string>("");
  const [selectedUser, setSelectedUser] = useState<string>("all");
  const [chartType, setChartType] = useState<string>("bar");
  const [chartData, setChartData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [loadingData, setLoadingData] = useState(true); // ✅ Estado para controlar o loading dos selects
  const [loadingChart, setLoadingChart] = useState(false); // ✅ Estado para loading do gráfico
  
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoadingData(true);
        const fetchedQuestionnaires = await fetchQuestionnaireList();
        const fetchedUsers = await fetchUsers();
        setQuestionnaires(fetchedQuestionnaires);
        setUsers(fetchedUsers);
        if (fetchedUsers.length > 0) {
          setSelectedUser("all"); // 🔹 Mantém "Todos os Usuários" como padrão
        }
        if (fetchedQuestionnaires.length > 0) {
          console.log('fetchedQuestionnaires', fetchedQuestionnaires[0].id);
           
          setSelectedQuestionnaire(fetchedQuestionnaires[0].name);  // 🔹 Agora inicia com o primeiro questionário
        }
      } catch (error) {
        console.error("Erro ao carregar dados:", error);
      } finally {
        setLoadingData(false);
      }
    };
    loadData();
  },  []);

  useEffect(() => {
    if (questionnaires.length > 0 && !selectedQuestionnaire) {
      setSelectedQuestionnaire(questionnaires[0].name);
      handleGenerateChart()
    }
  }, [questionnaires]); 

  const handleGenerateChart = async () => {
    if (!selectedQuestionnaire) {
      alert("Selecione um questionário.");
      return;
    }
  
    setLoadingChart(true);
    let data;
    if (selectedUser === "all") {
      data = await fetchGeneralQuestionnaireData(selectedQuestionnaire);
    } else {
      data = await fetchUserQuestionnaireData(selectedUser, selectedQuestionnaire);
    }
  
    console.log("Dados recebidos:", data);
  
    if (data.length > 0) {
      const responsesArray = data.map(entry => entry.responses || {});
      const questionLabels = Object.keys(responsesArray[0] || {});
  
      const dataset = questionLabels.map((question) => ({
        label: question,
        data: responsesArray.map(response => response[question] ?? 0),
      }));
  
      let formattedChartData;
  
      if (chartType === "pie") {
        // ✅ Formato correto para gráfico de pizza (apenas um conjunto de dados)
        formattedChartData = {
          labels: questionLabels,
          datasets: [
            {
              label: "Distribuição de Respostas",
              data: dataset.map(ds => ds.data.reduce((acc, value) => acc + value, 0)), // Somamos os valores
              backgroundColor: [
                "rgba(255, 99, 132, 0.6)",
                "rgba(54, 162, 235, 0.6)",
                "rgba(255, 206, 86, 0.6)",
                "rgba(75, 192, 192, 0.6)",
                "rgba(153, 102, 255, 0.6)",
                "rgba(255, 159, 64, 0.6)",
              ],
              borderWidth: 1,
            },
          ],
        };
      } else if (chartType === "line") {
        // ✅ Formato correto para gráfico de linha
        formattedChartData = {
          labels: data.map((_, index) => `Resposta ${index + 1}`),
          datasets: dataset.map((ds, index) => ({
            label: ds.label,
            data: ds.data,
            fill: false,
            borderColor: `rgba(${index * 50}, 99, 132, 1)`,
            backgroundColor: `rgba(${index * 50}, 99, 132, 0.2)`,
            borderWidth: 2,
          })),
        };
      } else {
        // ✅ Formato correto para gráfico de barras (já estava correto)
        formattedChartData = {
          labels: data.map((_, index) => `Resposta ${index + 1}`),
          datasets: dataset.map((ds, index) => ({
            label: ds.label,
            data: ds.data,
            backgroundColor: `rgba(${index * 50}, 99, 132, 0.6)`,
            borderColor: `rgba(${index * 50}, 99, 132, 1)`,
            borderWidth: 1,
          })),
        };
      }
  
      setChartData(formattedChartData);
      console.log("chartData atualizado:", formattedChartData);
    } else {
      setChartData(null);
      console.warn("Nenhum dado encontrado para este questionário.");
    }
  
    setLoadingChart(false);
  };

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Painel de Análise de Questionários
      </Typography>
      {loadingData ? (
        <CircularProgress />
      ) : (
        <>
      <Grid container spacing={2} alignItems="center" sx={{ mb: 2 }}>
      <Grid size={{xs: 3 }}>
      {/* Seleção do Questionário */}
      <FormControl fullWidth sx={{ mb: 2 }} size="small">
        <InputLabel>Escolha um Questionário</InputLabel>
        <Select label="Escolha um Questionário" value={selectedQuestionnaire} onChange={(e) => setSelectedQuestionnaire(e.target.value)}>
          {questionnaires.map((questionnaire) => (
            <MenuItem key={questionnaire.id} value={questionnaire.name}>
              {questionnaire.name} {/* ✅ Mostra apenas os questionários cadastrados */}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      </Grid>
      <Grid size={{xs: 3 }}>

      {/* Escolha de Dados Gerais ou de um Usuário Específico */}
      <FormControl fullWidth sx={{ mb: 2 }} size="small">
        <InputLabel>Dados Gerais ou Por Usuário</InputLabel>
        <Select label="Dados Gerais ou Por Usuário" value={selectedUser} onChange={(e) => setSelectedUser(e.target.value)}>
          <MenuItem value="all">Todos os Usuários</MenuItem>
          {users.map((user) => (
            <MenuItem key={user.id} value={user.id}>
              {user.name}
            </MenuItem>
          ))}
        </Select>
      </FormControl>
      </Grid>
      <Grid size={{xs: 3 }}>
        {/* Seleção do Tipo de Gráfico */}
        <FormControl fullWidth sx={{ mb: 2 }} size="small">
          <InputLabel>Escolha o Tipo de Gráfico</InputLabel>
          <Select label="Escolha o Tipo de Gráfico" value={chartType} onChange={(e) => setChartType(e.target.value)}>
            <MenuItem value="bar">Gráfico de Barras</MenuItem>
            <MenuItem value="line">Gráfico de Linhas</MenuItem>
            <MenuItem value="pie">Gráfico de Pizza</MenuItem>
          </Select>
        </FormControl>
     </Grid>
     <Grid size={{xs: 3 }}>
      {/* Botão para Gerar o Gráfico */}
      <Button sx={{mb: 2}} variant="contained" color="primary" onClick={handleGenerateChart} disabled={loading}>
        {loading ? "Carregando..." : "Gerar Gráfico"}
      </Button>
      </Grid>
      </Grid>
     
     {/* Renderização dos Gráficos com Títulos */}
     {chartData && (
            <>
              <Typography variant="h6" gutterBottom>
                Gráfico de Barras
              </Typography>
              <Bar data={chartData} />

              <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                Gráfico de Linhas
              </Typography>
              <Line data={chartData} />

              <Typography variant="h6" gutterBottom sx={{ mt: 3 }}>
                Gráfico de Pizza
              </Typography>
              <Pie data={chartData} />
            </>
          )}
      </>)}
    </Container>
    
  );
};

export default ChartDashboard;
