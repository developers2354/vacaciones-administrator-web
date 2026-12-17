/**
 * Metadatos de ruta que incluye información de layout
 */
export interface RouteWithLayout {
  /**
   * Tipo de layout a utilizar para esta ruta
   */
  layout?: 'simple' | 'full';
  /**
   * Reporte que muestra la pantalla compartida de Reportes (general | terminations)
   */
  kind?: 'general' | 'terminations';
}

/**
 * Ruta completa con configuración de layout
 */
export interface FullRouteWithLayout {
  /**
   * Ruta de la página
   */
  path: string;
  
  /**
   * Componente a cargar
   */
  loadComponent: () => Promise<any>;
  
  /**
   * Tipo de layout a usar
   */
  data?: RouteWithLayout;
  
  /**
   * Guards de la ruta
   */
  canActivate?: any[];
  
  /**
   * Título de la página
   */
  title?: string;
}