import React, { useState } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Navbar } from './components/layout/Navbar';
import { Sidebar } from './components/layout/Sidebar';
import { MultiplayerArena } from './pages/MultiplayerArena';
import { AdminPortal } from './pages/AdminPortal';
import { PracticeArena } from './pages/PracticeArena';
import { TypingTest } from './pages/TypingTest';
import { Leaderboard } from './pages/Leaderboard';
import { Login } from './pages/Login';
import { Register } from './pages/Register';
import { Profile } from './pages/Profile';
import { AuthProvider } from './context/AuthContext';

import { ProtectedRoute } from './components/auth/ProtectedRoute';

export default function App() {
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);

  const toggleSidebar = () => {
    setIsSidebarOpen(!isSidebarOpen);
  };

  return (
    <AuthProvider>
      <Router>
        <div className="min-h-screen flex flex-col overflow-x-hidden">
          <Navbar toggleSidebar={toggleSidebar} />
          <div className="flex flex-1 pt-16">
            <Sidebar isOpen={isSidebarOpen} setIsOpen={setIsSidebarOpen} />
            <main 
              className={`flex-1 p-4 md:p-8 min-h-screen bg-ocean-bg transition-all duration-300 ease-in-out ${
                isSidebarOpen ? 'md:ml-64' : 'ml-0'
              }`}
            >
              <Routes>
                <Route path="/" element={<Navigate to="/typing-test" replace />} />
                <Route path="/typing-test" element={<TypingTest />} />
                <Route path="/multiplayer" element={<MultiplayerArena />} />
                <Route path="/practice" element={<PracticeArena />} />
                <Route path="/leaderboard" element={<Leaderboard />} />
                
                {/* Admin Routes - Protected via RBAC */}
                <Route path="/admin/*" element={
                  <ProtectedRoute requireAdmin={true}>
                    <AdminPortal />
                  </ProtectedRoute>
                } />
                
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />
                <Route path="/profile" element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                } />
                {/* Fallback for other routes */}
                <Route path="*" element={<div className="flex items-center justify-center h-full text-slate-400">Page under construction</div>} />
              </Routes>
            </main>
          </div>
        </div>
      </Router>
    </AuthProvider>
  );
}
