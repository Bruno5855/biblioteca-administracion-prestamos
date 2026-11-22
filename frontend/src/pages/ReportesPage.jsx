import React, { useMemo } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  PieChart,
  Pie,
  Cell,
} from 'recharts';
import { BarChart3, AlertTriangle, Truck, BookOpen, TrendingUp } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { ESTADOS_REMITO, RemitoExpert } from '../domain/RemitoExpert';
import { KpiCard } from '../components/Common/KpiCard';
import { StatusBadge } from '../components/Common/StatusBadge';

const PIE_COLORS = ['#16a34a', '#2563eb', '#f59e0b', '#dc2626', '#64748b'];

export function ReportesPage() {
  const { data, maps } = useBibliotecaController();

  // Reporte 1: Préstamos activos y material en tránsito
  const prestamosActivos = useMemo(
    () => data.prestamos.filter((p) => !p.fecha_devolucion),
    [data.prestamos]
  );

  const remitosEnTransito = useMemo(
    () =>
      data.remitos.filter(
        (r) =>
          r.estado_actual === ESTADOS_REMITO.EN_TRANSITO ||
          r.estado_actual === ESTADOS_REMITO.EMPAQUETADO
      ),
    [data.remitos]
  );

  // Reporte 2: Préstamos vencidos y multas acumuladas
  const prestamosVencidos = useMemo(
    () =>
      prestamosActivos
        .filter((p) => PrestamoExpert.estaVencido(p))
        .map((p) => ({
          ...p,
          diasAtraso: PrestamoExpert.diasAtraso(p),
          multa: PrestamoExpert.calcularMulta(p),
        })),
    [prestamosActivos]
  );

  const totalMultas = prestamosVencidos.reduce((acc, p) => acc + p.multa, 0);

  // Reporte 3: Libros más solicitados para préstamos inter-sedes
  const topLibrosInterSedes = useMemo(() => {
    const counts = new Map();
    data.solicitudes_prestamo
      .filter((s) => s.tipo === 'INTERBIBLIOTECARIO')
      .forEach((s) => {
        counts.set(s.libro_id, (counts.get(s.libro_id) || 0) + 1);
      });

    return Array.from(counts.entries())
      .map(([libroId, solicitudes]) => {
        const libro = maps.libroById.get(libroId);
        return {
          libroId,
          titulo: libro?.titulo || `Libro #${libroId}`,
          tituloCorto:
            (libro?.titulo || `Libro #${libroId}`).slice(0, 22) +
            ((libro?.titulo || '').length > 22 ? '…' : ''),
          autor: libro?.autor || '—',
          solicitudes,
        };
      })
      .sort((a, b) => b.solicitudes - a.solicitudes);
  }, [data.solicitudes_prestamo, maps.libroById]);

  // Reporte 4: Disponibilidad de catálogo por sede
  const disponibilidadPorSede = useMemo(() => {
    return data.sedes.map((sede) => {
      const propios = data.ejemplares.filter(
        (e) => e.sede_propietaria_id === sede.id
      );
      const disponibles = propios.filter((e) => e.disponible && e.activo).length;
      const noDisponibles = propios.length - disponibles;
      return {
        sedeId: sede.id,
        nombre: sede.nombre,
        activa: sede.activa,
        disponibles,
        noDisponibles,
        total: propios.length,
        tasaDisponibilidad:
          propios.length > 0 ? Math.round((disponibles / propios.length) * 100) : 0,
      };
    });
  }, [data.sedes, data.ejemplares]);

  // Reporte 5 (Adicional): Movimiento entre sedes, tiempo promedio tránsito y tasa de éxito
  const remitosPorEstado = useMemo(() => {
    const counts = {};
    data.remitos.forEach((r) => {
      counts[r.estado_actual] = (counts[r.estado_actual] || 0) + 1;
    });
    return Object.entries(counts).map(([estado, cantidad]) => ({
      name: RemitoExpert.obtenerEtiquetaEstado(estado),
      value: cantidad,
    }));
  }, [data.remitos]);

  const metricasLogistica = useMemo(() => {
    const tiempos = data.remitos
      .map((r) => RemitoExpert.calcularHorasTransito(r))
      .filter((h) => h !== null);
    const promedioHoras =
      tiempos.length > 0
        ? (tiempos.reduce((a, b) => a + b, 0) / tiempos.length).toFixed(1)
        : '—';
    const recibidos = data.remitos.filter(
      (r) => r.estado_actual === ESTADOS_REMITO.RECIBIDO
    ).length;
    const cancelados = data.remitos.filter(
      (r) => r.estado_actual === ESTADOS_REMITO.CANCELADO
    ).length;
    const cerrados = recibidos + cancelados;
    const tasaExito = cerrados > 0 ? Math.round((recibidos / cerrados) * 100) : 100;
    return { promedioHoras, tasaExito, recibidos, cancelados };
  }, [data.remitos]);

  return (
    <>
      <div className="kpi-grid">
        <KpiCard
          label="Préstamos Activos"
          value={prestamosActivos.length}
          hint={`${remitosEnTransito.length} envío(s) en curso`}
          icon={BarChart3}
          tone="primary"
        />
        <KpiCard
          label="Multas Acumuladas"
          value={`$${totalMultas.toLocaleString('es-AR')}`}
          hint={`${prestamosVencidos.length} préstamo(s) vencido(s)`}
          icon={AlertTriangle}
          tone="danger"
        />
        <KpiCard
          label="Tiempo Prom. Tránsito"
          value={`${metricasLogistica.promedioHoras} h`}
          hint="Basado en cambios_estado_remito"
          icon={Truck}
          tone="info"
        />
        <KpiCard
          label="Tasa de Envíos Exitosos"
          value={`${metricasLogistica.tasaExito}%`}
          hint={`${metricasLogistica.recibidos} recibidos / ${metricasLogistica.cancelados} cancelados`}
          icon={TrendingUp}
          tone="success"
        />
      </div>

      {/* Gráficos: Reporte 3 y Reporte 4 */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                <BookOpen size={18} /> Reporte 3: Libros Más Solicitados Inter-Sedes
              </h2>
              <p className="card-subtitle">
                Ranking de títulos con mayor demanda interbibliotecaria.
              </p>
            </div>
          </div>

          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={topLibrosInterSedes} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="tituloCorto" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Bar dataKey="solicitudes" name="Solicitudes Inter-Sede" fill="#2563eb" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Reporte 4: Disponibilidad de Catálogo por Sede
              </h2>
              <p className="card-subtitle">
                Ejemplares disponibles vs. no disponibles (prestados o en tránsito).
              </p>
            </div>
          </div>

          <div style={{ width: '100%', height: 260 }}>
            <ResponsiveContainer>
              <BarChart data={disponibilidadPorSede} margin={{ top: 8, right: 16, left: 0, bottom: 8 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                <XAxis dataKey="nombre" tick={{ fontSize: 11 }} />
                <YAxis allowDecimals={false} />
                <Tooltip />
                <Legend />
                <Bar dataKey="disponibles" name="Disponibles" stackId="a" fill="#16a34a" />
                <Bar dataKey="noDisponibles" name="No Disponibles" stackId="a" fill="#f59e0b" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      {/* Reporte 2: Préstamos vencidos y multas acumuladas */}
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Reporte 2: Préstamos Vencidos y Multas Acumuladas
            </h2>
            <p className="card-subtitle">
              Detalle de socios con atraso y monto acumulado a regularizar.
            </p>
          </div>
          <span className="badge badge-danger">
            Total multas: ${totalMultas.toLocaleString('es-AR')}
          </span>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Préstamo</th>
                <th>Socio</th>
                <th>Libro / Ejemplar</th>
                <th>Fecha Vencimiento</th>
                <th>Días de Atraso</th>
                <th>Multa Acumulada</th>
              </tr>
            </thead>
            <tbody>
              {prestamosVencidos.length === 0 ? (
                <tr>
                  <td colSpan={6} className="empty-state">
                    No existen préstamos vencidos actualmente.
                  </td>
                </tr>
              ) : (
                prestamosVencidos.map((p) => {
                  const sol = maps.solicitudById.get(p.solicitud_id);
                  const socio = sol ? maps.socioById.get(sol.socio_id) : null;
                  const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                  const ej = sol?.ejemplar_id
                    ? maps.ejemplarById.get(sol.ejemplar_id)
                    : null;
                  return (
                    <tr key={p.id} className="row-danger">
                      <td>#{p.id}</td>
                      <td>
                        <strong>
                          {socio ? `${socio.nombre} ${socio.apellido}` : '—'}
                        </strong>
                        <div className="muted">DNI {socio?.dni}</div>
                      </td>
                      <td>
                        {libro?.titulo} ({ej?.codigo})
                      </td>
                      <td>{p.vence_fecha}</td>
                      <td>
                        <strong style={{ color: '#dc2626' }}>{p.diasAtraso} días</strong>
                      </td>
                      <td>
                        <strong style={{ color: '#dc2626' }}>
                          ${p.multa.toLocaleString('es-AR')}
                        </strong>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </section>

      {/* Reporte 1 y Reporte 5 */}
      <div className="grid-2">
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Reporte 1: Préstamos Activos y Material en Tránsito
              </h2>
              <p className="card-subtitle">
                Seguimiento consolidado de préstamos vigentes y envíos logísticos abiertos.
              </p>
            </div>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Ref.</th>
                  <th>Descripción</th>
                  <th>Ruta</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                {remitosEnTransito.map((r) => {
                  const orig = maps.sedeById.get(r.origen_id);
                  const dest = maps.sedeById.get(r.destino_id);
                  return (
                    <tr key={`rem-${r.id}`}>
                      <td>
                        <code>{r.numero}</code>
                      </td>
                      <td>Remito ({r.detalles.length} ítem/s)</td>
                      <td className="muted">
                        {orig?.nombre} → {dest?.nombre}
                      </td>
                      <td>
                        <StatusBadge status={r.estado_actual} />
                      </td>
                    </tr>
                  );
                })}
                {prestamosActivos.map((p) => {
                  const sol = maps.solicitudById.get(p.solicitud_id);
                  const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                  const orig = sol ? maps.sedeById.get(sol.origen_id) : null;
                  const ret = sol ? maps.sedeById.get(sol.retiro_id) : null;
                  return (
                    <tr key={`prest-${p.id}`}>
                      <td>Préstamo #{p.id}</td>
                      <td>{libro?.titulo}</td>
                      <td className="muted">
                        {orig?.nombre} → {ret?.nombre}
                      </td>
                      <td>
                        <StatusBadge
                          status={PrestamoExpert.obtenerEstadoPrestamo(p)}
                        />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Reporte 5: Distribución de Envíos y Tasa de Éxito
              </h2>
              <p className="card-subtitle">
                Estado logístico global de remitos entre sedes.
              </p>
            </div>
          </div>

          <div style={{ width: '100%', height: 250 }}>
            <ResponsiveContainer>
              <PieChart>
                <Pie
                  data={remitosPorEstado}
                  dataKey="value"
                  nameKey="name"
                  cx="50%"
                  cy="50%"
                  outerRadius={85}
                  label
                >
                  {remitosPorEstado.map((_, index) => (
                    <Cell
                      key={`cell-${index}`}
                      fill={PIE_COLORS[index % PIE_COLORS.length]}
                    />
                  ))}
                </Pie>
                <Tooltip />
                <Legend />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>
    </>
  );
}
