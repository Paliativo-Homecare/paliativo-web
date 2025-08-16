import React, { useEffect, useState } from "react";
import { Container, Typography, List, ListItem, ListItemText, CircularProgress } from "@mui/material";
import { fetchUsers } from "../services/userService";
import { useNavigate } from "react-router-dom";

const UserList = () => {
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const loadUsers = async () => {
      const fetchedUsers = await fetchUsers();
      setUsers(fetchedUsers);
      setLoading(false);
    };
    loadUsers();
  }, []);

  if (loading) return <CircularProgress />;

  return (
    <Container>
      <Typography variant="h4" gutterBottom>
        Lista de Usuários
      </Typography>
      <List>
        {users.map((user) => (
          <ListItem 
            key={user.id} 
            component="button"  // ✅ Adicionamos explicitamente o botão
            onClick={() => navigate(`/user/${user.id}`)}
            sx={{ cursor: "pointer" }}  // ✅ Adicionamos um cursor de ponteiro para indicar clique
          >
            <ListItemText primary={user.name} secondary={user.email} />
          </ListItem>
        ))}
      </List>
    </Container>
  );
};

export default UserList;
