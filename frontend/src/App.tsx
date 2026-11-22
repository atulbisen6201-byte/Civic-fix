import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { AppRoutes } from './routes/AppRoutes';
import { ScrollManager } from './components/common/ScrollManager';
import { ErrorBoundary } from './components/feedback/ErrorBoundary';

export function App() {
  return (
    <BrowserRouter>
      <ScrollManager />
      <AuthProvider>
        <ErrorBoundary>
          <AppRoutes />
        </ErrorBoundary>
      </AuthProvider>
    </BrowserRouter>
  );
}

export default App;
