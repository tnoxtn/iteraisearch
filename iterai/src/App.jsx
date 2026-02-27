import { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { onAuthStateChanged } from 'firebase/auth';
import { auth } from './firebase';
import Auth from './screens/auth';
import HomeExtended from './screens/home_extended';
import './App.css';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setLoading(false);
    });
    return () => unsubscribe();
  }, []);

  if (loading) {
    return <div className="min-h-screen bg-[#1c1c1c] flex items-center justify-center text-white">Loading...</div>;
  }

  return (
    <Router>
      <Routes>
        <Route
          path="/"
          element={<HomeExtended />}
        />
        <Route
          path="/home"
          element={<Navigate to="/" />}
        />
        <Route
          path="/auth"
          element={user ? <Navigate to="/" /> : <Auth />}
        />
      </Routes>
    </Router>
  );
}

export default App;
