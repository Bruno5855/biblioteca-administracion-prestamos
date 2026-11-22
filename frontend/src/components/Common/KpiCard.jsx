import React from 'react';

export function KpiCard({ label, value, hint, icon: Icon, tone = 'primary' }) {
  return (
    <div className="kpi-card">
      <div>
        <div className="kpi-label">{label}</div>
        <div className="kpi-value">{value}</div>
        {hint && <div className="kpi-hint">{hint}</div>}
      </div>
      {Icon && (
        <div className={`kpi-icon ${tone}`}>
          <Icon size={20} />
        </div>
      )}
    </div>
  );
}
