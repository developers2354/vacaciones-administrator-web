import { computed, signal } from '@angular/core';

/**
 * Estado global de carga de la aplicación
 * Controla el estado de carga y progreso en toda la aplicación
 */

// Estado privado (internal state)
const _isLoading = signal(false);
const _progress = signal(0);

// Selectores (selectors) - Versiones de solo lectura del estado
export const isLoading = _isLoading.asReadonly();
export const progress = _progress.asReadonly();

// Selectores computados (computed selectors)
export const isNotLoading = computed(() => !_isLoading());
export const isComplete = computed(() => _progress() >= 100);
export const isInProgress = computed(() => _isLoading() && _progress() < 100);

// Acciones (actions)
export function startLoading(): void {
  _isLoading.set(true);
  _progress.set(0);
}

export function stopLoading(): void {
  _isLoading.set(false);
  _progress.set(100);
}

export function setProgress(value: number): void {
  _progress.set(Math.min(Math.max(value, 0), 100));
  
  // Si el progreso llega al 100%, automáticamente detener el loading
  if (value >= 100) {
    _isLoading.set(false);
  }
}


/**
 * Ejecuta una función asíncrona con manejo automático del estado de carga
 * @param asyncFn - Función asíncrona a ejecutar
 * @returns Promise con el resultado de la función
 */
export async function withLoading<T>(asyncFn: () => Promise<T>): Promise<T> {
  try {
    startLoading();
    return await asyncFn();
  } finally {
    stopLoading();
  }
} 