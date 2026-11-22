import React, { useState } from 'react';
import { Building2, Edit3, Power, PlusCircle } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

const EMPTY_FORM = {
  nombre: '',
  direccion: '',
  contacto: '',
  horarios: '',
  activa: true,
};

export function SedesPage() {
  const { data, saveSede, toggleSedeActiva } = useBibliotecaController();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errores, setErrores] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('TODAS');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res = await saveSede(form, editingId);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm(EMPTY_FORM);
    setEditingId(null);
  };

  const handleEdit = (sede) => {
    setEditingId(sede.id);
    setForm({
      nombre: sede.nombre,
      direccion: sede.direccion,
      contacto: sede.contacto,
      horarios: sede.horarios,
      activa: sede.activa,
    });
    setErrores([]);
  };

  const sedesFiltradas = data.sedes.filter((s) => {
    if (filtroEstado === 'ACTIVAS') return s.activa;
    if (filtroEstado === 'BAJA') return !s.activa;
    return true;
  });

  return (
    <div className="grid-split">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <PlusCircle size={18} />
              {editingId ? `Editar Sede #${editingId}` : 'Nueva Sede de la Red'}
            </h2>
            <p className="card-subtitle">
              Alta y actualización de bibliotecas adheridas.
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleSubmit}>
          <FormErrors errores={errores} />

          <div className="form-field">
            <label>Nombre de la Sede *</label>
            <input
              type="text"
              placeholder="Ej. Sede Este"
              value={form.nombre}
              onChange={(e) => setForm({ ...form, nombre: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>Dirección *</label>
            <input
              type="text"
              placeholder="Ej. Av. Corrientes 3200"
              value={form.direccion}
              onChange={(e) => setForm({ ...form, direccion: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>Datos de Contacto *</label>
            <input
              type="text"
              placeholder="correo@redbiblio.gob.ar | Teléfono"
              value={form.contacto}
              onChange={(e) => setForm({ ...form, contacto: e.target.value })}
            />
          </div>

          <div className="form-field">
            <label>Horarios de Atención *</label>
            <input
              type="text"
              placeholder="Lun-Vie 9:00 a 18:00"
              value={form.horarios}
              onChange={(e) => setForm({ ...form, horarios: e.target.value })}
            />
          </div>

          <label className="checkbox-row">
            <input
              type="checkbox"
              checked={form.activa}
              onChange={(e) => setForm({ ...form, activa: e.target.checked })}
            />
            <span>Sede operativa (activa)</span>
          </label>

          <div className="actions-row">
            <button type="submit" className="btn btn-primary">
              {editingId ? 'Guardar Cambios' : 'Registrar Sede'}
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
              <Building2 size={18} /> Sedes Registradas ({sedesFiltradas.length})
            </h2>
            <p className="card-subtitle">
              Las sedes dadas de baja bloquean automáticamente nuevos préstamos, reservas y envíos.
            </p>
          </div>
          <div className="search-bar">
            <select
              value={filtroEstado}
              onChange={(e) => setFiltroEstado(e.target.value)}
            >
              <option value="TODAS">Todas</option>
              <option value="ACTIVAS">Solo Activas</option>
              <option value="BAJA">Dadas de Baja</option>
            </select>
          </div>
        </div>

        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Sede</th>
                <th>Dirección</th>
                <th>Contacto</th>
                <th>Horarios</th>
                <th>Estado</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {sedesFiltradas.map((sede) => (
                <tr key={sede.id} className={!sede.activa ? 'row-danger' : ''}>
                  <td>
                    <strong>{sede.nombre}</strong>
                  </td>
                  <td>{sede.direccion}</td>
                  <td className="muted">{sede.contacto}</td>
                  <td className="muted">{sede.horarios}</td>
                  <td>
                    <StatusBadge status={sede.activa ? 'ACTIVA' : 'BAJA'} />
                  </td>
                  <td>
                    <div className="actions-row">
                      <button
                        className="btn btn-outline btn-sm"
                        onClick={() => handleEdit(sede)}
                      >
                        <Edit3 size={13} /> Editar
                      </button>
                      <button
                        className={`btn btn-sm ${
                          sede.activa ? 'btn-danger' : 'btn-success'
                        }`}
                        onClick={() => toggleSedeActiva(sede)}
                      >
                        <Power size={13} />
                        {sede.activa ? 'Dar de Baja' : 'Reactivar'}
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
