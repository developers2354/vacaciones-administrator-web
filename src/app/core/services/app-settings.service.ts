import { HttpClient } from '@angular/common/http';
import { tap, firstValueFrom } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AppSettings } from '../models/app-settings.model';
import { setAppSettings } from '../signals';

/**
 * Función unificada para cargar e inicializar la configuración de la aplicación
 * @param http - Instancia de HttpClient inyectada
 * @param configUrl - URL de configuración (opcional, usa environment.appConfig por defecto)
 * @returns Promise que se resuelve cuando la configuración ha sido cargada
 * @throws Error si no se puede cargar la configuración
 */
export async function initialize(http: HttpClient, configUrl?: string): Promise<boolean> {
  const url = configUrl || environment.appConfig;
  
  if (!url) {
    throw new Error('No se ha definido la URL de configuración en environment.appConfig');
  }
  
  try {
    const settings = await firstValueFrom(
      http.get<AppSettings>(url).pipe(
        tap(settings => {
          if (!settings) {
            throw new Error('La configuración recibida está vacía');
          }
          setAppSettings(settings);
        })
      )
    );
    
    if (!settings) {
      throw new Error('No se pudo cargar la configuración de la aplicación');
    }
    
    return true;
  } catch (error) {
    throw new Error(`Error al cargar la configuración: ${error instanceof Error ? error.message : 'Error desconocido'}`);
  }
}
