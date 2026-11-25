import React, { useState } from 'react';
import { Bell, Menu, RotateCcw, CheckCheck, Trash2, LogOut } from 'lucide-react';
import { useNotificationObserver } from '../../controllers/useObserverSubscriptions';
import { useBibliotecaController } from '../../controllers/BibliotecaContext';
import { NAV_ITEMS } from './Sidebar';

export function Topbar({ activeView, onOpenSidebar, operator, onLogout }) {
  const [openNotif, setOpenNotif] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const { notifications, unreadCount, markAllAsRead, clearHistory } =
    useNotificationObserver();
  const { resetDemoData } = useBibliotecaController();

  const currentItem = NAV_ITEMS.find((i) => i.id === activeView);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <button
          className="menu-toggle"
          onClick={onOpenSidebar}
          aria-label="Abrir menú"
        >
          <Menu size={20} />
        </button>
        <div>
          <h1 className="topbar-title">{currentItem?.label || 'RedBiblio'}</h1>
        </div>
      </div>

      <div className="topbar-right">
        <span className="topbar-operator">{operator?.nombre_usuario}</span>
        <button
          className="btn btn-outline btn-sm"
          onClick={async () => {
            setLogoutError('');
            try {
              await onLogout();
            } catch (error) {
              setLogoutError(error.message);
            }
          }}
          title="Cerrar sesión"
        >
          <LogOut size={14} />
          <span>Cerrar sesión</span>
        </button>
        {logoutError && <span className="login-error">{logoutError}</span>}
        <button
          className="btn btn-outline btn-sm"
          onClick={resetDemoData}
          title="Restaurar datos mock iniciales"
        >
          <RotateCcw size={14} />
          <span>Reiniciar Demo</span>
        </button>

        <button
          className="btn btn-outline btn-sm"
          style={{ position: 'relative' }}
          onClick={() => {
            setOpenNotif((prev) => !prev);
            if (!openNotif && unreadCount > 0) {
              markAllAsRead();
            }
          }}
          aria-label="Centro de notificaciones"
        >
          <Bell size={16} />
          {unreadCount > 0 && (
            <span
              style={{
                position: 'absolute',
                top: -6,
                right: -6,
                background: '#dc2626',
                color: '#fff',
                fontSize: '0.68rem',
                fontWeight: 700,
                borderRadius: '999px',
                minWidth: 18,
                height: 18,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                padding: '0 4px',
              }}
            >
              {unreadCount}
            </span>
          )}
        </button>

        {openNotif && (
          <div className="notif-dropdown">
            <div
              style={{
                padding: '12px 14px',
                borderBottom: '1px solid #e2e8f0',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
              }}
            >
              <strong style={{ fontSize: '0.88rem' }}>
                Centro de Notificaciones (Observer)
              </strong>
              <div className="actions-row">
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={markAllAsRead}
                  title="Marcar todo como leído"
                >
                  <CheckCheck size={14} />
                </button>
                <button
                  className="btn btn-ghost btn-sm"
                  onClick={clearHistory}
                  title="Limpiar historial"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            </div>

            <div className="notif-list">
              {notifications.length === 0 ? (
                <div className="empty-state">Sin notificaciones recientes.</div>
              ) : (
                notifications.map((n) => (
                  <div
                    key={n.id}
                    className={`notif-item ${!n.read ? 'unread' : ''}`}
                  >
                    <div style={{ fontWeight: 600 }}>{n.title}</div>
                    <div className="muted" style={{ marginTop: 2 }}>
                      {n.message}
                    </div>
                    <div
                      style={{
                        fontSize: '0.7rem',
                        color: '#94a3b8',
                        marginTop: 4,
                      }}
                    >
                      {new Date(n.timestamp).toLocaleString('es-AR')}
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </div>
    </header>
  );
}
