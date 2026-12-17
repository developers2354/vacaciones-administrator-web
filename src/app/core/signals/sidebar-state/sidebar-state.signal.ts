import { computed, signal } from '@angular/core';

/**
 * Estado del sidebar de la aplicación
 * Controla la apertura/cierre y selección de opciones del sidebar
 */

// Estado privado (internal state)
const _isSidebarOpen = signal(false);
const _selectedSidebarOption = signal<string | null>(null);

// Selectores (selectors) - Versiones de solo lectura del estado
export const isSidebarOpen = _isSidebarOpen.asReadonly();
export const selectedSidebarOption = _selectedSidebarOption.asReadonly();

// Selectores computados (computed selectors)
export const isSidebarClosed = computed(() => !_isSidebarOpen());
export const hasSelectedOption = computed(() => _selectedSidebarOption() !== null);

// Acciones (actions)
export function openSidebar(): void {
  _isSidebarOpen.set(true);
}

export function closeSidebar(): void {
  _isSidebarOpen.set(false);
}

export function toggleSidebar(): void {
  _isSidebarOpen.set(!_isSidebarOpen());
}

export function selectSidebarOption(option: string): void {
  _selectedSidebarOption.set(option);
}

export function clearSidebarSelection(): void {
  _selectedSidebarOption.set(null);
}
