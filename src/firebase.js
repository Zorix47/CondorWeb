import { initializeApp } from "firebase/app";
import { getFirestore } from "firebase/firestore";

const firebaseConfig = {
  apiKey: "AIzaSyCqG266G3VWcE2xHUMqrPiBo3H05cvQV98",
  authDomain: "condor2025-e540a.firebaseapp.com",
  projectId: "condor2025-e540a",
  storageBucket: "condor2025-e540a.firebasestorage.app",
  messagingSenderId: "848825491684",
  appId: "1:848825491684:web:436d6f39c1e78fc0f68cf1"
};

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app);
