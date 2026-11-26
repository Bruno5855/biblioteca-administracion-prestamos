import React, { useState } from 'react';
import { ArrowLeftRight, AlertCircle } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { PrestamoExpert } from '../domain/PrestamoExpert';
import { StatusBadge } from '../components/Common/StatusBadge';
import { FormErrors } from '../components/Common/FormErrors';

const DIAS_VENCIMIENTO_PRESTAMO = 14;
const MILISEGUNDOS_PLAZO_RETIRO = 24 * 60 * 60 * 1000;

function fechaVencimientoDesde(fecha) {
  const d = new Date(fecha);
  d.setDate(d.getDate() + DIAS_VENCIMIENTO_PRESTAMO);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function formatearFechaLimiteRetiro(fecha) {
  return new Intl.DateTimeFormat('es-AR', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  }).format(new Date(fecha));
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
  const {
    data,
    maps,
    registrarPrestamo,
    registrarSolicitudInterbibliotecaria,
    entregarSolicitudInterbibliotecaria,
  } = useBibliotecaController();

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
  });
  const [errores, setErrores] = useState([]);
  const [erroresEntrega, setErroresEntrega] = useState([]);
  const [entregandoId, setEntregandoId] = useState(null);
  const [soloActivos, setSoloActivos] = useState(false);

  const ejemplaresDisponiblesEnSedeOrigen = data.ejemplares.filter((ejemplar) =>
    ejemplarDisponibleEnSede(ejemplar, form.origen_id)
  );
  const librosDisponiblesEnSedeOrigen = data.libros.filter(
    (libro) =>
      libro.activo &&
      libro.isbn &&
      ejemplaresDisponiblesEnSedeOrigen.some(
        (ejemplar) => ejemplar.libro_id === libro.id
      )
  );
  const libroEnCatalogo = data.libros.find(
    (libro) =>
      libro.activo &&
      normalizarIsbn(libro.isbn) === normalizarIsbn(form.isbn)
  );
  const libroSeleccionado = librosDisponiblesEnSedeOrigen.find(
    (libro) => normalizarIsbn(libro.isbn) === normalizarIsbn(form.isbn)
  );
  const ejemplaresDisponibles = libroSeleccionado
    ? ejemplaresDisponiblesEnSedeOrigen.filter(
        (ejemplar) =>
          ejemplar.libro_id === libroSeleccionado.id
      )
    : [];

  const handleTipoChange = (nuevoTipo) => {
    setForm((prev) => ({
      ...prev,
      tipo: nuevoTipo,
      retiro_id: nuevoTipo === 'LOCAL' ? prev.origen_id : prev.retiro_id,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const res =
      form.tipo === 'LOCAL'
        ? await registrarPrestamo({
            ...form,
            vence_fecha: fechaVencimientoDesde(new Date()),
          })
        : await registrarSolicitudInterbibliotecaria(form);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm((prev) => ({
      ...prev,
      isbn: '',
      ejemplar_id: '',
    }));
  };

  const handleEntregarSolicitud = async (solicitud) => {
    setEntregandoId(solicitud.id);
    setErroresEntrega([]);
    const result = await entregarSolicitudInterbibliotecaria(solicitud);
    setEntregandoId(null);
    if (!result.ok) setErroresEntrega(result.errores);
  };

  const solicitudesInterbibliotecarias = data.solicitudes_prestamo.filter(
    (solicitud) =>
      solicitud.tipo === 'INTERBIBLIOTECARIO' &&
      !['ENTREGADA', 'CANCELADA'].includes(solicitud.estado)
  );
  const prestamosListado = data.prestamos.filter((p) =>
    soloActivos ? !p.fecha_devolucion : true
  );
  const mostrarRuta = prestamosListado.some((p) => {
    const solicitud = maps.solicitudById.get(p.solicitud_id);
    return solicitud?.tipo === 'INTERBIBLIOTECARIO';
  });

  return (
    <div className="grid-split">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <ArrowLeftRight size={18} />{' '}
              {form.tipo === 'LOCAL'
                ? 'Registrar Préstamo Local'
                : 'Solicitar Préstamo Interbibliotecario'}
            </h2>
            <p className="card-subtitle">
              {form.tipo === 'LOCAL'
                ? 'El préstamo se registra al confirmar, con vencimiento automático a 14 días.'
                : 'Registra la solicitud para trasladar un ejemplar de otra sede; el préstamo se crea al entregarlo.'}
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
              {librosDisponiblesEnSedeOrigen.map((libro) => (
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
              <span className="muted">
                {libroEnCatalogo
                  ? 'No hay ejemplares disponibles de este libro en la sede de origen.'
                  : 'No se encontró un libro con ese ISBN.'}
              </span>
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
              {libroSeleccionado
                ? 'Solo se muestran ejemplares disponibles del libro buscado.'
                : 'Ingresá un ISBN con ejemplares disponibles en la sede de origen.'}
            </span>
          </div>

          {form.tipo === 'LOCAL' && (
            <div className="form-field">
              <label>Fecha de Vencimiento</label>
              <span className="muted">
                Se calculará automáticamente a 14 días desde la confirmación.
              </span>
            </div>
          )}

          <button type="submit" className="btn btn-primary">
            {form.tipo === 'LOCAL'
              ? 'Confirmar Préstamo'
              : 'Registrar Solicitud Interbibliotecaria'}
          </button>
        </form>
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section className="card">
          <div className="card-header">
            <div>
              <h2 className="card-title">
                Solicitudes interbibliotecarias ({solicitudesInterbibliotecarias.length})
              </h2>
              <p className="card-subtitle">
                Una vez recibida, la solicitud puede retirarse hasta el día siguiente.
              </p>
            </div>
          </div>
          <FormErrors errores={erroresEntrega} />
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Solicitud</th>
                  <th>Libro / Ejemplar</th>
                  <th>Sede de origen</th>
                  <th>Sede de destino</th>
                  <th>Socio</th>
                  <th>Estado</th>
                  <th>Retirar hasta</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {solicitudesInterbibliotecarias.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="empty-state">
                      No hay solicitudes interbibliotecarias pendientes.
                    </td>
                  </tr>
                ) : solicitudesInterbibliotecarias.map((solicitud) => {
                  const libro = maps.libroById.get(solicitud.libro_id);
                  const ejemplar = maps.ejemplarById.get(solicitud.ejemplar_id);
                  const socio = maps.socioById.get(solicitud.socio_id);
                  const sedeOrigen = maps.sedeById.get(solicitud.origen_id);
                  const sedeDestino = maps.sedeById.get(solicitud.retiro_id);
                  const limite = solicitud.inicio_disponibilidad
                    ? new Date(solicitud.inicio_disponibilidad).getTime() +
                      MILISEGUNDOS_PLAZO_RETIRO
                    : null;
                  const vencida = limite !== null && Date.now() >= limite;

                  return (
                    <tr key={solicitud.id}>
                      <td>#{solicitud.id}</td>
                      <td>
                        <strong>{libro?.titulo || 'Libro'}</strong>
                        <div className="muted">
                          Ejemplar: {ejemplar?.codigo || '—'}
                        </div>
                      </td>
                      <td>{sedeOrigen?.nombre || '—'}</td>
                      <td>{sedeDestino?.nombre || '—'}</td>
                      <td>
                        {socio
                          ? `${socio.nombre} ${socio.apellido}`
                          : `Socio #${solicitud.socio_id}`}
                      </td>
                      <td><StatusBadge status={solicitud.estado} /></td>
                      <td>
                        {solicitud.estado === 'LISTA'
                          ? vencida
                            ? 'Plazo vencido'
                            : `Hasta el ${formatearFechaLimiteRetiro(limite)}`
                          : '—'}
                      </td>
                      <td>
                        {solicitud.estado === 'LISTA' && (
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={vencida || entregandoId === solicitud.id}
                            onClick={() => handleEntregarSolicitud(solicitud)}
                          >
                            {entregandoId === solicitud.id
                              ? 'Entregando…'
                              : 'Entregar ejemplar'}
                          </button>
                        )}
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
                {mostrarRuta && <th>Ruta (Origen → Retiro)</th>}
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
                const tipo =
                  sol?.tipo === 'DOMICILIO'
                    ? 'LOCAL'
                    : sol?.tipo || 'LOCAL';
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
                      <StatusBadge status={tipo} />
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
                    {mostrarRuta && (
                      <td className="muted">
                        {tipo === 'INTERBIBLIOTECARIO'
                          ? `${origen?.nombre || '—'} → ${retiro?.nombre || '—'}`
                          : '—'}
                      </td>
                    )}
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
                          <AlertCircle size={12} /> {dias} día(s) de atraso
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
    </div>
  );
}
