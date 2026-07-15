import { useState, useEffect, useCallback } from 'react';
import { Routes, Route, Navigate, useNavigate } from 'react-router-dom';
import axios from 'axios';
import Sidebar from './components/Sidebar';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import InventoryPage from './pages/InventoryPage';
import SalesTracker from './pages/SalesTracker';
import DemandForecaster from './pages/DemandForecaster';
import ClearanceHub from './pages/ClearanceHub';
import CentralChatbot from './pages/CentralChatbot';
import UserManagement from './pages/UserManagement';

const api = axios.create({ baseURL: '/api' });

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('retailmart_token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('retailmart_token');
      localStorage.removeItem('retailmart_user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

export { api };

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  useEffect(() => {
    const token = localStorage.getItem('retailmart_token');
    const savedUser = localStorage.getItem('retailmart_user');
    if (token && savedUser) {
      try {
        setUser(JSON.parse(savedUser));
      } catch {
        localStorage.removeItem('retailmart_token');
        localStorage.removeItem('retailmart_user');
      }
    }
    setLoading(false);
  }, []);

  const handleLogin = useCallback((userData, token) => {
    localStorage.setItem('retailmart_token', token);
    localStorage.setItem('retailmart_user', JSON.stringify(userData));
    setUser(userData);
    navigate('/dashboard');
  }, [navigate]);

  const handleLogout = useCallback(() => {
    localStorage.removeItem('retailmart_token');
    localStorage.removeItem('retailmart_user');
    setUser(null);
    navigate('/login');
  }, [navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-warm-50 flex items-center justify-center">
        <div className="text-navy-400 animate-pulse-subtle font-medium">Loading...</div>
      </div>
    );
  }

  if (!user) {
    return (
      <Routes>
        <Route path="/login" element={<Login onLogin={handleLogin} />} />
        <Route path="*" element={<Navigate to="/login" replace />} />
      </Routes>
    );
  }

  return (
    <div className="min-h-screen bg-warm-50 flex">
      <Sidebar user={user} onLogout={handleLogout} />
      <main className="flex-1 ml-64 min-h-screen">
        <div className="p-8">
          <Routes>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/inventory" element={<InventoryPage />} />
            <Route path="/sales" element={<SalesTracker />} />
            <Route path="/forecaster" element={<DemandForecaster />} />
            <Route path="/clearance" element={<ClearanceHub />} />
            <Route path="/chatbot" element={<CentralChatbot />} />
            {user.role === 'Admin' && (
              <Route path="/users" element={<UserManagement />} />
            )}
            <Route path="*" element={<Navigate to="/dashboard" replace />} />
          </Routes>
        </div>
      </main>
    </div>
  );
}

export default App;
