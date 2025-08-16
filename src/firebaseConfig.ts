import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import { getFirestore } from 'firebase/firestore';
import { getStorage } from "firebase/storage";

const firebaseConfig = {
  apiKey: "AIzaSyDHJfkeuxLstlNOz9nG4jpzH4DqNCCW08o",
  authDomain: "controlepaliativotest.firebaseapp.com",
  databaseURL: "https://controlepaliativotest.firebaseio.com",
  projectId: "controlepaliativotest",
  storageBucket: "controlepaliativotest.firebasestorage.app",
  messagingSenderId: "96389126058",
  appId: "1:96389126058:web:8b220c2ccb795a50637dd3",
  measurementId: "G-MC2Z3PYDS5"
};

const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);
export const storage = getStorage(app);
