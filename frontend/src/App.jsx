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
import { LoginPage } from './pages/LoginPage';
import { apiClient } from './services/apiClient';

<<<<<<< HEAD
function AppShell() {
  const { loadError, reloadData } = useBibliotecaController();
=======
function AppShell({ operator, onLogout }) {
>>>>>>> origin/develop-usuarios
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
          operator={operator}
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
  const [checkingSession, setCheckingSession] = useState(true);
  const [sessionError, setSessionError] = useState('');
  const [setupRequired, setSetupRequired] = useState(false);

  useEffect(() => {
    let active = true;
    apiClient.setOnUnauthorized(() => {
      apiClient.setOperator(null);
      setOperator(null);
    });

    apiClient.get('/auth/me')
      .then((authenticatedOperator) => {
        if (!active) return;
        apiClient.setOperator(authenticatedOperator);
        setOperator(authenticatedOperator);
      })
      .catch(async (error) => {
        if (!active) return;
        apiClient.setOperator(null);
        setOperator(null);
        if (error.status === 401) {
          try {
            const setupStatus = await apiClient.get('/auth/setup-status');
            if (active) {
              setSetupRequired(setupStatus.configuracion_requerida);
            }
          } catch {
            if (active) setSessionError('No se pudo verificar la sesión.');
          }
        } else {
          setSessionError(
            'No se pudo verificar la sesión.',
          );
        }
      })
      .finally(() => {
        if (active) setCheckingSession(false);
      });

    return () => {
      active = false;
    };
  }, []);

  async function login(credentials) {
    const authenticatedOperator = await apiClient.post('/auth/login', credentials);
    apiClient.setOperator(authenticatedOperator);
    setSessionError('');
    setSetupRequired(false);
    setOperator(authenticatedOperator);
  }

  async function setupAdmin(credentials) {
    const authenticatedOperator = await apiClient.post('/auth/setup', credentials);
    apiClient.setOperator(authenticatedOperator);
    setSessionError('');
    setSetupRequired(false);
    setOperator(authenticatedOperator);
  }

  async function logout() {
    await apiClient.post('/auth/logout', {});
    apiClient.setOperator(null);
    setOperator(null);
  }

  if (checkingSession) {
    return <main className="auth-loading">Verificando sesión...</main>;
  }

  if (!operator) {
    return (
      <LoginPage
        onLogin={login}
        onSetup={setupAdmin}
        setupRequired={setupRequired}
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
