import { isLoading, isNotLoading } from './load-tracker.signal';

/**
 * Utilidades para trabajar con el estado de carga
 */

/**
 * Verifica si la aplicación está cargando
 * @returns true si está cargando, false en caso contrario
 */
export function getLoadingState(): boolean {
  return isLoading();
}

/**
 * Verifica si la aplicación NO está cargando
 * @returns true si NO está cargando, false en caso contrario
 */
export function getNotLoadingState(): boolean {
  return isNotLoading();
}
