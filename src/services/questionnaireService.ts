import { db } from "../firebaseConfig";
import { collection, getDocs, query, where } from "firebase/firestore";

// Buscar todos os questionários cadastrados na plataforma
export const fetchQuestionnaireList = async () => {
    try {
      const questionnairesQuery = query(
        collection(db, "forms"),
        where("formType", "==", "questionnaire") // ✅ Filtra apenas os questionários
      );
      const querySnapshot = await getDocs(questionnairesQuery);
      
      console.log('--->', querySnapshot);
      

      return querySnapshot.docs.map((doc) => (
        {
        id: doc.id,
        name: doc.data().quizName, // ✅ Agora pegamos "quizName" corretamente
      }));
    } catch (error) {
      console.error("Erro ao buscar questionários:", error);
      return [];
    }
  };
// Buscar respostas de todos os usuários para um questionário específico
export const fetchGeneralQuestionnaireData = async (questionnaireName: string) => {
  try {
    const responsesQuery = query(
      collection(db, "responses"),
      where("questionnaireName", "==", questionnaireName)
    );
    const querySnapshot = await getDocs(responsesQuery);
    
    return querySnapshot.docs.map((doc) => doc.data());
  } catch (error) {
    console.error("Erro ao buscar dados gerais:", error);
    return [];
  }
};

// Buscar respostas de um usuário específico para um questionário
export const fetchUserQuestionnaireData = async (userId: string, questionnaireName: string) => {
    try {
      console.log(`Buscando respostas para usuário ${userId} e questionário ${questionnaireName}`);
  
      // ✅ Agora buscamos na coleção "responses" principal
      const responsesQuery = query(
        collection(db, "responses"), // 🔹 Coletando direto de "responses"
        where("userId", "==", userId), // 🔹 Filtramos pelo ID do usuário
        where("questionnaireName", "==", questionnaireName) // 🔹 Filtramos pelo nome do questionário
      );
  
      const querySnapshot = await getDocs(responsesQuery);
  
      console.log(`Respostas encontradas: ${querySnapshot.docs.length}`);
  
      return querySnapshot.docs.map((doc) => doc.data());
    } catch (error) {
      console.error("Erro ao buscar dados do usuário:", error);
      return [];
    }
  };