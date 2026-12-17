import { 
  isSidebarOpen, 
  isSidebarClosed, 
  selectedSidebarOption, 
  hasSelectedOption 
} from './sidebar-state.signal';

/**
 * Utilidades para trabajar con el estado del sidebar
 */

/**
 * Obtiene el estado actual del sidebar
 * @returns true si está abierto, false si está cerrado
 */
export function getSidebarState(): boolean {
  return isSidebarOpen();
}

/**
 * Obtiene la opción seleccionada actualmente
 * @returns La opción seleccionada o null si no hay selección
 */
export function getSelectedOption(): string | null {
  return selectedSidebarOption();
}
