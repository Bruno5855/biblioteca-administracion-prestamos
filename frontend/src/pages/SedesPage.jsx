import React, { useState } from 'react';
import { Building2, Edit3, Power, PlusCircle } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

const DIAS_SEMANA = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
const ALIAS_DIAS = {
  lun: 0,
  lunes: 0,
  mar: 1,
  martes: 1,
  mie: 2,
  miercoles: 2,
  jue: 3,
  jueves: 3,
  vie: 4,
  viernes: 4,
  sab: 5,
  sabado: 5,
  dom: 6,
  domingo: 6,
};

const EMPTY_FORM = {
  nombre: '',
  direccion: '',
  contacto: '',
  diasAtencion: [],
  horaApertura: '',
  horaCierre: '',
  activa: true,
};

function parseHorario(horario) {
  const match = horario.match(
    /^(.*?)\s+(\d{1,2}(?::\d{2})?)\s*(?:a|-)\s*(\d{1,2}(?::\d{2})?)$/i
  );
  if (!match) return null;

  const diasSeleccionados = new Set();
  const grupos = match[1].split(',');

  for (const grupo of grupos) {
    const extremos = grupo.split('-').map((dia) =>
      dia
        .trim()
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
    );
    const inicio = ALIAS_DIAS[extremos[0]];
    const fin = ALIAS_DIAS[extremos[1] ?? extremos[0]];
    if (inicio === undefined || fin === undefined) return null;

    let dia = inicio;
    for (let cantidad = 0; cantidad < DIAS_SEMANA.length; cantidad += 1) {
      diasSeleccionados.add(DIAS_SEMANA[dia]);
      if (dia === fin) break;
      dia = (dia + 1) % DIAS_SEMANA.length;
    }
  }

  const normalizarHora = (hora) => {
    const [horas, minutos = '00'] = hora.split(':');
    return `${horas.padStart(2, '0')}:${minutos}`;
  };

  return {
    diasAtencion: DIAS_SEMANA.filter((dia) => diasSeleccionados.has(dia)),
    horaApertura: normalizarHora(match[2]),
    horaCierre: normalizarHora(match[3]),
  };
}

function formatearDiasSeleccionados(dias) {
  const indices = new Set(dias.map((dia) => DIAS_SEMANA.indexOf(dia)));
  const rangos = [];
  let inicio = null;

  for (let dia = 0; dia <= DIAS_SEMANA.length; dia += 1) {
    if (indices.has(dia) && inicio === null) inicio = dia;

    if (inicio !== null && (!indices.has(dia) || dia === DIAS_SEMANA.length)) {
      const fin = dia - 1;
      rangos.push(
        inicio === fin
          ? DIAS_SEMANA[inicio]
          : `${DIAS_SEMANA[inicio]}-${DIAS_SEMANA[fin]}`
      );
      inicio = null;
    }
  }

  return rangos.join(', ');
}

function formatearHorario(form) {
  const dias = formatearDiasSeleccionados(form.diasAtencion);
  if (!dias || !form.horaApertura || !form.horaCierre) return '';
  return `${dias} ${form.horaApertura} a ${form.horaCierre}`;
}

export function SedesPage() {
  const { data, saveSede, toggleSedeActiva } = useBibliotecaController();
  const [form, setForm] = useState(EMPTY_FORM);
  const [editingId, setEditingId] = useState(null);
  const [errores, setErrores] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('TODAS');
  const [horarioNoInterpretado, setHorarioNoInterpretado] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (form.diasAtencion.length === 0) {
      setErrores(['Seleccioná al menos un día de atención.']);
      return;
    }
    if (form.horaCierre <= form.horaApertura) {
      setErrores(['La hora de cierre debe ser posterior a la de apertura.']);
      return;
    }

    const payload = {
      nombre: form.nombre,
      direccion: form.direccion,
      contacto: form.contacto,
      horarios: formatearHorario(form),
      activa: form.activa,
    };
    const res = await saveSede(payload, editingId);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm(EMPTY_FORM);
    setEditingId(null);
    setHorarioNoInterpretado(false);
  };

  const handleEdit = (sede) => {
    const horario = parseHorario(sede.horarios);
    setEditingId(sede.id);
    setForm({
      nombre: sede.nombre,
      direccion: sede.direccion,
      contacto: sede.contacto,
      diasAtencion: horario?.diasAtencion ?? [],
      horaApertura: horario?.horaApertura ?? '',
      horaCierre: horario?.horaCierre ?? '',
      activa: sede.activa,
    });
    setHorarioNoInterpretado(!horario);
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
            <label htmlFor="sede-contacto">Correo Electrónico *</label>
            <input
              id="sede-contacto"
              type="email"
              placeholder="correo@redbiblio.gob.ar"
              autoComplete="email"
              required
              value={form.contacto}
              onChange={(e) => setForm({ ...form, contacto: e.target.value })}
            />
          </div>

          <div className="form-field">
            <span className="form-label">Días de Atención *</span>
            <div className="weekday-selector">
              {DIAS_SEMANA.map((dia) => (
                <label className="weekday-option" key={dia}>
                  <input
                    type="checkbox"
                    checked={form.diasAtencion.includes(dia)}
                    onChange={() =>
                      setForm((prev) => ({
                        ...prev,
                        diasAtencion: prev.diasAtencion.includes(dia)
                          ? prev.diasAtencion.filter((seleccionado) => seleccionado !== dia)
                          : [...prev.diasAtencion, dia],
                      }))
                    }
                  />
                  <span>{dia}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label htmlFor="sede-hora-apertura">Hora de apertura *</label>
              <input
                id="sede-hora-apertura"
                type="time"
                required
                value={form.horaApertura}
                onChange={(e) =>
                  setForm({ ...form, horaApertura: e.target.value })
                }
              />
            </div>
            <div className="form-field">
              <label htmlFor="sede-hora-cierre">Hora de cierre *</label>
              <input
                id="sede-hora-cierre"
                type="time"
                required
                value={form.horaCierre}
                onChange={(e) => setForm({ ...form, horaCierre: e.target.value })}
              />
            </div>
          </div>
          {horarioNoInterpretado && (
            <p className="form-hint">
              El horario guardado no se pudo interpretar. Seleccioná los días y
              las horas para actualizarlo.
            </p>
          )}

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
                  setHorarioNoInterpretado(false);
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
