import { inject, Injector } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';
import { UserApi } from '../models/user-api.model';
import { appSettings } from '../../core/signals';

/**
 * Servicio de API para obtención de datos de empleados
 */

/**
 * Obtiene datos de usuario desde API local por número de empleado
 * @param employeeId Número de empleado para filtrar
 * @param injector Injector opcional para contextos fuera de DI
 * @returns Observable con datos del usuario o undefined si no existe
 */
export function getUserByEmployeeId(employeeId: string | number, injector?: Injector): Observable<UserApi | undefined> {
  const http = injector ? injector.get(HttpClient) : inject(HttpClient);
  const settings = appSettings();

  if (!settings?.webApiBaseUrl) {
    console.error('[UserApiService] webApiBaseUrl no configurado en appSettings');
    return of(undefined);
  }

  // Convertir employeeId a número si es string
  const numericEmployeeId = typeof employeeId === 'string' ? parseInt(employeeId, 10) : employeeId;

  if (isNaN(numericEmployeeId)) {
    console.warn(`[UserApiService] ID de empleado inválido: ${employeeId}`);
    return of(undefined);
  }

  return http.get<UserApi[]>(`${settings.webApiBaseUrl}/users.json`).pipe(
    catchError(error => {
      console.error(`[UserApiService] Error al obtener datos del usuario:`, error);
      return of([]);
    }),
    map((users: UserApi[]) => {
      const user = users.find(u => u.numeroempleado === numericEmployeeId);
      if (!user) {
        console.warn(`[UserApiService] Usuario no encontrado con employeeId: ${numericEmployeeId}`);
      }
      return user;
    })
  );
}