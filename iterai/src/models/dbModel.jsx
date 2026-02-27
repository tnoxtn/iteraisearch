import { db } from '../firebase';
import { doc, setDoc, getDoc } from 'firebase/firestore';

// Save user data to Firestore
export const saveUserToDB = async (uid, email) => {
    try {
        const userRef = doc(db, 'users', uid);
        await setDoc(userRef, {
            uid,
            email,
            createdAt: new Date().toISOString()
        });
        return true; 
    } catch (error) {
        console.error("Error saving user data:", error);
        throw error;
    }
};

// Get user data from Firestore
export const getUserFromDB = async (uid) => {
    try {
        const userRef = doc(db, 'users', uid);
        const docSnap = await getDoc(userRef);
        if (docSnap.exists()) {
            return docSnap.data();
        } else {
            return null;
        }
    } catch (error) {
        console.error("Error getting user data:", error);
        throw error;
    }
};

// Save a recent search query (FIFO max 3)
export const saveRecentSearch = async (uid, query) => {
    if (!uid) return;
    try {
        const docRef = doc(db, 'searches', uid);
        const docSnap = await getDoc(docRef);

        let history = [];
        if (docSnap.exists() && docSnap.data().history) {
            history = docSnap.data().history;
        }

        // Remove the query if it already exists to move it to the front
        history = history.filter(item => item !== query);

        // Add to the front
        history.unshift(query);

        // Keep only top 3
        if (history.length > 3) {
            history = history.slice(0, 3);
        }

        await setDoc(docRef, { history }, { merge: true });
    } catch (error) {
        console.error("Error saving recent search:", error);
    }
};

// Get recent searches
export const getRecentSearches = async (uid) => {
    if (!uid) return [];
    try {
        const docRef = doc(db, 'searches', uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists() && docSnap.data().history) {
            return docSnap.data().history;
        }
        return [];
    } catch (error) {
        console.error("Error getting recent searches:", error);
        return [];
    }
};
