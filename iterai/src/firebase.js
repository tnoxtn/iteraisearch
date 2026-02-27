// Import the functions you need from the SDKs you need
import { initializeApp } from "firebase/app";
import { getAuth } from "firebase/auth";
import { getFirestore } from "firebase/firestore";

// Your web app's Firebase configuration
const firebaseConfig = {
    apiKey: "AIzaSyB1ijBasoDIkqV6_FSRXR--GNF_io12rRM",
    authDomain: "iteraisearch.firebaseapp.com",
    projectId: "iteraisearch",
    storageBucket: "iteraisearch.firebasestorage.app",
    messagingSenderId: "333709986315",
    appId: "1:333709986315:web:4f91c023ee104faf5a550e"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
export const auth = getAuth(app);
export const db = getFirestore(app);

export default app;