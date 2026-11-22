import React, { useState } from 'react';
import { Search, ArrowLeftRight, BookmarkCheck } from 'lucide-react';
import { useBibliotecaController } from '../controllers/BibliotecaContext';
import { StatusBadge } from '../components/Common/StatusBadge';

export function DisponibilidadPage({ onQuickLoan, onQuickReserve }) {
  const { data, maps } = useBibliotecaController();
  const [query, setQuery] = useState('');
  const [sedeFiltro, setSedeFiltro] = useState('TODAS');
  const [estadoFiltro, setEstadoFiltro] = useState('TODOS');

  const resultados = data.ejemplares.filter((ej) => {
    const libro = maps.libroById.get(ej.libro_id);
    if (!libro) return false;

    const q = query.trim().toLowerCase();
    const matchTexto =
      !q ||
      libro.titulo.toLowerCase().includes(q) ||
      libro.autor.toLowerCase().includes(q) ||
      libro.isbn.toLowerCase().includes(q) ||
      ej.codigo.toLowerCase().includes(q);

    const sedeId = ej.sede_actual_id ?? ej.sede_propietaria_id;
    const matchSede =
      sedeFiltro === 'TODAS' ||
      (sedeFiltro === 'EN_TRANSITO'
        ? ej.sede_actual_id === null
        : Number(sedeFiltro) === sedeId);

    const matchEstado =
      estadoFiltro === 'TODOS' ||
      (estadoFiltro === 'DISPONIBLE' && ej.disponible && ej.activo) ||
      (estadoFiltro === 'NO_DISPONIBLE' && (!ej.disponible || !ej.activo));

    return matchTexto && matchSede && matchEstado;
  });

  return (
    <div className="card">
      <div className="card-header">
        <div>
          <h2 className="card-title">
            <Search size={18} /> Consulta de Disponibilidad en toda la Red
          </h2>
          <p className="card-subtitle">
            Filtre por título, autor, ISBN o código de ejemplar, sede actual y estado de disponibilidad.
          </p>
        </div>
      </div>

      <div className="search-bar" style={{ marginBottom: 18 }}>
        <input
          type="text"
          style={{ flex: '1 1 260px' }}
          placeholder="Buscar por título, autor, ISBN o código..."
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <select
          value={sedeFiltro}
          onChange={(e) => setSedeFiltro(e.target.value)}
        >
          <option value="TODAS">Todas las sedes</option>
          {data.sedes.map((s) => (
            <option key={s.id} value={s.id}>
              {s.nombre} {!s.activa ? '(Baja)' : ''}
            </option>
          ))}
          <option value="EN_TRANSITO">En Tránsito</option>
        </select>
        <select
          value={estadoFiltro}
          onChange={(e) => setEstadoFiltro(e.target.value)}
        >
          <option value="TODOS">Todos los estados</option>
          <option value="DISPONIBLE">Solo Disponibles</option>
          <option value="NO_DISPONIBLE">No Disponibles</option>
        </select>
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Título / Autor</th>
              <th>ISBN</th>
              <th>Sede Propietaria</th>
              <th>Ubicación Actual</th>
              <th>Condición</th>
              <th>Estado</th>
              <th>Acciones Rápidas</th>
            </tr>
          </thead>
          <tbody>
            {resultados.length === 0 ? (
              <tr>
                <td colSpan={8} className="empty-state">
                  No se encontraron ejemplares con los filtros aplicados.
                </td>
              </tr>
            ) : (
              resultados.map((ej) => {
                const libro = maps.libroById.get(ej.libro_id);
                const sedeProp = maps.sedeById.get(ej.sede_propietaria_id);
                const sedeAct = ej.sede_actual_id
                  ? maps.sedeById.get(ej.sede_actual_id)
                  : null;
                const sedeOperativa = sedeAct ? sedeAct.activa : false;

                return (
                  <tr key={ej.id}>
                    <td>
                      <code>{ej.codigo}</code>
                    </td>
                    <td>
                      <strong>{libro?.titulo}</strong>
                      <div className="muted">{libro?.autor}</div>
                    </td>
                    <td>
                      <code>{libro?.isbn}</code>
                    </td>
                    <td>{sedeProp?.nombre}</td>
                    <td>
                      {sedeAct ? (
                        <>
                          {sedeAct.nombre}
                          {!sedeAct.activa && (
                            <div>
                              <StatusBadge status="BAJA" label="Sede Baja" />
                            </div>
                          )}
                        </>
                      ) : (
                        <StatusBadge status="EN_TRANSITO" />
                      )}
                    </td>
                    <td className="muted">{ej.condicion}</td>
                    <td>
                      <StatusBadge
                        status={ej.disponible ? 'DISPONIBLE' : 'NO_DISPONIBLE'}
                      />
                    </td>
                    <td>
                      <div className="actions-row">
                        <button
                          className="btn btn-primary btn-sm"
                          disabled={!ej.disponible || !sedeOperativa}
                          onClick={() => onQuickLoan(ej.id)}
                          title={
                            !ej.disponible
                              ? 'Ejemplar no disponible'
                              : !sedeOperativa
                              ? 'Sede dada de baja o en tránsito'
                              : 'Iniciar préstamo'
                          }
                        >
                          <ArrowLeftRight size={13} /> Prestar
                        </button>
                        <button
                          className="btn btn-outline btn-sm"
                          onClick={() => onQuickReserve(libro.id)}
                        >
                          <BookmarkCheck size={13} /> Reservar
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
