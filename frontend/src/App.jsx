import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Home from './pages/Home';
import Dashboard from './pages/Dashboard';
import HistoryPage from './pages/HistoryPage';
import AccountPage from './pages/AccountPage';
import Result from './pages/Result';
import AuthPage from './pages/AuthPage';
import Navbar from './components/Navbar';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  // Load real user and token from localStorage
  useEffect(() => {
    const savedUser = localStorage.getItem('timetable_user');
    const token = localStorage.getItem('timetable_token');
    if (savedUser && token) {
      setUser(JSON.parse(savedUser));
    }
    setLoading(false);
  }, []);

  const handleLogout = () => {
    setUser(null);
    localStorage.removeItem('timetable_user');
    localStorage.removeItem('timetable_token');
  };

  if (loading) return null;

  const ProtectedRoute = ({ children }) => {
    if (!user) return <Navigate to="/auth" />;
    return children;
  };

  return (
    <Router>
      <div className="min-h-screen bg-slate-50 font-sans flex flex-col">
        <Navbar user={user} onLogout={handleLogout} />

        <main className="flex-1">
          <Routes>
            <Route path="/" element={<Home user={user} />} />
            <Route path="/auth" element={<AuthPage onAuthSuccess={setUser} onLogout={handleLogout} />} />
            <Route path="/setup" element={<Dashboard />} />
            <Route path="/history" element={<ProtectedRoute><HistoryPage /></ProtectedRoute>} />
            <Route path="/account" element={<ProtectedRoute><AccountPage user={user} onLogout={handleLogout} onUpdateUser={setUser} /></ProtectedRoute>} />
            <Route path="/result" element={<Result />} />
            <Route path="/result/:id" element={<Result />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
