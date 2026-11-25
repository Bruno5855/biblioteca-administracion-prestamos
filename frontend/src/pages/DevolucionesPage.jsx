import React, { useState } from 'react';
import { RotateCcw, AlertTriangle, CheckCircle2 } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { CONDICIONES_EJEMPLAR } from '../domain/CatalogoExpert';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

export function DevolucionesPage() {
  const { data, maps, registrarDevolucion } = useBibliotecaController();

  const [prestamoId, setPrestamoId] = useState('');
  const [condicion, setCondicion] = useState('Bueno');
  const [observaciones, setObservaciones] = useState('');
  const [errores, setErrores] = useState([]);

  const prestamosActivos = data.prestamos.filter((p) => {
    return !p.fecha_devolucion;
  });
  const historialDevueltos = data.prestamos.filter((p) => Boolean(p.fecha_devolucion));

  const prestamoSeleccionado = prestamosActivos.find(
    (p) => p.id === Number(prestamoId)
  );
  const diasAtraso = prestamoSeleccionado
    ? PrestamoExpert.diasAtraso(prestamoSeleccionado)
    : 0;
  const multaCalculada = prestamoSeleccionado
    ? PrestamoExpert.calcularMulta(prestamoSeleccionado)
    : 0;

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await registrarDevolucion(prestamoId, {
      condicion_devolucion: condicion,
      observaciones_devolucion: observaciones,
    });
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setPrestamoId('');
    setCondicion('Bueno');
    setObservaciones('');
  };

  return (
    <div className="grid-split">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <RotateCcw size={18} /> Registrar Devolución
            </h2>
            <p className="card-subtitle">
              Evalúe el estado físico y registre la devolución de préstamos locales e interbibliotecarios.
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <FormErrors errores={errores} />

          <div className="form-field">
            <label>Préstamo Activo *</label>
            <select
              value={prestamoId}
              onChange={(e) => setPrestamoId(e.target.value)}
            >
              <option value="">-- Seleccionar préstamo activo --</option>
              {prestamosActivos.map((p) => {
                const sol = maps.solicitudById.get(p.solicitud_id);
                const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                const ej = sol?.ejemplar_id
                  ? maps.ejemplarById.get(sol.ejemplar_id)
                  : null;
                const socio = sol ? maps.socioById.get(sol.socio_id) : null;
                const venc = PrestamoExpert.estaVencido(p);
                return (
                  <option key={p.id} value={p.id}>
                    #{p.id} [{ej?.codigo}] {libro?.titulo} — {socio?.nombre}{' '}
                    {socio?.apellido} {venc ? '⚠️ VENCIDO' : `(Vence ${p.vence_fecha})`}
                  </option>
                );
              })}
            </select>
          </div>

          {prestamoSeleccionado && diasAtraso > 0 && (
            <div className="alert-box warning">
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
                <AlertTriangle size={16} />
                <span>Préstamo con {diasAtraso} día(s) de atraso</span>
              </div>
              <div>
                Multa acumulada estimada: <strong>${multaCalculada.toLocaleString('es-AR')}</strong>
              </div>
            </div>
          )}

          <div className="form-field">
            <label>Condición Física del Material Devuelto *</label>
            <select
              value={condicion}
              onChange={(e) => setCondicion(e.target.value)}
            >
              {CONDICIONES_EJEMPLAR.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
            {condicion === 'Dañado' && (
              <span style={{ fontSize: '0.78rem', color: '#dc2626' }}>
                Al registrar estado &quot;Dañado&quot;, el ejemplar quedará NO DISPONIBLE para reparación.
              </span>
            )}
          </div>

          <div className="form-field">
            <label>Observaciones de Recepción</label>
            <textarea
              rows={3}
              placeholder="Ej. Páginas completas, leve desgaste en tapa..."
              value={observaciones}
              onChange={(e) => setObservaciones(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-success">
            <CheckCircle2 size={16} /> Confirmar Devolución
          </button>
        </form>
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              Préstamos Pendientes de Devolución ({prestamosActivos.length})
            </h2>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Material / Ejemplar</th>
                  <th>Socio</th>
                  <th>Vencimiento</th>
                  <th>Multa</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {prestamosActivos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-state">
                      No hay préstamos pendientes de devolución.
                    </td>
                  </tr>
                ) : (
                  prestamosActivos.map((p) => {
                    const sol = maps.solicitudById.get(p.solicitud_id);
                    const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                    const ej = sol?.ejemplar_id
                      ? maps.ejemplarById.get(sol.ejemplar_id)
                      : null;
                    const socio = sol ? maps.socioById.get(sol.socio_id) : null;
                    const estado = PrestamoExpert.obtenerEstadoPrestamo(p);
                    const multa = PrestamoExpert.calcularMulta(p);

                    return (
                      <tr
                        key={p.id}
                        className={estado === 'VENCIDO' ? 'row-danger' : ''}
                      >
                        <td>#{p.id}</td>
                        <td>
                          <strong>{libro?.titulo}</strong>
                          <div className="muted">{ej?.codigo}</div>
                        </td>
                        <td>
                          {socio ? `${socio.nombre} ${socio.apellido}` : '—'}
                        </td>
                        <td>{p.vence_fecha}</td>
                        <td>
                          {multa > 0 ? (
                            <strong style={{ color: '#dc2626' }}>
                              ${multa.toLocaleString('es-AR')}
                            </strong>
                          ) : (
                            '$0'
                          )}
                        </td>
                        <td>
                          <StatusBadge status={estado} />
                        </td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => setPrestamoId(String(p.id))}
                          >
                            Seleccionar
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </section>

        <section className="card">
          <div className="card-header">
            <h2 className="card-title">
              Historial de Devoluciones ({historialDevueltos.length})
            </h2>
          </div>

          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>#</th>
                  <th>Libro</th>
                  <th>Fecha Devolución</th>
                  <th>Condición</th>
                  <th>Observaciones</th>
                </tr>
              </thead>
              <tbody>
                {historialDevueltos.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="empty-state">
                      Aún no se registraron devoluciones.
                    </td>
                  </tr>
                ) : (
                  historialDevueltos.map((p) => {
                    const sol = maps.solicitudById.get(p.solicitud_id);
                    const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                    return (
                      <tr key={p.id}>
                        <td>#{p.id}</td>
                        <td>
                          <strong>{libro?.titulo}</strong>
                        </td>
                        <td className="muted">
                          {new Date(p.fecha_devolucion).toLocaleString('es-AR')}
                        </td>
                        <td>
                          <StatusBadge
                            status={
                              p.condicion_devolucion === 'Dañado' ? 'Dañado' : 'ACTIVO'
                            }
                            label={p.condicion_devolucion}
                          />
                        </td>
                        <td className="muted">
                          {p.observaciones_devolucion || 'Sin observaciones'}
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
    </div>
  );
}
