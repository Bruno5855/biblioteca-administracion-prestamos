export const APP_CONFIG = {
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  MULTA_POR_DIA: 250, // Monto en pesos por día de atraso en devolución
  DIAS_PRESTAMO_LOCAL: 14,
  DIAS_PRESTAMO_INTERBIBLIOTECARIO: 21,
  OPERADOR_ID: 1,
};
