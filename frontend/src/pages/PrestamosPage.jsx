import React, { useState } from 'react';
import { ArrowLeftRight, AlertCircle } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

const DIAS_VENCIMIENTO_PRESTAMO = 14;

function fechaVencimientoDesde(fecha) {
  const d = new Date(fecha);
  d.setDate(d.getDate() + DIAS_VENCIMIENTO_PRESTAMO);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function normalizarIsbn(isbn) {
  return String(isbn || '').replace(/[\s-]/g, '').toLowerCase();
}

function ejemplarDisponibleEnSede(ejemplar, sedeId) {
  return (
    ejemplar.activo &&
    ejemplar.disponible &&
    ejemplar.sede_actual_id === Number(sedeId)
  );
}

export function PrestamosPage({ prefillEjemplarId = null }) {
  const { data, maps, registrarPrestamo } = useBibliotecaController();

  const initialEj = prefillEjemplarId
    ? data.ejemplares.find((e) => e.id === prefillEjemplarId)
    : null;
  const initialOrigenId = initialEj
    ? String(initialEj.sede_actual_id ?? initialEj.sede_propietaria_id)
    : '1';
  const initialLibro = initialEj
    ? maps.libroById.get(initialEj.libro_id)
    : null;
  const initialEjemplarId =
    initialEj && ejemplarDisponibleEnSede(initialEj, initialOrigenId)
      ? String(initialEj.id)
      : '';

  const [form, setForm] = useState({
    tipo: 'INTERBIBLIOTECARIO',
    socio_id: '',
    origen_id: initialOrigenId,
    retiro_id: '2',
    isbn: initialLibro?.isbn || '',
    ejemplar_id: initialEjemplarId,
    generarRemito: true,
    numeroRemito: '',
  });
  const [errores, setErrores] = useState([]);
  const [soloActivos, setSoloActivos] = useState(false);

  const libroSeleccionado = data.libros.find(
    (libro) =>
      libro.activo &&
      normalizarIsbn(libro.isbn) === normalizarIsbn(form.isbn)
  );
  const ejemplaresDisponibles = libroSeleccionado
    ? data.ejemplares.filter(
        (ejemplar) =>
          ejemplar.libro_id === libroSeleccionado.id &&
          ejemplarDisponibleEnSede(ejemplar, form.origen_id)
      )
    : [];

  const handleTipoChange = (nuevoTipo) => {
    setForm((prev) => ({
      ...prev,
      tipo: nuevoTipo,
      retiro_id: nuevoTipo === 'LOCAL' ? prev.origen_id : prev.retiro_id,
      generarRemito: nuevoTipo === 'INTERBIBLIOTECARIO',
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const formConfirmado = {
      ...form,
      vence_fecha: fechaVencimientoDesde(new Date()),
    };
    const res = await registrarPrestamo(formConfirmado);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm((prev) => ({
      ...prev,
      isbn: '',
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
                    ejemplar_id: '',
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
            <label htmlFor="prestamo-isbn">Buscar libro por ISBN *</label>
            <input
              id="prestamo-isbn"
              type="search"
              list="prestamo-isbn-libros"
              placeholder="Ingresar ISBN"
              value={form.isbn}
              onChange={(e) =>
                setForm({ ...form, isbn: e.target.value, ejemplar_id: '' })
              }
            />
            <datalist id="prestamo-isbn-libros">
              {data.libros
                .filter((libro) => libro.activo && libro.isbn)
                .map((libro) => (
                  <option key={libro.id} value={libro.isbn}>
                    {libro.titulo}
                  </option>
                ))}
            </datalist>
            {libroSeleccionado && (
              <span className="muted">
                Libro: {libroSeleccionado.titulo}
              </span>
            )}
            {form.isbn.trim() && !libroSeleccionado && (
              <span className="muted">No se encontró un libro con ese ISBN.</span>
            )}
          </div>

          <div className="form-field">
            <label htmlFor="prestamo-ejemplar">Ejemplar disponible *</label>
            <select
              id="prestamo-ejemplar"
              value={form.ejemplar_id}
              disabled={!libroSeleccionado}
              onChange={(e) => setForm({ ...form, ejemplar_id: e.target.value })}
            >
              <option value="">-- Seleccionar ejemplar --</option>
              {ejemplaresDisponibles.map((ej) => (
                <option key={ej.id} value={ej.id}>
                  [{ej.codigo}] {libroSeleccionado.titulo}
                </option>
              ))}
            </select>
            <span className="muted">
              {!libroSeleccionado
                ? 'Ingresá el ISBN para buscar un libro.'
                : ejemplaresDisponibles.length === 0
                ? 'No hay ejemplares disponibles de este libro en la sede de origen.'
                : 'Solo se muestran ejemplares disponibles del libro buscado.'}
            </span>
          </div>

          <div className="form-field">
            <label>Fecha de Vencimiento</label>
            <span className="muted">
              Se calculará automáticamente a 14 días desde la confirmación del préstamo.
            </span>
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
                const ejemplarId = sol?.ejemplar_id ?? p.ejemplar_id;
                const ej = ejemplarId
                  ? maps.ejemplarById.get(ejemplarId)
                  : null;
                const libroId = sol?.libro_id ?? ej?.libro_id;
                const libro = libroId ? maps.libroById.get(libroId) : null;
                const socioId = sol?.socio_id ?? p.socio_id;
                const socio = socioId ? maps.socioById.get(socioId) : null;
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
                      <div className="muted">
                        Ejemplar: {ej?.codigo || (ejemplarId ? `#${ejemplarId}` : '—')}
                      </div>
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
