import React from 'react';
import {
  LayoutDashboard,
  Building2,
  Users,
  BookOpen,
  ArrowLeftRight,
  Truck,
  Search,
  BookmarkCheck,
  RotateCcw,
  BarChart3,
  Library,
  Database,
  Globe,
} from 'lucide-react';
import { APP_CONFIG } from '../../config/appConfig';
import { useBibliotecaController } from '../../controllers/BibliotecaContext';
import { PrestamoExpert } from '../../domain/PrestamoExpert';
import { ESTADOS_REMITO } from '../../domain/RemitoExpert';

export const NAV_ITEMS = [
  { id: 'dashboard', label: 'Dashboard y Monitor', icon: LayoutDashboard, section: 'General' },
  { id: 'sedes', label: '1. Sedes de la Red', icon: Building2, section: 'Administración' },
  { id: 'socios', label: '2. Socios', icon: Users, section: 'Administración' },
  { id: 'catalogo', label: '3. Catálogo y Ejemplares', icon: BookOpen, section: 'Administración' },
  { id: 'prestamos', label: '4. Préstamos', icon: ArrowLeftRight, section: 'Operaciones' },
  { id: 'remitos', label: '5. Logística y Remitos', icon: Truck, section: 'Operaciones' },
  { id: 'disponibilidad', label: '6. Disponibilidad', icon: Search, section: 'Operaciones' },
  { id: 'reservas', label: '7. Reservas', icon: BookmarkCheck, section: 'Operaciones' },
  { id: 'devoluciones', label: '8. Devoluciones', icon: RotateCcw, section: 'Operaciones' },
  { id: 'reportes', label: '9. Reportes y Analítica', icon: BarChart3, section: 'Inteligencia' },
];

export function Sidebar({ activeView, onSelectView, isOpen, onClose }) {
  const { data } = useBibliotecaController();

  const vencidosCount = data.prestamos.filter((p) => PrestamoExpert.estaVencido(p)).length;
  const enTransitoCount = data.remitos.filter(
    (r) => r.estado_actual === ESTADOS_REMITO.EN_TRANSITO
  ).length;
  const reservasActivasCount = data.reservas.filter((r) => r.estado === 'ACTIVA').length;

  const sections = ['General', 'Administración', 'Operaciones', 'Inteligencia'];

  const getBadge = (id) => {
    if (id === 'devoluciones' && vencidosCount > 0) {
      return { value: vencidosCount, danger: true };
    }
    if (id === 'remitos' && enTransitoCount > 0) {
      return { value: enTransitoCount, danger: false };
    }
    if (id === 'reservas' && reservasActivasCount > 0) {
      return { value: reservasActivasCount, danger: false };
    }
    return null;
  };

  return (
    <>
      <div
        className={`sidebar-backdrop ${isOpen ? 'open' : ''}`}
        onClick={onClose}
      />
      <aside className={`sidebar ${isOpen ? 'open' : ''}`}>
        <div className="sidebar-header">
          <div className="brand-icon">
            <Library size={22} />
          </div>
          <div>
            <div className="brand-title">RedBiblio</div>
            <div className="brand-sub">Préstamos Interbibliotecarios</div>
          </div>
        </div>

        <nav className="sidebar-nav">
          {sections.map((section) => (
            <div key={section}>
              <div className="nav-section-label">{section}</div>
              {NAV_ITEMS.filter((item) => item.section === section).map((item) => {
                const Icon = item.icon;
                const badge = getBadge(item.id);
                return (
                  <button
                    key={item.id}
                    className={`nav-item ${activeView === item.id ? 'active' : ''}`}
                    onClick={() => {
                      onSelectView(item.id);
                      onClose();
                    }}
                  >
                    <Icon size={17} />
                    <span>{item.label}</span>
                    {badge && (
                      <span className={`nav-badge ${badge.danger ? 'danger' : ''}`}>
                        {badge.value}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className={`mode-pill ${APP_CONFIG.USE_MOCK_DATA ? 'mock' : 'api'}`}>
            {APP_CONFIG.USE_MOCK_DATA ? <Database size={13} /> : <Globe size={13} />}
            {APP_CONFIG.USE_MOCK_DATA ? 'Modo Mock / Fallback' : 'Modo API REST'}
          </div>
          <div>Operador: {APP_CONFIG.OPERADOR_ACTUAL.nombre_usuario}</div>
        </div>
      </aside>
    </>
  );
}
