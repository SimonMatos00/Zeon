import { StrictMode, Suspense, lazy } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { IntroProvider } from './hooks/useIntro.jsx';
import './index.css';

// Painel de ADM em /admin. Carregado só quando alguém abre esse endereço:
// quem visita o site não baixa nada do painel.
const AdminApp = lazy(() => import('./admin/AdminApp.jsx'));
const isAdmin = /^\/admin\/?$/.test(window.location.pathname);

createRoot(document.getElementById('root')).render(
  <StrictMode>
    {isAdmin ? (
      <Suspense fallback={null}>
        <AdminApp />
      </Suspense>
    ) : (
      <IntroProvider>
        <App />
      </IntroProvider>
    )}
  </StrictMode>,
);
