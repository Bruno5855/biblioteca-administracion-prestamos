import React, { useState } from 'react';
import { Truck, PlusCircle, Clock, ArrowRight } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { RemitoExpert } from '../domain/RemitoExpert';
import { StatusBadge } from '../components/Common/StatusBadge';
import { RemitoStepper } from '../components/Common/RemitoStepper';
import { FormErrors } from '../components/Common/FormErrors';

export function RemitosPage() {
  const { data, maps, crearRemito, transicionarRemito } =
    useBibliotecaController();

  const [form, setForm] = useState({
    numero: `REM-${new Date().getFullYear()}-${String(data.remitos.length + 1).padStart(
      3,
      '0'
    )}`,
    origen_id: '1',
    destino_id: '2',
    solicitud_ids: [],
  });
  const [errores, setErrores] = useState([]);
  const [filtroEstado, setFiltroEstado] = useState('TODOS');

  // Solicitudes interbibliotecarias candidatas (de la ruta o disponibles)
  const solicitudesCandidatas = data.solicitudes_prestamo.filter(
    (s) =>
      s.tipo === 'INTERBIBLIOTECARIO' &&
      s.estado !== 'DEVUELTA' &&
      s.estado !== 'CANCELADA'
  );

  const toggleSolicitud = (id) => {
    setForm((prev) => {
      const exists = prev.solicitud_ids.includes(id);
      return {
        ...prev,
        solicitud_ids: exists
          ? prev.solicitud_ids.filter((sid) => sid !== id)
          : [...prev.solicitud_ids, id],
      };
    });
  };

  const handleCrearRemito = async (e) => {
    e.preventDefault();
    const res = await crearRemito(form);
    if (!res.ok) {
      setErrores(res.errores);
      return;
    }
    setErrores([]);
    setForm({
      numero: `REM-${new Date().getFullYear()}-${String(data.remitos.length + 2).padStart(
        3,
        '0'
      )}`,
      origen_id: '1',
      destino_id: '2',
      solicitud_ids: [],
    });
  };

  const remitosFiltrados = data.remitos.filter((r) =>
    filtroEstado === 'TODOS' ? true : r.estado_actual === filtroEstado
  );

  return (
    <div className="grid-split">
      <section className="card">
        <div className="card-header">
          <div>
            <h2 className="card-title">
              <PlusCircle size={18} /> Emitir Nuevo Remito
            </h2>
            <p className="card-subtitle">
              Asigne un número de remito y vincule solicitudes interbibliotecarias.
            </p>
          </div>
        </div>

        <form className="form-stack" onSubmit={handleCrearRemito}>
          <FormErrors errores={errores} />

          <div className="form-field">
            <label>Número de Remito *</label>
            <input
              type="text"
              placeholder="Ej. REM-2026-005"
              value={form.numero}
              onChange={(e) => setForm({ ...form, numero: e.target.value })}
            />
          </div>

          <div className="form-grid">
            <div className="form-field">
              <label>Sede Origen *</label>
              <select
                value={form.origen_id}
                onChange={(e) => setForm({ ...form, origen_id: e.target.value })}
              >
                {data.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} {!s.activa ? '⛔ BAJA' : ''}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label>Sede Destino *</label>
              <select
                value={form.destino_id}
                onChange={(e) => setForm({ ...form, destino_id: e.target.value })}
              >
                {data.sedes.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.nombre} {!s.activa ? '⛔ BAJA' : ''}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="form-field">
            <label>Solicitudes Interbibliotecarias a Incluir *</label>
            <div
              style={{
                border: '1px solid #e2e8f0',
                borderRadius: 8,
                padding: 10,
                maxHeight: 200,
                overflowY: 'auto',
                display: 'flex',
                flexDirection: 'column',
                gap: 8,
              }}
            >
              {solicitudesCandidatas.length === 0 ? (
                <span className="muted">
                  No hay solicitudes interbibliotecarias activas.
                </span>
              ) : (
                solicitudesCandidatas.map((sol) => {
                  const libro = maps.libroById.get(sol.libro_id);
                  const ej = maps.ejemplarById.get(sol.ejemplar_id);
                  return (
                    <label key={sol.id} className="checkbox-row">
                      <input
                        type="checkbox"
                        checked={form.solicitud_ids.includes(sol.id)}
                        onChange={() => toggleSolicitud(sol.id)}
                      />
                      <span>
                        <strong>Sol. #{sol.id}</strong> — {libro?.titulo} (
                        {ej?.codigo || 'Sin ej.'})
                      </span>
                    </label>
                  );
                })
              )}
            </div>
          </div>

          <button type="submit" className="btn btn-primary">
            Generar Remito
          </button>
        </form>
      </section>

      <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
        <section className="card">
          <div className="card-header" style={{ marginBottom: 0 }}>
            <div>
              <h2 className="card-title">
                <Truck size={18} /> Trazabilidad Logística de Remitos (
                {remitosFiltrados.length})
              </h2>
              <p className="card-subtitle">
                Ciclo de vida controlado por <code>RemitoExpert</code> (Patrón State del backend) + notificaciones vía Observer.
              </p>
            </div>
            <div className="search-bar">
              <select
                value={filtroEstado}
                onChange={(e) => setFiltroEstado(e.target.value)}
              >
                <option value="TODOS">Todos los estados</option>
                <option value="Creado">Creado</option>
                <option value="Empaquetado">Empaquetado</option>
                <option value="EnTransito">En Tránsito</option>
                <option value="Recibido">Recibido</option>
                <option value="Cancelado">Cancelado</option>
              </select>
            </div>
          </div>
        </section>

        {remitosFiltrados.map((remito) => {
          const origen = maps.sedeById.get(remito.origen_id);
          const destino = maps.sedeById.get(remito.destino_id);
          const transiciones = RemitoExpert.obtenerTransicionesDisponibles(
            remito.estado_actual
          );
          const horasTransito = RemitoExpert.calcularHorasTransito(remito);

          return (
            <section key={remito.id} className="card">
              <div className="card-header">
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <h3 style={{ fontSize: '1.05rem', fontWeight: 700 }}>
                      {remito.numero}
                    </h3>
                    <StatusBadge status={remito.estado_actual} />
                    {horasTransito !== null && (
                      <span className="badge badge-neutral">
                        <Clock size={12} /> Tránsito: {horasTransito} h
                      </span>
                    )}
                  </div>
                  <div
                    className="muted"
                    style={{ display: 'flex', alignItems: 'center', gap: 6, marginTop: 4 }}
                  >
                    <strong>{origen?.nombre}</strong>
                    <ArrowRight size={14} />
                    <strong>{destino?.nombre}</strong>
                    <span>• {remito.detalles.length} ítem(s)</span>
                  </div>
                </div>

                <div className="actions-row">
                  {transiciones.map((tr) => (
                    <button
                      key={tr.accion}
                      className={`btn btn-sm btn-${tr.variant}`}
                      onClick={() => transicionarRemito(remito, tr.accion)}
                    >
                      {tr.label}
                    </button>
                  ))}
                </div>
              </div>

              <RemitoStepper estadoActual={remito.estado_actual} />

              {/* Detalles incluidos */}
              <div style={{ marginTop: 12 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569', marginBottom: 6 }}>
                  EJEMPLARES INCLUIDOS EN EL ENVÍO
                </div>
                <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                  {remito.detalles.map((det) => {
                    const sol = maps.solicitudById.get(det.solicitud_id);
                    const libro = sol ? maps.libroById.get(sol.libro_id) : null;
                    const ej = sol?.ejemplar_id
                      ? maps.ejemplarById.get(sol.ejemplar_id)
                      : null;
                    return (
                      <span key={det.id} className="badge badge-neutral">
                        {ej?.codigo || `Sol #${det.solicitud_id}`} —{' '}
                        {libro?.titulo || 'Material'}
                      </span>
                    );
                  })}
                </div>
              </div>

              {/* Historial de trazabilidad (cambios_estado) */}
              <div style={{ marginTop: 14 }}>
                <div style={{ fontSize: '0.78rem', fontWeight: 700, color: '#475569' }}>
                  TRAZABILIDAD COMPLETA DE ESTADOS
                </div>
                <div className="timeline">
                  {(remito.cambios_estado || []).map((c) => {
                    const user = maps.usuarioById.get(c.usuario_id);
                    return (
                      <div key={c.id} className="timeline-item">
                        <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                          <StatusBadge status={c.estado} />
                          <span className="muted">
                            Inicio: {new Date(c.fecha_hora_inicio).toLocaleString('es-AR')}
                          </span>
                          {c.fecha_hora_fin && (
                            <span className="muted">
                              → Fin: {new Date(c.fecha_hora_fin).toLocaleString('es-AR')}
                            </span>
                          )}
                          <span className="muted">
                            (Op: {user?.nombre_usuario || `#${c.usuario_id}`})
                          </span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </section>
          );
        })}
      </div>
    </div>
  );
}
