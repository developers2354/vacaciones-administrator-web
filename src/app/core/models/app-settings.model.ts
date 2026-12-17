/**
 * Interfaz que define la estructura de configuración de la aplicación
 * Permite extender fácilmente con nuevas propiedades según las necesidades de cada proyecto
 */
export interface AppSettings {
  haveMenu: boolean;
  navbarMenuApi: string;
  sidebarMenuApi: string;
  webApiBaseUrl: string;
  navbarStyle: string;
  companyName: string;
  appName: string;
  appLogo: string;
  footerTitle: string;
  [key: string]: any;
}