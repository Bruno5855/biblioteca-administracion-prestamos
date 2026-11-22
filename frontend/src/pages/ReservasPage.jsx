import React, { useState } from 'react';
import { BookmarkCheck, CheckCircle2, XCircle } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

export function ReservasPage({ prefillLibroId = null }) {
  const { data, maps, crearReserva, actualizarEstadoReserva } =
    useBibliotecaController();

  const [form, setForm] = useState({
    socio_id: '',
    libro_id: prefillLibroId ? String(prefillLibroId) : '',
    sede_retiro_id: '1',
  });
  const [errores, setErrores] = useState([]);
  const [actionErrors, setActionErrors] = useState([]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await crearReserva(form);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm({ socio_id: '', libro_id: '', sede_retiro_id: '1' });
  };

  const handleChangeEstado = async (reserva, estado) => {
    const res = await actualizarEstadoReserva(reserva, estado);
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

          <div className="form-field">
            <label>Libro del Catálogo *</label>
            <select
              value={form.libro_id}
              onChange={(e) => setForm({ ...form, libro_id: e.target.value })}
            >
              <option value="">-- Seleccionar libro --</option>
              {data.libros.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.titulo} — {l.autor}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label>Sede de Retiro *</label>
            <select
              value={form.sede_retiro_id}
              onChange={(e) =>
                setForm({ ...form, sede_retiro_id: e.target.value })
              }
            >
              {data.sedes.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.nombre} {!s.activa ? '⛔ BAJA' : ''}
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
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {data.reservas.map((res) => {
                const libro = maps.libroById.get(res.libro_id);
                const socio = maps.socioById.get(res.socio_id);
                const sede = maps.sedeById.get(res.sede_retiro_id);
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
                      <StatusBadge status={res.estado} />
                    </td>
                    <td>
                      {res.estado === 'ACTIVA' ? (
                        <div className="actions-row">
                          <button
                            className="btn btn-success btn-sm"
                            onClick={() => handleChangeEstado(res, 'CUMPLIDA')}
                          >
                            <CheckCircle2 size={13} /> Cumplir
                          </button>
                          <button
                            className="btn btn-danger btn-sm"
                            onClick={() => handleChangeEstado(res, 'CANCELADA')}
                          >
                            <XCircle size={13} /> Cancelar
                          </button>
                        </div>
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
