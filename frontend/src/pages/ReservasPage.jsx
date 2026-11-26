import React, { useState } from 'react';
import { BookmarkCheck, CheckCircle2, XCircle } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

function obtenerLibrosReservables(libros, ejemplares, sedeId) {
  if (!sedeId) return [];

  const sedeIdNumerica = Number(sedeId);
  return libros.filter((libro) => {
    const ejemplaresDelLibro = ejemplares.filter(
      (ejemplar) => ejemplar.libro_id === libro.id
    );
    const tieneEjemplaresEnLaRed = ejemplaresDelLibro.length > 0;
    const tieneEjemplarDisponibleEnSede = ejemplaresDelLibro.some(
      (ejemplar) =>
        ejemplar.activo &&
        ejemplar.disponible &&
        !['DAÑADO', 'DANADO'].includes(ejemplar.condicion?.toUpperCase()) &&
        ejemplar.sede_actual_id === sedeIdNumerica
    );

    return (
      libro.activo &&
      tieneEjemplaresEnLaRed &&
      !tieneEjemplarDisponibleEnSede
    );
  });
}

export function ReservasPage({ prefillLibroId = null }) {
  const { data, maps, crearReserva, retirarReserva, cancelarReserva } =
    useBibliotecaController();

  const [form, setForm] = useState({
    socio_id: '',
    libro_id: '',
    sede_retiro_id: '',
  });
  const [errores, setErrores] = useState([]);
  const [actionErrors, setActionErrors] = useState([]);
  const librosReservables = obtenerLibrosReservables(
    data.libros,
    data.ejemplares,
    form.sede_retiro_id
  );

  const handleSedeChange = (event) => {
    const sede_retiro_id = event.target.value;
    const librosEnSede = obtenerLibrosReservables(
      data.libros,
      data.ejemplares,
      sede_retiro_id
    );
    const libroPrefijado = librosEnSede.some(
      (libro) => libro.id === Number(prefillLibroId)
    )
      ? String(prefillLibroId)
      : '';
    setForm({ ...form, sede_retiro_id, libro_id: libroPrefijado });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await crearReserva(form);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm({ socio_id: '', libro_id: '', sede_retiro_id: '' });
  };

  const handleRetirar = async (reserva) => {
    const res = await retirarReserva(reserva);
    if (!res.ok) {
      setActionErrors(res.errores);
      return;
    }
    setActionErrors([]);
  };

  const handleCancelar = async (reserva) => {
    const res = await cancelarReserva(reserva);
    if (!res.ok) {
      setActionErrors(res.errores);
      return;
    }
    setActionErrors([]);
  };

  return (
    <div className="grid-split">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <BookmarkCheck size={18} /> Nueva Reserva de Material
            </h2>
            <p className="card-subtitle">
              Bloquea socios inhabilitados, sedes dadas de baja y reservas duplicadas.
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <FormErrors errores={errores} />

          <div className="form-field">
            <label>Sede de Retiro *</label>
            <select value={form.sede_retiro_id} onChange={handleSedeChange}>
              <option value="">-- Seleccionar sede --</option>
              {data.sedes.map((s) => (
                <option key={s.id} value={s.id} disabled={!s.activa}>
                  {s.nombre} {!s.activa ? '⛔ BAJA' : ''}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label>Libro disponible para reservar *</label>
            <select
              disabled={!form.sede_retiro_id || librosReservables.length === 0}
              value={form.libro_id}
              onChange={(e) => setForm({ ...form, libro_id: e.target.value })}
            >
              <option value="">
                {!form.sede_retiro_id
                  ? '-- Primero seleccionar sede --'
                  : librosReservables.length === 0
                  ? '-- No hay libros reservables en esta sede --'
                  : '-- Seleccionar libro --'}
              </option>
              {librosReservables.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.titulo} — {l.autor}
                </option>
              ))}
            </select>
            <p className="muted">
              {form.sede_retiro_id
                ? 'Se muestran libros con ejemplares en la red, pero sin copias disponibles en esta sede.'
                : 'Selecciona primero la sede para consultar los libros reservables.'}
            </p>
          </div>

          <div className="form-field">
            <label>Socio *</label>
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

          <button type="submit" className="btn btn-primary">
            Registrar Reserva
          </button>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              Reservas Registradas ({data.reservas.length})
            </h2>
            <p className="card-subtitle">
              Gestione el cumplimiento o cancelación de reservas activas.
            </p>
          </div>
        </div>

        <FormErrors errores={actionErrors} />

        <div className="table-wrap" style={{ marginTop: actionErrors.length ? 12 : 0 }}>
          <table>
            <thead>
              <tr>
                <th>#</th>
                <th>Libro</th>
                <th>Socio</th>
                <th>Sede Retiro</th>
                <th>Fecha Creación</th>
                <th>Posición / Ejemplar</th>
                <th>Plazo de Retiro</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.reservas.map((res) => {
                const libro = maps.libroById.get(res.libro_id);
                const socio = maps.socioById.get(res.socio_id);
                const sede = maps.sedeById.get(res.sede_retiro_id);
                const ejemplar = res.ejemplar_id
                  ? maps.ejemplarById.get(res.ejemplar_id)
                  : null;
                const solicitudReserva = data.solicitudes_prestamo.find(
                  (solicitud) => solicitud.reserva_id === res.id
                );
                const cola = data.reservas
                  .filter(
                    (item) =>
                      item.estado === 'ACTIVA' &&
                      item.libro_id === res.libro_id &&
                      item.sede_retiro_id === res.sede_retiro_id
                  )
                  .sort(
                    (a, b) =>
                      new Date(a.creado).getTime() -
                      new Date(b.creado).getTime()
                  );
                const posicion = cola.findIndex((item) => item.id === res.id);
                return (
                  <tr key={res.id}>
                    <td>#{res.id}</td>
                    <td>
                      <strong>{libro?.titulo}</strong>
                    </td>
                    <td>
                      {socio ? `${socio.nombre} ${socio.apellido}` : '—'}
                    </td>
                    <td>{sede?.nombre}</td>
                    <td className="muted">
                      {new Date(res.creado).toLocaleDateString('es-AR')}
                    </td>
                    <td>
                      {res.estado === 'ACTIVA'
                        ? solicitudReserva
                          ? `Traslado ${
                              solicitudReserva.estado === 'EN_TRANSITO'
                                ? 'en tránsito'
                                : 'solicitado'
                            }${ejemplar ? ` · ${ejemplar.codigo}` : ''}`
                          : posicion >= 0
                          ? `Cola #${posicion + 1}`
                          : '—'
                        : ejemplar
                        ? ejemplar.codigo
                        : '—'}
                    </td>
                    <td className="muted">
                      {res.fecha_limite_retiro
                        ? new Date(res.fecha_limite_retiro).toLocaleString('es-AR')
                        : '—'}
                    </td>
                    <td>
                      <StatusBadge status={res.estado} />
                    </td>
                    <td>
                      {res.estado === 'LISTA' ? (
                        <div className="actions-row">
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleRetirar(res)}
                          >
                            <CheckCircle2 size={13} /> Retirar
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleCancelar(res)}
                          >
                            <XCircle size={13} /> Cancelar
                          </button>
                        </div>
                      ) : res.estado === 'ACTIVA' ? (
                        <button
                          className="btn btn-danger btn-sm"
                          onClick={() => handleCancelar(res)}
                        >
                          <XCircle size={13} /> Cancelar
                        </button>
                      ) : (
                        <span className="muted">—</span>
                      )}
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
