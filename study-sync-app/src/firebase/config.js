// Firebase configuration for StudySync 
import { initializeApp } from "firebase/app";
import { getAnalytics } from "firebase/analytics";
import { getAuth } from 'firebase/auth';
import { getDatabase } from 'firebase/database';

// Your Firebase project configuration
const firebaseConfig = {
  apiKey: "AIzaSyCYK-sWZEfNDK473Ys7H1f8L5a5oWmRFLU",
  authDomain: "study-sync-app-bda78.firebasestorage.app",
  databaseURL: "https://study-sync-app-bda78-default-rtdb.europe-west1.firebasedatabase.app",
  projectId: "study-sync-app-bda78",
  storageBucket: "study-sync-app-bda78.firebasestorage.app",
  messagingSenderId: "827695283923",
  appId: "1:827695283923:web:fbbbe2b10f0b8a12001e26",
  measurementId: "G-DF6B6GJF84"
};

// Initialize Firebase services
const app = initializeApp(firebaseConfig);
const analytics = getAnalytics(app);

// Export auth and database 
export const auth = getAuth(app);
export const database = getDatabase(app);

export default app;