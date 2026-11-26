import React, { useEffect, useState } from 'react';
import { BibliotecaProvider } from './controllers/BibliotecaContext';
import { Sidebar } from './components/Layout/Sidebar';
import { Topbar } from './components/Layout/Topbar';
import { ToastContainer } from './components/Feedback/ToastContainer';
import { useBibliotecaController } from './controllers/BibliotecaContext';

import { DashboardPage } from './pages/DashboardPage';
import { SedesPage } from './pages/SedesPage';
import { SociosPage } from './pages/SociosPage';
import { CatalogoPage } from './pages/CatalogoPage';
import { PrestamosPage } from './pages/PrestamosPage';
import { RemitosPage } from './pages/RemitosPage';
import { DisponibilidadPage } from './pages/DisponibilidadPage';
import { ReservasPage } from './pages/ReservasPage';
import { DevolucionesPage } from './pages/DevolucionesPage';
import { ReportesPage } from './pages/ReportesPage';
import { UsuariosPage } from './pages/UsuariosPage';
import { LoginPage } from './pages/LoginPage';
import { apiClient } from './services/apiClient';

function AppShell({ operator, onLogout }) {
  const { loadError, reloadData } = useBibliotecaController();
  const [activeView, setActiveView] = useState('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [prefillEjemplarId, setPrefillEjemplarId] = useState(null);
  const [prefillLibroId, setPrefillLibroId] = useState(null);

  const handleQuickLoan = (ejemplarId) => {
    setPrefillEjemplarId(ejemplarId);
    setActiveView('prestamos');
  };

  const handleQuickReserve = (libroId) => {
    setPrefillLibroId(libroId);
    setActiveView('reservas');
  };

  const renderPage = () => {
    switch (activeView) {
      case 'dashboard':
        return <DashboardPage onNavigate={setActiveView} />;
      case 'sedes':
        return <SedesPage />;
      case 'socios':
        return <SociosPage />;
      case 'usuarios':
        return <UsuariosPage />;
      case 'catalogo':
        return <CatalogoPage />;
      case 'prestamos':
        return <PrestamosPage prefillEjemplarId={prefillEjemplarId} />;
      case 'remitos':
        return <RemitosPage />;
      case 'disponibilidad':
        return (
          <DisponibilidadPage
            onQuickLoan={handleQuickLoan}
            onQuickReserve={handleQuickReserve}
          />
        );
      case 'reservas':
        return <ReservasPage prefillLibroId={prefillLibroId} />;
      case 'devoluciones':
        return <DevolucionesPage />;
      case 'reportes':
        return <ReportesPage />;
      default:
        return <DashboardPage onNavigate={setActiveView} />;
    }
  };

  return (
    <div className="app-shell">
      <Sidebar
        operator={operator}
        activeView={activeView}
        onSelectView={(view) => {
          setPrefillEjemplarId(null);
          setPrefillLibroId(null);
          setActiveView(view);
        }}
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
      />

      <div className="main-area">
        <Topbar
          activeView={activeView}
          onOpenSidebar={() => setSidebarOpen(true)}
          onLogout={onLogout}
        />
        <main className="page-content">
          {loadError && (
            <div className="alert-box error" role="alert">
              <span>No se pudieron cargar los datos: {loadError}</span>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => reloadData().catch(() => {})}
              >
                Reintentar
              </button>
            </div>
          )}
          {renderPage()}
        </main>
      </div>

      <ToastContainer />
    </div>
  );
}

export default function App() {
  const [operator, setOperator] = useState(null);
  const [checkingToken, setCheckingToken] = useState(true);
  const [sessionError, setSessionError] = useState('');

  useEffect(() => {
    let active = true;
    apiClient.setOnUnauthorized((error) => {
      if (!active) return;
      setOperator(null);
      setSessionError(error.message);
    });

    if (!apiClient.getAccessToken()) {
      setCheckingToken(false);
      return () => {
        active = false;
        apiClient.setOnUnauthorized(() => {});
      };
    }

    apiClient
      .get('/auth/me')
      .then((authenticatedOperator) => {
        if (active) setOperator(authenticatedOperator);
      })
      .catch((error) => {
        if (!active || error.status === 401) return;
        setSessionError('No se pudo verificar la autenticación.');
      })
      .finally(() => {
        if (active) setCheckingToken(false);
      });

    return () => {
      active = false;
      apiClient.setOnUnauthorized(() => {});
    };
  }, []);

  async function login(credentials) {
    apiClient.clearAccessToken();
    const result = await apiClient.post('/auth/login', credentials);
    apiClient.setAccessToken(result.access_token);
    setSessionError('');
    setOperator(result.operador);
  }

  function logout() {
    apiClient.clearAccessToken();
    setOperator(null);
  }

  if (checkingToken) {
    return <main className="auth-loading">Verificando sesión...</main>;
  }

  if (!operator) {
    return (
      <LoginPage
        onLogin={login}
        initialError={sessionError}
      />
    );
  }

  return (
    <BibliotecaProvider>
      <AppShell operator={operator} onLogout={logout} />
    </BibliotecaProvider>
  );
}
