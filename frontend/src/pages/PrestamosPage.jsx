import React, { useState } from 'react';
import { ArrowLeftRight, AlertCircle } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { APP_CONFIG } from '../config/appConfig';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

function defaultDueDate(tipo) {
  const days =
    tipo === 'INTERBIBLIOTECARIO'
      ? APP_CONFIG.DIAS_PRESTAMO_INTERBIBLIOTECARIO
      : APP_CONFIG.DIAS_PRESTAMO_LOCAL;
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}

export function PrestamosPage({ prefillEjemplarId = null }) {
  const { data, maps, registrarPrestamo } = useBibliotecaController();

  const initialEj = prefillEjemplarId
    ? data.ejemplares.find((e) => e.id === prefillEjemplarId)
    : null;

  const [form, setForm] = useState({
    tipo: 'INTERBIBLIOTECARIO',
    socio_id: '',
    origen_id: initialEj ? String(initialEj.sede_actual_id ?? initialEj.sede_propietaria_id) : '1',
    retiro_id: '2',
    ejemplar_id: initialEj ? String(initialEj.id) : '',
    vence_fecha: defaultDueDate('INTERBIBLIOTECARIO'),
    generarRemito: true,
    numeroRemito: '',
  });
  const [errores, setErrores] = useState([]);
  const [soloActivos, setSoloActivos] = useState(false);

  const handleTipoChange = (nuevoTipo) => {
    setForm((prev) => ({
      ...prev,
      tipo: nuevoTipo,
      retiro_id: nuevoTipo === 'LOCAL' ? prev.origen_id : prev.retiro_id,
      vence_fecha: defaultDueDate(nuevoTipo),
      generarRemito: nuevoTipo === 'INTERBIBLIOTECARIO',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await registrarPrestamo(form);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm((prev) => ({
      ...prev,
      ejemplar_id: '',
      numeroRemito: '',
    }));
  };

  const prestamosListado = data.prestamos.filter((p) =>
    soloActivos ? !p.fecha_devolucion : true
  );

  return (
    <div className="grid-split">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ArrowLeftRight size={18} /> Registrar Solicitud de Préstamo
            </h2>
            <p className="card-subtitle">
              Valida disponibilidad, socio habilitado, sede activa y pertenencia del ejemplar.
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <FormErrors errores={errores} />

          <div className="form-field">
            <label>Tipo de Préstamo *</label>
            <select
              value={form.tipo}
              onChange={(e) => handleTipoChange(e.target.value)}
            >
              <option value="LOCAL">Préstamo Local (misma sede)</option>
              <option value="INTERBIBLIOTECARIO">
                Préstamo Interbibliotecario (entre sedes)
              </option>
            </select>
          </div>

          <div className="form-field">
            <label>Socio Solicitante *</label>
            <select
              value={form.socio_id}
              onChange={(e) => setForm({ ...form, socio_id: e.target.value })}
            >
              <option value="">-- Seleccionar socio --</option>
              {data.socios.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} {s.apellido} (DNI {s.dni}){' '}
                  {!s.activo ? '⛔ INHABILITADO' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>Sede de Origen *</label>
              <select
                value={form.origen_id}
                onChange={(e) =>
                  setForm({
                    ...form,
                    origen_id: e.target.value,
                    retiro_id:
                      form.tipo === 'LOCAL' ? e.target.value : form.retiro_id,
                  })
                }
              >
                <option value="">-- Origen --</option>
                {data.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} {!s.activa ? '⛔ BAJA' : ''}
                  </option>
                ))}
              </select>
            </div>

            {form.tipo === 'INTERBIBLIOTECARIO' && (
              <div className="form-field">
                <label>Sede Destino / Retiro *</label>
                <select
                  value={form.retiro_id}
                  onChange={(e) => setForm({ ...form, retiro_id: e.target.value })}
                >
                  <option value="">-- Destino --</option>
                  {data.sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} {!s.activa ? '⛔ BAJA' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="form-field">
            <label>Ejemplar Físico *</label>
            <select
              value={form.ejemplar_id}
              onChange={(e) => setForm({ ...form, ejemplar_id: e.target.value })}
            >
              <option value="">-- Seleccionar ejemplar --</option>
              {data.ejemplares.map((ej) => {
                const libro = maps.libroById.get(ej.libro_id);
                const sedeUbic = maps.sedeById.get(
                  ej.sede_actual_id ?? ej.sede_propietaria_id
                );
                return (
                  <option key={ej.id} value={ej.id}>
                    [{ej.codigo}] {libro?.titulo} — Sede:{' '}
                    {ej.sede_actual_id ? sedeUbic?.nombre : 'En Tránsito'} —{' '}
                    {ej.disponible ? 'Disponible' : 'NO DISP.'}
                  </option>
                );
              })}
            </select>
            <span className="muted">
              Nota: Solo se aprobarán ejemplares disponibles ubicados en la sede de origen.
            </span>
          </div>

          <div className="form-field">
            <label>Fecha de Vencimiento *</label>
            <input
              type="date"
              value={form.vence_fecha}
              onChange={(e) => setForm({ ...form, vence_fecha: e.target.value })}
            />
          </div>

          {form.tipo === 'INTERBIBLIOTECARIO' && (
            <div
              style={{
                background: '#f8fafc',
                border: '1px solid #e2e8f0',
                padding: 12,
                borderRadius: 8,
                display: 'flex',
                flexDirection: 'column',
                gap: 10,
              }}
            >
              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={form.generarRemito}
                  onChange={(e) =>
                    setForm({ ...form, generarRemito: e.target.checked })
                  }
                />
                <strong>Generar remito logístico automáticamente</strong>
              </label>
              {form.generarRemito && (
                <div className="form-field">
                  <label>Número de Remito (opcional, se autogenera si queda vacío)</label>
                  <input
                    type="text"
                    placeholder="Ej. REM-2026-010"
                    value={form.numeroRemito}
                    onChange={(e) =>
                      setForm({ ...form, numeroRemito: e.target.value })
                    }
                  />
                </div>
              )}
            </div>
          )}

          <button type="submit" className="btn btn-primary">
            Confirmar Solicitud y Préstamo
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Listado de Préstamos ({prestamosListado.length})
            </h2>
            <p className="card-subtitle">
              Alertas visuales en rojo para vencidos y ámbar para próximos a vencer (≤ 3 días).
            </p>
          </div>
          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={soloActivos}
              onChange={(e) => setSoloActivos(e.target.checked)}
            />
            <span>Solo activos</span>
          </label>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Tipo</th>
                <th>Libro / Ejemplar</th>
                <th>Socio</th>
                <th>Ruta (Origen → Retiro)</th>
                <th>Vencimiento</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              {prestamosListado.map((p) => {
                const sol = maps.solicitudById.get(p.solicitud_id);
                const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                const ej = sol?.ejemplar_id
                  ? maps.ejemplarById.get(sol.ejemplar_id)
                  : null;
                const socio = sol ? maps.socioById.get(sol.socio_id) : null;
                const origen = sol ? maps.sedeById.get(sol.origen_id) : null;
                const retiro = sol ? maps.sedeById.get(sol.retiro_id) : null;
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
                    <td>#{p.id}</td>
                    <td>
                      <StatusBadge status={sol?.tipo || 'LOCAL'} />
                    </td>
                    <td>
                      <strong>{libro?.titulo}</strong>
                      <div className="muted">Ejemplar: {ej?.codigo || '—'}</div>
                    </td>
                    <td>
                      {socio ? `${socio.nombre} ${socio.apellido}` : '—'}
                      <div className="muted">DNI {socio?.dni}</div>
                    </td>
                    <td className="muted">
                      {origen?.nombre} → {retiro?.nombre}
                    </td>
                    <td>
                      <div>{p.vence_fecha}</div>
                      {dias > 0 && !p.fecha_devolucion && (
                        <div
                          style={{
                            color: '#dc2626',
                            fontSize: '0.75rem',
                            fontWeight: 600,
                            display: 'flex',
                            alignItems: 'center',
                            gap: 4,
                          }}
                        >
                          <AlertCircle size={12} /> {dias}d atraso ($
                          {PrestamoExpert.calcularMulta(p)})
                        </div>
                      )}
                    </td>
                    <td>
                      <StatusBadge status={estado} />
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
