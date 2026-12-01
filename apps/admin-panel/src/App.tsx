import React, { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ThemeProvider } from './context/ThemeContext.js';
import { AuthProvider } from './context/AuthContext.js';
import { PrivateRoute } from './components/PrivateRoute.js';
import { Sidebar } from './components/Sidebar.js';
import { Navbar } from './components/Navbar.js';
import { Dashboard } from './pages/Dashboard.js';
import { Devices } from './pages/Devices.js';
import { MediaLibrary } from './pages/MediaLibrary.js';
import { Playlists } from './pages/Playlists.js';
import { Schedules } from './pages/Schedules.js';
import { Roles } from './pages/Roles.js';
import { Users } from './pages/Users.js';
import { Hierarchy } from './pages/Hierarchy.js';
import { Licenses } from './pages/Licenses.js';
import { StandeeSimulator } from './pages/StandeeSimulator.js';
import { Login } from './pages/Login.js';

const MainLayout: React.FC = () => {
  const [collapsed, setCollapsed] = useState<boolean>(() => {
    return localStorage.getItem('sidebar_collapsed') === 'true';
  });
  const [mobileOpen, setMobileOpen] = useState<boolean>(false);

  const toggleCollapse = () => {
    setCollapsed((prev) => {
      const next = !prev;
      localStorage.setItem('sidebar_collapsed', String(next));
      return next;
    });
  };

  return (
    <div className="flex h-screen w-screen overflow-hidden transition-colors">
      <Sidebar
        collapsed={collapsed}
        onToggleCollapse={toggleCollapse}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
      />
      <div className="flex-1 flex flex-col h-full min-w-0 overflow-hidden">
        <Navbar onToggleMobileSidebar={() => setMobileOpen((prev) => !prev)} />
        <main className="flex-1 overflow-y-auto min-h-0 relative">
          <Routes>
            <Route
              path="/"
              element={
                <PrivateRoute menuKey="dashboard">
                  <Dashboard />
                </PrivateRoute>
              }
            />
            <Route
              path="/devices"
              element={
                <PrivateRoute menuKey="devices">
                  <Devices />
                </PrivateRoute>
              }
            />
            <Route
              path="/media"
              element={
                <PrivateRoute menuKey="media">
                  <MediaLibrary />
                </PrivateRoute>
              }
            />
            <Route
              path="/playlists"
              element={
                <PrivateRoute menuKey="playlists">
                  <Playlists />
                </PrivateRoute>
              }
            />
            <Route
              path="/schedules"
              element={
                <PrivateRoute menuKey="schedules">
                  <Schedules />
                </PrivateRoute>
              }
            />
            <Route
              path="/roles"
              element={
                <PrivateRoute menuKey="roles">
                  <Roles />
                </PrivateRoute>
              }
            />
            <Route
              path="/users"
              element={
                <PrivateRoute menuKey="users">
                  <Users />
                </PrivateRoute>
              }
            />
            <Route
              path="/hierarchy"
              element={
                <PrivateRoute menuKey="users">
                  <Hierarchy />
                </PrivateRoute>
              }
            />
            <Route
              path="/licenses"
              element={
                <PrivateRoute menuKey="licenses">
                  <Licenses />
                </PrivateRoute>
              }
            />
            <Route
              path="/simulator"
              element={
                <PrivateRoute menuKey="simulator">
                  <StandeeSimulator />
                </PrivateRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
      </div>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <ThemeProvider>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/login" element={<Login />} />
            <Route
              path="/*"
              element={
                <PrivateRoute>
                  <MainLayout />
                </PrivateRoute>
              }
            />
          </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ThemeProvider>
  );
};
