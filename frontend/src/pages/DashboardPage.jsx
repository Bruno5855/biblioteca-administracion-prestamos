import React from 'react';
import {
  Building2,
  BookOpen,
  ArrowLeftRight,
  Truck,
  AlertTriangle,
  Activity,
  Radio,
} from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { useTraceabilityMonitorObserver } from '../controllers/useObserverSubscriptions';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { ESTADOS_REMITO } from '../domain/RemitoExpert';
import { KpiCard } from '../components/Common/KpiCard';
import { StatusBadge } from '../components/Common/StatusBadge';

export function DashboardPage({ onNavigate }) {
  const { data, maps } = useBibliotecaController();
  const monitor = useTraceabilityMonitorObserver();

  const sedesActivas = data.sedes.filter((s) => s.activa).length;
  const ejemplaresDisponibles = data.ejemplares.filter(
    (e) => e.activo && e.disponible
  ).length;
  const prestamosActivos = data.prestamos.filter((p) => !p.fecha_devolucion);
  const prestamosVencidos = prestamosActivos.filter((p) =>
    PrestamoExpert.estaVencido(p)
  );
  const remitosEnTransito = data.remitos.filter(
    (r) => r.estado_actual === ESTADOS_REMITO.EN_TRANSITO
  );

  return (
    <>
      <div className="kpi-grid">
        <KpiCard
          label="Sedes Operativas"
          value={`${sedesActivas} / ${data.sedes.length}`}
          hint="Red pública interconectada"
          icon={Building2}
          tone="primary"
        />
        <KpiCard
          label="Ejemplares Disponibles"
          value={`${ejemplaresDisponibles} / ${data.ejemplares.length}`}
          hint={`${data.libros.length} títulos en catálogo`}
          icon={BookOpen}
          tone="success"
        />
        <KpiCard
          label="Préstamos Activos"
          value={prestamosActivos.length}
          hint={`${prestamosVencidos.length} vencido(s) con multa`}
          icon={ArrowLeftRight}
          tone={prestamosVencidos.length > 0 ? 'danger' : 'info'}
        />
        <KpiCard
          label="Remitos en Tránsito"
          value={remitosEnTransito.length}
          hint={`${data.remitos.length} remitos registrados`}
          icon={Truck}
          tone="warning"
        />
      </div>

      {prestamosVencidos.length > 0 && (
        <div className="alert-box warning">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 10 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <AlertTriangle size={18} />
              <strong>
                Atención: Hay {prestamosVencidos.length} préstamo(s) vencido(s) pendientes de devolución.
              </strong>
            </div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('devoluciones')}
            >
              Ir a Devoluciones
            </button>
          </div>
        </div>
      )}

      <div className="grid-2">
        {/* Observador Concreto 2: Monitor de Trazabilidad en Tiempo Real */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <Radio size={18} color="#2563eb" />
                Monitor de Trazabilidad (Patrón Observer)
              </h2>
              <p className="card-subtitle">
                Observador concreto suscripto a <code>bibliotecaEventBus</code> en tiempo real.
              </p>
            </div>
            <span className="badge badge-primary">
              <Activity size={12} /> En vivo
            </span>
          </div>

          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(3, 1fr)',
              gap: 10,
              marginBottom: 14,
            }}
          >
            <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <div className="muted">Eventos Remitos</div>
              <strong style={{ fontSize: '1.2rem' }}>{monitor.metrics.remitosTransicionados}</strong>
            </div>
            <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <div className="muted">Cambios Stock</div>
              <strong style={{ fontSize: '1.2rem' }}>{monitor.metrics.cambiosDisponibilidad}</strong>
            </div>
            <div style={{ background: '#f8fafc', padding: 10, borderRadius: 8, border: '1px solid #e2e8f0' }}>
              <div className="muted">Alertas Venc.</div>
              <strong style={{ fontSize: '1.2rem', color: '#dc2626' }}>
                {monitor.metrics.alertasVencimiento}
              </strong>
            </div>
          </div>

          {monitor.eventsLog.length === 0 ? (
            <div className="empty-state">
              Realice una acción (transicionar un remito, registrar un préstamo o devolución) para ver los eventos capturados por el Observer.
            </div>
          ) : (
            <div className="timeline" style={{ maxHeight: 310, overflowY: 'auto' }}>
              {monitor.eventsLog.slice(0, 12).map((evt) => (
                <div key={evt.id} className="timeline-item">
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                    <strong>{evt.title}</strong>
                    {evt.entityRef && (
                      <span className="badge badge-neutral">{evt.entityRef}</span>
                    )}
                  </div>
                  <div className="muted">{evt.message}</div>
                  <div style={{ fontSize: '0.7rem', color: '#94a3b8' }}>
                    {new Date(evt.timestamp).toLocaleTimeString('es-AR')} • {evt.type}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Resumen rápido de vencimientos y envíos */}
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">Préstamos Activos y Alertas de Vencimiento</h2>
              <p className="card-subtitle">
                Evaluado por <code>PrestamoExpert</code> (Information Expert)
              </p>
            </div>
            <button
              className="btn btn-outline btn-sm"
              onClick={() => onNavigate('prestamos')}
            >
              Ver todos
            </button>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Material</th>
                  <th>Socio</th>
                  <th>Vencimiento</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {prestamosActivos.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="empty-state">
                      No hay préstamos activos.
                    </td>
                  </tr>
                ) : (
                  prestamosActivos.slice(0, 6).map((p) => {
                    const sol = maps.solicitudById.get(p.solicitud_id);
                    const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                    const socio = sol ? maps.socioById.get(sol.socio_id) : null;
                    const estado = PrestamoExpert.obtenerEstadoPrestamo(p);
                    const dias = PrestamoExpert.diasAtraso(p);

                    return (
                      <tr
                        key={p.id}
                        className={
                          estado === 'VENCIDO'
                            ? 'row-danger'
                            : estado === 'POR_VENCER'
                            ? 'row-warning'
                            : ''
                        }
                      >
                        <td>
                          <strong>{libro?.titulo || `Solicitud #${p.solicitud_id}`}</strong>
                        </td>
                        <td>
                          {socio ? `${socio.nombre} ${socio.apellido}` : '—'}
                        </td>
                        <td>
                          {p.vence_fecha}
                          {dias > 0 && (
                            <div style={{ fontSize: '0.73rem', color: '#dc2626', fontWeight: 600 }}>
                              +{dias} día(s) atraso (${PrestamoExpert.calcularMulta(p)})
                            </div>
                          )}
                        </td>
                        <td>
                          <StatusBadge status={estado} />
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </>
  );
}
