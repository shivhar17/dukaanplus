import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppProvider } from './context/AppContext';
import { LandingPage } from './pages/LandingPage';
import { AuthPage } from './pages/AuthPage';
import { BusinessSelectionPage } from './pages/BusinessSelectionPage';
import { DashboardPage } from './pages/DashboardPage';
import { PublicStorefrontPage } from './pages/PublicStorefrontPage';

export const App: React.FC = () => {
  return (
    <AppProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/select-business" element={<BusinessSelectionPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/store/:slug" element={<PublicStorefrontPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AppProvider>
  );
};

export default App;
