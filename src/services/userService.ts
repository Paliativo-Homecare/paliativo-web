import { db } from "../firebaseConfig";
import { collection, getDocs, doc, getDoc, query, orderBy } from "firebase/firestore";

// Buscar todos os usuários
export const fetchUsers = async () => {
  try {
    const usersCollection = collection(db, "users");
    const querySnapshot = await getDocs(usersCollection);
    return querySnapshot.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));
  } catch (error) {
    console.error("Erro ao buscar usuários:", error);
    return [];
  }
};

// Buscar detalhes do usuário e seu histórico de questionários
export const fetchUserDetails = async (userId: string) => {
  try {
    const userRef = doc(db, "users", userId);
    const userSnap = await getDoc(userRef);
    if (!userSnap.exists()) return null;

    const responsesQuery = query(
      collection(db, `users/${userId}/responses`),
      orderBy("createdAt", "desc")
    );
    const responsesSnap = await getDocs(responsesQuery);
    const responses = responsesSnap.docs.map((doc) => ({
      id: doc.id,
      ...doc.data(),
    }));

    return { user: userSnap.data(), responses };
  } catch (error) {
    console.error("Erro ao buscar detalhes do usuário:", error);
    return null;
  }
};
