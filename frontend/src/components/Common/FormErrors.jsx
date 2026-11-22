import React from 'react';
import { AlertTriangle } from 'lucide-react';

export function FormErrors({ errores }) {
  if (!errores || errores.length === 0) return null;
  return (
    <div className="alert-box error" role="alert">
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700 }}>
        <AlertTriangle size={16} />
        <span>Validación de negocio — revise los siguientes puntos:</span>
      </div>
      <ul>
        {errores.map((err, idx) => (
          <li key={idx}>{err}</li>
        ))}
      </ul>
    </div>
  );
}
