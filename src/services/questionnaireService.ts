import { db } from "../firebaseConfig";
import { collection, getDocs, query, where, doc, getDoc } from "firebase/firestore";

export const fetchQuestionnaireList = async () => {
    try {
      const questionnairesQuery = query(
        collection(db, "forms"),
        where("formType", "==", "questionnaire") 
      );
      const querySnapshot = await getDocs(questionnairesQuery);
      
      return querySnapshot.docs.map((doc) => (
        {
        id: doc.id,
        name: doc.data().quizName, 
      }));
    } catch (error) {
      console.error("Erro ao buscar questionários:", error);
      return [];
    }
  };

export const fetchFormById = async (formId: string): Promise<any | null> => {
  try {
    const snap = await getDoc(doc(db, "forms", formId));
    if (!snap.exists()) return null;
    return { id: snap.id, ...snap.data() };
  } catch (error) {
    console.error("Erro ao buscar formulário:", error);
    return null;
  }
};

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


export const fetchUserQuestionnaireData = async (userId: string, questionnaireName: string) => {
    try {

      const responsesQuery = query(
        collection(db, "responses"),
        where("userId", "==", userId),
        where("questionnaireName", "==", questionnaireName)
      );
  
      const querySnapshot = await getDocs(responsesQuery);
  
      return querySnapshot.docs.map((doc) => doc.data());
    } catch (error) {
      console.error("Erro ao buscar dados do usuário:", error);
      return [];
    }
  };