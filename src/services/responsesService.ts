import { db } from "../firebaseConfig";
import {
  collection, getDocs, query, where, orderBy, startAt, endAt,
} from "firebase/firestore";


type Params = {
  questionnaireBaseId?: string; 
  userId?: string;              
  startDate?: string;           // "YYYY-MM-DD"
  endDate?: string;             // "YYYY-MM-DD"
};

export type ResponseRow = {
  id: string;
  questionnaireId: string;      
  questionnaireBaseId?: string; 
  userId: string;
  createdAt?: any;
  responses: Record<string, any>;
};

export async function fetchResponsesOnly(params: Params) {
  const col = collection(db, "responses");

  let rows: any[] = [];
  if (params.questionnaireBaseId) {
    const prefix = `${params.questionnaireBaseId}_`;
    const qByPrefix = query(
      col,
      orderBy("questionnaireId"),
      startAt(prefix),
      endAt(prefix + "\uf8ff")
    );
    const snap = await getDocs(qByPrefix);
    rows = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
  } else {
    const snap = await getDocs(col);
    rows = snap.docs.map(d => ({ id: d.id, ...(d.data() as any) }));
  }

  if (params.userId && params.userId !== "all") {
    rows = rows.filter(r => r.userId === params.userId);
  }
  if (params.startDate || params.endDate) {
    const min = params.startDate ? new Date(params.startDate).getTime() : -Infinity;
    const max = params.endDate ? new Date(params.endDate + "T23:59:59").getTime() : Infinity;
    rows = rows.filter(r => {
      const t = r.createdAt?.toDate ? r.createdAt.toDate().getTime() : new Date(r.createdAt ?? 0).getTime();
      return t >= min && t <= max;
    });
  }

  rows.sort((a, b) => {
    const ta = a.createdAt?.toDate ? a.createdAt.toDate().getTime() : new Date(a.createdAt ?? 0).getTime();
    const tb = b.createdAt?.toDate ? b.createdAt.toDate().getTime() : new Date(b.createdAt ?? 0).getTime();
    return ta - tb;
  });
  

  return rows.map(r => ({
    id: r.id,
    questionnaireId: r.questionnaireId,
    userId: r.userId,
    createdAt: r.createdAt?.toDate ? r.createdAt.toDate() : r.createdAt,
    responses: r.responses || {},
  }));
}