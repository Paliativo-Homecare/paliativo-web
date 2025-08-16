import React, { useEffect, useState } from "react";
import { Container, Typography, Card, CardContent, List, ListItem, ListItemText, CircularProgress } from "@mui/material";
import { fetchUserDetails } from "../services/userService";
import { useParams } from "react-router-dom";

const UserDetail = () => {
  const { id } = useParams();
  const [user, setUser] = useState<any>(null);
  const [responses, setResponses] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    console.log('ok?');
    
    const loadUserDetails = async () => {
      const userDetails = await fetchUserDetails(id!);
      if (userDetails) {
        setUser(userDetails.user);
        setResponses(userDetails.responses);
      }
      setLoading(false);
    };
    loadUserDetails();
  }, [id]);

  if (loading) return <CircularProgress />;
  if (!user) return <Typography variant="h6">Usuário não encontrado</Typography>;

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        {user.name}
      </Typography>
      <Typography variant="body1">Email: {user.email}</Typography>

      <Typography variant="h5" style={{ marginTop: 20 }}>
        Histórico de Questionários
      </Typography>
      {responses.length === 0 ? (
        <Typography variant="body2">Nenhum questionário respondido.</Typography>
      ) : (
        responses.map((response) => (
          <Card key={response.id} style={{ marginBottom: 10 }}>
            <CardContent>
              <Typography variant="h6">{response.questionnaireName}</Typography>
              <Typography variant="body2">
                Data: {new Date(response.createdAt.seconds * 1000).toLocaleDateString()}
              </Typography>
              <List>
                {Object.entries(response.answers).map(([question, answer], index) => (
                  <ListItem key={index}>
                    <ListItemText primary={`${question}: ${answer}`} />
                  </ListItem>
                ))}
              </List>
            </CardContent>
          </Card>
        ))
      )}
    </Container>
  );
};

export default UserDetail;
