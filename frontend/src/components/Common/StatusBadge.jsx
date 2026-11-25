import React from 'react';

const VARIANT_MAP = {
  ACTIVA: 'badge-success',
  ACTIVO: 'badge-success',
  DISPONIBLE: 'badge-success',
  HABILITADO: 'badge-success',
  Recibido: 'badge-success',
  CUMPLIDA: 'badge-success',
  DEVUELTO: 'badge-neutral',
  DEVUELTA: 'badge-neutral',

  Creado: 'badge-neutral',
  Empaquetado: 'badge-info',
  EnTransito: 'badge-primary',
  EN_TRANSITO: 'badge-primary',
  INTERBIBLIOTECARIO: 'badge-primary',
  LOCAL: 'badge-info',
  APROBADA: 'badge-info',
  ENTREGADA: 'badge-info',
  LISTA_RETIRO: 'badge-success',
  LISTA: 'badge-success',
  ACTIVA: 'badge-neutral',
  ATENDIDA: 'badge-success',
  CUMPLIDA: 'badge-success',

  POR_VENCER: 'badge-warning',
  NO_DISPONIBLE: 'badge-warning',
  BAJA: 'badge-danger',
  INHABILITADO: 'badge-danger',
  VENCIDO: 'badge-danger',
  Cancelado: 'badge-danger',
  CANCELADA: 'badge-danger',
  Dañado: 'badge-danger',
};

const LABEL_MAP = {
  EnTransito: 'En Tránsito',
  EN_TRANSITO: 'En Tránsito',
  POR_VENCER: 'Por Vencer',
  NO_DISPONIBLE: 'No Disponible',
  LISTA_RETIRO: 'Lista p/ Retiro',
  DOMICILIO: 'LOCAL',
  LOCAL: 'LOCAL',
};

export function StatusBadge({ status, label }) {
  const cls = VARIANT_MAP[status] || 'badge-neutral';
  const text = label || LABEL_MAP[status] || status;
  return <span className={`badge ${cls}`}>{text}</span>;
}
