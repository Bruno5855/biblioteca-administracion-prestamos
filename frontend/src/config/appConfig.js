/**
 * Configuración global de la aplicación.
 * Permite alternar entre modo Mock/Fallback y la API REST del backend FastAPI.
 */
const envMockFlag = import.meta.env.VITE_USE_MOCK_DATA;

export const APP_CONFIG = {
  /**
   * Cuando es true, la capa de servicios opera sobre el almacenamiento local mock
   * precargado con datos realistas. Cuando es false, consume la API REST real.
   */
  USE_MOCK_DATA: envMockFlag === undefined ? true : envMockFlag !== 'false',
  API_BASE_URL: import.meta.env.VITE_API_BASE_URL || 'http://127.0.0.1:8000/api',
  MULTA_POR_DIA: 250, // Monto en pesos por día de atraso en devolución
  DIAS_PRESTAMO_LOCAL: 14,
  DIAS_PRESTAMO_INTERBIBLIOTECARIO: 21,
  STORAGE_KEY: 'redbiblio_mock_db_v1',
  OPERADOR_ACTUAL: {
    id: 1,
    nombre_usuario: 'admin_demo',
    activo: true,
  },
};
