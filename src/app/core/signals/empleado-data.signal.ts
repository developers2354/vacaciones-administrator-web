import { signal } from '@angular/core';
const STORAGE_KEY = 'empleado_data';

// Intenta recuperar los datos del localStorage al iniciar la aplicación
const initialData = (() => {
  const stored = localStorage.getItem(STORAGE_KEY);
  return stored ? JSON.parse(stored) : null;
})();

/**
 * Signal global para compartir la información del empleado entre componentes (Home, Navbar, etc.)
 * Evita múltiples consumos del mismo endpoint.
 */
export const empleadoDataSignal = signal<any>(initialData);

/**
 * Función para actualizar la información del empleado y persistir en storage
 */
export function setEmpleadoData(data: any): void {
  if (data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } else {
    localStorage.removeItem(STORAGE_KEY);
  }
  empleadoDataSignal.set(data);
}

