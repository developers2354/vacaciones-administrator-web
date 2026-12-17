import { signal, computed, effect, inject } from '@angular/core';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs/operators';
import { RouteWithLayout } from '../models/routing.model';

/**
 * Tipos de layout disponibles en la aplicación
 */
export type LayoutType = 'simple' | 'full';

/**
 * Signal interno para el estado del layout actual
 */
const _currentLayoutSignal = signal<LayoutType>('full');

/**
 * Signal público readonly del layout actual
 * @returns Signal de solo lectura con el tipo de layout activo
 */
export const currentLayoutSignal = _currentLayoutSignal.asReadonly();

/**
 * Selectores computados para el estado del layout
 * Proporciona signals derivados para consultas comunes del layout
 */
export const layoutSelectors = {
  /** Signal computado que indica si el layout actual es simple */
  isSimpleLayout: computed(() => _currentLayoutSignal() === 'simple'),
  /** Signal computado que indica si el layout actual es completo */
  isFullLayout: computed(() => _currentLayoutSignal() === 'full'),
  /** Signal computado que genera las clases CSS para el layout actual */
  layoutClasses: computed(() => `layout-${_currentLayoutSignal()}`)
};

/**
 * Acciones para modificar el estado del layout
 * Proporciona métodos para cambiar el layout de la aplicación
 */
export const layoutActions = {
  /**
   * Establece un layout específico
   * @param layout - Tipo de layout a establecer
   */
  setLayout: (layout: LayoutType) => _currentLayoutSignal.set(layout),
  /**
   * Alterna entre layout simple y completo
   */
  toggleLayout: () => {
    const current = _currentLayoutSignal();
    _currentLayoutSignal.set(current === 'simple' ? 'full' : 'simple');
  },
  /**
   * Restablece el layout al valor por defecto (full)
   */
  resetToDefault: () => _currentLayoutSignal.set('full')
};

/**
 * Configura el servicio de layout usando effects para manejo automático
 * Escucha los cambios de navegación y actualiza el layout según la configuración de la ruta
 * Implementa arquitectura Signal-First eliminando el uso de Observables y Subject
 */
export function setupLayoutService(): void {
  const router = inject(Router);

  // Effect para escuchar cambios de navegación
  effect(() => {
    const subscription = router.events.pipe(
      filter(event => event instanceof NavigationEnd)
    ).subscribe(() => {
      const route = getCurrentRoute(router);
      const data = route?.snapshot.data as RouteWithLayout;
      if (data?.layout) {
        layoutActions.setLayout(data.layout);
      }
    });

    // Cleanup automático cuando el effect se destruye
    return () => subscription.unsubscribe();
  });
}

/**
 * Obtiene la ruta activa más profunda del árbol de rutas
 * @param router - Instancia del Router de Angular
 * @returns La ruta activa más profunda
 */
function getCurrentRoute(router: Router) {
  let route = router.routerState.root;
  while (route.firstChild) {
    route = route.firstChild;
  }
  return route;
}

/**
 * Obtiene el tipo de layout actual
 * Función de conveniencia que mantiene compatibilidad con código existente
 * @returns El tipo de layout actualmente activo
 */
export function getCurrentLayout(): LayoutType {
  return _currentLayoutSignal();
}

/**
 * Establece un layout específico
 * Función de conveniencia que mantiene compatibilidad con código existente
 * @param layout - Tipo de layout a establecer
 */
export function setLayout(layout: LayoutType): void {
  layoutActions.setLayout(layout);
}
