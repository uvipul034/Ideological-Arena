import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, RequireAuth } from 'miaoda-auth-react';
import { supabase } from '@/db/supabase';
import { Toaster } from '@/components/ui/toaster';
import { Toaster as SonnerToaster } from 'sonner';
import Header from '@/components/common/Header';
import { useOnlineStatus } from '@/hooks/use-online-status';
import { ThemeProvider } from '@/contexts/ThemeContext';
import routes from './routes';

function AppContent() {
  useOnlineStatus();

  return (
    <div className="flex flex-col min-h-screen">
      <Header />
      <main className="flex-grow">
        <Routes>
          {routes.map((route, index) => (
            <Route key={index} path={route.path} element={route.element} />
          ))}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
    </div>
  );
}

const App = () => {
  return (
    <Router>
      <ThemeProvider>
        <AuthProvider client={supabase}>
          <RequireAuth whiteList={['/login', '/register', '/']}>
            <AppContent />
            <Toaster />
            <SonnerToaster position="top-right" richColors closeButton />
          </RequireAuth>
        </AuthProvider>
      </ThemeProvider>
    </Router>
  );
};

export default App;
