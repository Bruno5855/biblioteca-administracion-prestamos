import React from 'react';
import { Check, XCircle } from 'lucide-react';
import {
  ESTADOS_REMITO,
  REMITO_PIPELINE,
  RemitoExpert,
} from '../../domain/RemitoExpert';

export function RemitoStepper({ estadoActual }) {
  if (estadoActual === ESTADOS_REMITO.CANCELADO) {
    return (
      <div className="alert-box error" style={{ flexDirection: 'row', alignItems: 'center' }}>
        <XCircle size={18} />
        <span>Este remito fue <strong>Cancelado</strong> y su circuito logístico finalizó.</span>
      </div>
    );
  }

  const currentIdx = RemitoExpert.obtenerIndicePaso(estadoActual);

  return (
    <div className="stepper" aria-label="Ciclo de vida del remito">
      {REMITO_PIPELINE.map((step, index) => {
        const isCompleted = index < currentIdx || estadoActual === ESTADOS_REMITO.RECIBIDO;
        const isCurrent = index === currentIdx && estadoActual !== ESTADOS_REMITO.RECIBIDO;
        const cls = isCompleted ? 'completed' : isCurrent ? 'current' : '';

        return (
          <div key={step.key} className={`stepper-step ${cls}`}>
            <div className="stepper-dot">
              {isCompleted ? <Check size={14} /> : index + 1}
            </div>
            <div className="stepper-label">{step.shortLabel}</div>
          </div>
        );
      })}
    </div>
  );
}
