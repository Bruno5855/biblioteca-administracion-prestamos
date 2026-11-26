import React, { useState } from 'react';
import { BookOpen, CopyPlus, Edit3 } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import {
  CONDICIONES_EJEMPLAR,
  esCondicionDanada,
} from '../domain/CatalogoExpert';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

const EDICIONES_DISPONIBLES = Array.from(
  { length: 10 },
  (_, index) => `${index + 1}a`
);

const EMPTY_LIBRO = {
  isbn: '',
  titulo: '',
  autor: '',
  editorial: '',
  edicion: '',
  activo: true,
};

const EMPTY_EJEMPLAR = {
  codigo: '',
  libro_id: '',
  sede_propietaria_id: '',
  condicion: 'Bueno',
  disponible: true,
  activo: true,
};

export function CatalogoPage() {
  const { data, maps, saveLibro, saveEjemplar } = useBibliotecaController();
  const [tab, setTab] = useState('LIBROS');

  const [libroForm, setLibroForm] = useState(EMPTY_LIBRO);
  const [editingLibroId, setEditingLibroId] = useState(null);
  const [erroresLibro, setErroresLibro] = useState([]);

  const [ejForm, setEjForm] = useState(EMPTY_EJEMPLAR);
  const [editingEjId, setEditingEjId] = useState(null);
  const [erroresEj, setErroresEj] = useState([]);

  const handleSaveLibro = async (e) => {
    e.preventDefault();
    const res = await saveLibro(libroForm, editingLibroId);
    if (!res.ok) {
      setErroresLibro(res.errores);
      return;
    }
    setErroresLibro([]);
    setLibroForm(EMPTY_LIBRO);
    setEditingLibroId(null);
  };

  const handleSaveEjemplar = async (e) => {
    e.preventDefault();
    const res = await saveEjemplar(
      {
        ...ejForm,
        libro_id: Number(ejForm.libro_id),
        sede_propietaria_id: Number(ejForm.sede_propietaria_id),
        sede_actual_id: Number(ejForm.sede_propietaria_id),
      },
      editingEjId
    );
    if (!res.ok) {
      setErroresEj(res.errores);
      return;
    }
    setErroresEj([]);
    setEjForm(EMPTY_EJEMPLAR);
    setEditingEjId(null);
  };

  return (
    <div>
      <div className="tabs">
        <button
          className={`tab-btn ${tab === 'LIBROS' ? 'active' : ''}`}
          onClick={() => setTab('LIBROS')}
        >
          Catálogo de Libros ({data.libros.length})
        </button>
        <button
          className={`tab-btn ${tab === 'EJEMPLARES' ? 'active' : ''}`}
          onClick={() => setTab('EJEMPLARES')}
        >
          Inventario de Ejemplares Físicos ({data.ejemplares.length})
        </button>
      </div>

      {tab === 'LIBROS' ? (
        <div className="grid-split">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <BookOpen size={18} />
                {editingLibroId ? 'Editar Libro' : 'Nuevo Título en Catálogo'}
              </h2>
            </div>

            <form className="form-stack" onSubmit={handleSaveLibro}>
              <FormErrors errores={erroresLibro} />

              <div className="form-field">
                <label>ISBN *</label>
                <input
                  type="text"
                  placeholder="978-..."
                  value={libroForm.isbn}
                  onChange={(e) => setLibroForm({ ...libroForm, isbn: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Título *</label>
                <input
                  type="text"
                  value={libroForm.titulo}
                  onChange={(e) => setLibroForm({ ...libroForm, titulo: e.target.value })}
                />
              </div>
              <div className="form-field">
                <label>Autor *</label>
                <input
                  type="text"
                  value={libroForm.autor}
                  onChange={(e) => setLibroForm({ ...libroForm, autor: e.target.value })}
                />
              </div>
              <div className="form-grid">
                <div className="form-field">
                  <label>Editorial *</label>
                  <input
                    type="text"
                    value={libroForm.editorial}
                    onChange={(e) =>
                      setLibroForm({ ...libroForm, editorial: e.target.value })
                    }
                  />
                </div>
                <div className="form-field">
                  <label>Edición *</label>
                  <select
                    required
                    value={libroForm.edicion}
                    onChange={(e) =>
                      setLibroForm({ ...libroForm, edicion: e.target.value })
                    }
                  >
                    <option value="">-- Seleccionar edición --</option>
                    {libroForm.edicion &&
                      !EDICIONES_DISPONIBLES.includes(libroForm.edicion) && (
                        <option value={libroForm.edicion}>
                          Valor guardado: {libroForm.edicion}
                        </option>
                      )}
                    {EDICIONES_DISPONIBLES.map((edicion, index) => (
                      <option key={edicion} value={edicion}>
                        {index + 1}ª Edición
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="actions-row">
                <button type="submit" className="btn btn-primary">
                  {editingLibroId ? 'Actualizar Libro' : 'Agregar Libro'}
                </button>
                {editingLibroId && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setEditingLibroId(null);
                      setLibroForm(EMPTY_LIBRO);
                      setErroresLibro([]);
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
              <h2 className="card-title">Títulos del Catálogo</h2>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>ISBN</th>
                    <th>Título / Autor</th>
                    <th>Editorial / Edición</th>
                    <th>Ejemplares</th>
                    <th>Acciones</th>
                  </tr>
                </thead>
                <tbody>
                  {data.libros.map((libro) => {
                    const copias = data.ejemplares.filter((e) => e.libro_id === libro.id);
                    const disp = copias.filter((e) => e.disponible && e.activo).length;
                    return (
                      <tr key={libro.id}>
                        <td>
                          <code>{libro.isbn}</code>
                        </td>
                        <td>
                          <strong>{libro.titulo}</strong>
                          <div className="muted">{libro.autor}</div>
                        </td>
                        <td className="muted">
                          {libro.editorial} • {libro.edicion}
                        </td>
                        <td>
                          <span className="badge badge-info">
                            {disp} disp. / {copias.length} total
                          </span>
                        </td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setEditingLibroId(libro.id);
                              setLibroForm({ ...libro });
                              setErroresLibro([]);
                            }}
                          >
                            <Edit3 size={13} /> Editar
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      ) : (
        <div className="grid-split">
          <section className="card">
            <div className="card-header">
              <h2 className="card-title">
                <CopyPlus size={18} />
                {editingEjId ? 'Editar Ejemplar Físico' : 'Nuevo Ejemplar Físico'}
              </h2>
            </div>

            <form className="form-stack" onSubmit={handleSaveEjemplar}>
              <FormErrors errores={erroresEj} />

              <div className="form-field">
                <label>Código de Inventario *</label>
                <input
                  type="text"
                  placeholder="Ej. EJ-0013"
                  value={ejForm.codigo}
                  onChange={(e) => setEjForm({ ...ejForm, codigo: e.target.value })}
                />
              </div>

              <div className="form-field">
                <label>Libro del Catálogo *</label>
                <select
                  value={ejForm.libro_id}
                  onChange={(e) => setEjForm({ ...ejForm, libro_id: e.target.value })}
                >
                  <option value="">-- Seleccionar libro --</option>
                  {data.libros.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.titulo} ({l.isbn})
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Sede Propietaria *</label>
                <select
                  value={ejForm.sede_propietaria_id}
                  onChange={(e) =>
                    setEjForm({ ...ejForm, sede_propietaria_id: e.target.value })
                  }
                >
                  <option value="">-- Seleccionar sede --</option>
                  {data.sedes.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.nombre} {!s.activa ? '(DADA DE BAJA)' : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Condición Física *</label>
                <select
                  value={ejForm.condicion}
                  onChange={(e) => setEjForm({ ...ejForm, condicion: e.target.value })}
                >
                  {CONDICIONES_EJEMPLAR.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>

              <label className="checkbox-row">
                <input
                  type="checkbox"
                  checked={ejForm.disponible}
                  onChange={(e) =>
                    setEjForm({ ...ejForm, disponible: e.target.checked })
                  }
                />
                <span>Disponible para préstamo</span>
              </label>

              <div className="actions-row">
                <button type="submit" className="btn btn-primary">
                  {editingEjId ? 'Guardar Cambios' : 'Registrar Ejemplar'}
                </button>
                {editingEjId && (
                  <button
                    type="button"
                    className="btn btn-outline"
                    onClick={() => {
                      setEditingEjId(null);
                      setEjForm(EMPTY_EJEMPLAR);
                      setErroresEj([]);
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
              <h2 className="card-title">Ejemplares Físicos por Sede</h2>
            </div>
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Libro</th>
                    <th>Sede Propietaria</th>
                    <th>Ubicación Actual</th>
                    <th>Condición</th>
                    <th>Disponibilidad</th>
                    <th>Acción</th>
                  </tr>
                </thead>
                <tbody>
                  {data.ejemplares.map((ej) => {
                    const libro = maps.libroById.get(ej.libro_id);
                    const sedeProp = maps.sedeById.get(ej.sede_propietaria_id);
                    const sedeAct = ej.sede_actual_id
                      ? maps.sedeById.get(ej.sede_actual_id)
                      : null;
                    return (
                      <tr key={ej.id}>
                        <td>
                          <code>{ej.codigo}</code>
                        </td>
                        <td>
                          <strong>{libro?.titulo}</strong>
                        </td>
                        <td>
                          {sedeProp?.nombre}
                          {sedeProp && !sedeProp.activa && (
                            <div>
                              <StatusBadge status="BAJA" label="Sede Baja" />
                            </div>
                          )}
                        </td>
                        <td>
                          {sedeAct ? (
                            sedeAct.nombre
                          ) : (
                            <StatusBadge status="EN_TRANSITO" />
                          )}
                        </td>
                        <td>
                          <StatusBadge
                            status={esCondicionDanada(ej.condicion) ? 'Dañado' : 'LOCAL'}
                            label={ej.condicion}
                          />
                        </td>
                        <td>
                          <StatusBadge
                            status={ej.disponible ? 'DISPONIBLE' : 'NO_DISPONIBLE'}
                          />
                        </td>
                        <td>
                          <button
                            className="btn btn-outline btn-sm"
                            onClick={() => {
                              setEditingEjId(ej.id);
                              setEjForm({
                                codigo: ej.codigo,
                                libro_id: String(ej.libro_id),
                                sede_propietaria_id: String(ej.sede_propietaria_id),
                                condicion: ej.condicion,
                                disponible: ej.disponible,
                                activo: ej.activo,
                              });
                              setErroresEj([]);
                            }}
                          >
                            <Edit3 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
