import { signal, WritableSignal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, tap, catchError, throwError } from 'rxjs';
import { MenuOptionModel } from '../models/menu.model';
import { getValue } from '../signals';

/**
 * Estado global de los menús usando signals
 * Mantiene el estado reactivo de los elementos de menú para navbar y sidebar
 */
const navbarMenuItems = signal<MenuOptionModel[]>([]);
const sidebarMenuItems = signal<MenuOptionModel[]>([]);

/**
 * Crea una instancia del servicio de menús con funcionalidad completa
 * Proporciona acceso a los signals de menú y métodos para cargar datos desde APIs
 * @param http - Cliente HTTP de Angular para realizar peticiones
 * @returns Objeto con signals readonly y métodos para gestionar menús
 */
export function createMenuService(http: HttpClient) {
  const navbarMenuApi = getValue<string>('navbarMenuApi');
  const sidebarMenuApi = getValue<string>('sidebarMenuApi');
  
  validateApiUrls(navbarMenuApi, sidebarMenuApi);
  
  return {
    /** Signal readonly con los elementos del menú de navegación */
    navbarMenuItems: navbarMenuItems.asReadonly(),
    /** Signal readonly con los elementos del menú lateral */
    sidebarMenuItems: sidebarMenuItems.asReadonly(),
    /**
     * Carga los elementos del menú de navegación desde la API
     * @param queryParams - Parámetros de consulta opcionales para la petición
     * @returns Observable con los elementos del menú cargados
     */
    fetchNavbarMenu: (queryParams?: {[key: string]: string}) =>
      fetchMenu(navbarMenuApi, navbarMenuItems, 'navbar', http, queryParams),
    /**
     * Carga los elementos del menú lateral desde la API
     * @param queryParams - Parámetros de consulta opcionales para la petición
     * @returns Observable con los elementos del menú cargados
     */
    fetchSidebarMenu: (queryParams?: {[key: string]: string}) =>
      fetchMenu(sidebarMenuApi, sidebarMenuItems, 'sidebar', http, queryParams)
  };
}

/**
 * Valida que las URLs de las APIs de menú estén configuradas correctamente
 * Registra errores en consola si alguna URL no está definida
 * @param navbarMenuApi - URL de la API del menú de navegación
 * @param sidebarMenuApi - URL de la API del menú lateral
 */
function validateApiUrls(navbarMenuApi: string | undefined, sidebarMenuApi: string | undefined): void {
  if (!navbarMenuApi) {
    console.error('Error: No se ha definido la URL de API Menu de navegación en la configuración');
  }
  if (!sidebarMenuApi) {
    console.error('Error: No se ha definido la URL de API Menu lateral en la configuración');
  }
}

/**
 * Realiza la petición HTTP para obtener elementos de menú desde una API
 * Actualiza automáticamente el signal correspondiente con los datos recibidos
 * @param apiUrl - URL de la API del menú
 * @param signalRef - Signal que se actualizará con los datos del menú
 * @param menuType - Tipo de menú para identificación en logs de error
 * @param http - Cliente HTTP de Angular
 * @param queryParams - Parámetros de consulta opcionales
 * @returns Observable con los elementos del menú o error si falla la petición
 */
function fetchMenu(
  apiUrl: string | undefined,
  signalRef: WritableSignal<MenuOptionModel[]>,
  menuType: string,
  http: HttpClient,
  queryParams?: {[key: string]: string}
): Observable<MenuOptionModel[]> {
  if (!apiUrl) {
    const error = `Error: No se ha definido la URL de API Menu ${menuType} en la configuración`;
    console.error(error);
    return throwError(() => new Error(error));
  }
  
  const params = queryParams ? new HttpParams({ fromObject: queryParams }) : undefined;
  
  return http.get<MenuOptionModel[]>(apiUrl, { params })
    .pipe(
      tap((menuItems: MenuOptionModel[]) => signalRef.set(menuItems)),
      catchError(err => {
        console.error(`Error fetching ${menuType} menu:`, err);
        return throwError(() => err);
      })
    );
}
