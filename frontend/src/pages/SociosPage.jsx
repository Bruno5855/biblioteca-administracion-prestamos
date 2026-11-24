import React, { useState } from 'react';
import { Users, UserPlus, Edit3, ShieldCheck, ShieldOff } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

const EMPTY_FORM = {
  dni: '',
  nombre: '',
  apellido: '',
  correo: '',
  activo: true,
};

export function SociosPage() {
  const { data, saveSocio, toggleSocioActivo } = useBibliotecaController();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errores, setErrores] = useState([]);
  const [busqueda, setBusqueda] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await saveSocio(form, editingId);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEdit = (socio) => {
    setEditingId(socio.id);
    setForm({
      dni: socio.dni,
      nombre: socio.nombre,
      apellido: socio.apellido,
      correo: socio.correo,
      activo: socio.activo,
    });
    setErrores([]);
  };

  const sociosFiltrados = data.socios.filter((s) => {
    const q = busqueda.trim().toLowerCase();
    if (!q) return true;
    return (
      s.dni.toLowerCase().includes(q) ||
      s.nombre.toLowerCase().includes(q) ||
      s.apellido.toLowerCase().includes(q) ||
      s.correo.toLowerCase().includes(q)
    );
  });

  return (
    <div className="grid-split">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <UserPlus size={18} />
              {editingId ? `Editar Socio #${editingId}` : 'Registrar Nuevo Socio'}
            </h2>
            <p className="card-subtitle">
              Validación automática: DNI único, solo números y formato de correo.
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <FormErrors errores={errores} />

          <div className="form-field">
            <label>DNI *</label>
            <input
              type="text"
              placeholder="Ej. 35444222"
              inputMode="numeric"
              pattern="[0-9]+"
              maxLength={20}
              value={form.dni}
              onChange={(e) => setForm({ ...form, dni: e.target.value })}
            />
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>Nombre *</label>
              <input
                type="text"
                value={form.nombre}
                onChange={(e) => setForm({ ...form, nombre: e.target.value })}
              />
            </div>
            <div className="form-field">
              <label>Apellido *</label>
              <input
                type="text"
                value={form.apellido}
                onChange={(e) => setForm({ ...form, apellido: e.target.value })}
              />
            </div>
          </div>

          <div className="form-field">
            <label>Correo Electrónico *</label>
            <input
              type="email"
              placeholder="socio@correo.com"
              value={form.correo}
              onChange={(e) => setForm({ ...form, correo: e.target.value })}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.activo}
              onChange={(e) => setForm({ ...form, activo: e.target.checked })}
            />
            <span>Socio habilitado para solicitar préstamos y reservas</span>
          </label>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary">
              {editingId ? 'Guardar Cambios' : 'Dar de Alta Socio'}
            </button>
            {editingId && (
              <button
                type="button"
                className="btn btn-outline"
                onClick={() => {
                  setEditingId(null);
                  setForm(EMPTY_FORM);
                  setErrores([]);
                }}
              >
                Cancelar
              </button>
            )}
          </div>
        </form>
      </section>

      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <Users size={18} /> Padrón de Socios ({sociosFiltrados.length})
            </h2>
            <p className="card-subtitle">
              Los socios inhabilitados no pueden recibir préstamos ni crear reservas.
            </p>
          </div>
          <div className="search-bar">
            <input
              type="text"
              placeholder="Buscar por DNI, nombre o correo..."
              value={busqueda}
              onChange={(e) => setBusqueda(e.target.value)}
            />
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>DNI</th>
                <th>Nombre y Apellido</th>
                <th>Correo</th>
                <th>Fecha Alta</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sociosFiltrados.map((socio) => (
                <tr key={socio.id} className={!socio.activo ? 'row-danger' : ''}>
                  <td>
                    <code>{socio.dni}</code>
                  </td>
                  <td>
                    <strong>
                      {socio.nombre} {socio.apellido}
                    </strong>
                  </td>
                  <td className="muted">{socio.correo}</td>
                  <td className="muted">
                    {new Date(socio.fecha_alta).toLocaleDateString('es-AR')}
                  </td>
                  <td>
                    <StatusBadge
                      status={socio.activo ? 'HABILITADO' : 'INHABILITADO'}
                    />
                  </td>
                  <td>
                    <div className="actions-row">
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleEdit(socio)}
                      >
                        <Edit3 size={13} /> Editar
                      </button>
                      <button
                        className={`btn btn-sm ${
                          socio.activo ? 'btn-danger' : 'btn-success'
                        }`}
                        onClick={() => toggleSocioActivo(socio)}
                      >
                        {socio.activo ? (
                          <>
                            <ShieldOff size={13} /> Inhabilitar
                          </>
                        ) : (
                          <>
                            <ShieldCheck size={13} /> Habilitar
                          </>
                        )}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
