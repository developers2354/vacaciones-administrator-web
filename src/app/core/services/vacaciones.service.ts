import { Injectable, inject, effect } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, throwError, of } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { msalProfileSignal } from '../signals/user-profile/user-profile.signal';
import { empleadoDataSignal, setEmpleadoData } from '../signals/empleado-data.signal';
import { isLider, isSuplente, setRole } from '../signals/menu-role.signal';
import { PrimaVacacionalService } from './primavacacional.service';
import { marcarPerfilConsultado } from '../signals/portal-access.signal';

/**
 * Servicio para la gestión de trámites y consultas de vacaciones
 * Consume endpoints desde Postman Mock o API real según configuración
 */
@Injectable({
  providedIn: 'root'
})
export class VacacionesService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private primaVacacionalService = inject(PrimaVacacionalService);
  private readonly apiUri = environment.ApiRouts.apiUri;

  /** Numero de empleado cuya carga esta en curso (evita llamadas duplicadas). */
  private empleadoEnCarga: string | null = null;
  /** Numero de empleado para el que ya se consulto la prima en esta carga de la app. */
  private primaConsultadaPara: string | null = null;
  /** Numero de empleado cuyo perfil ya se consultó en esta carga de la app. */
  private perfilConsultadoPara: string | null = null;

  /**
   * Inicializa la carga global del empleado basándose en el perfil de MSAL.
   * Se debe llamar una sola vez desde el componente raíz (app.ts) para centralizar el estado.
   */
  public inicializarDatosEmpleado(): void {
    // Effect dedicado a derivar el rol a partir de los datos del empleado.
    // Se ejecuta tanto en el primer login (datos del fetch) como al recargar
    // (datos restaurados desde localStorage), evitando que el rol quede en su
    // valor por defecto cuando empleadoData ya existe pero no se vuelve a buscar.
    effect(() => {
      if (!empleadoDataSignal()) return;
      setRole(isLider() || isSuplente() ? 'admin' : 'collab');
    });

    // Carga del empleado: una vez por carga de la app y por usuario de sesión.
    // Mientras llega, se muestran los datos guardados en localStorage; la respuesta
    // trae roles[] y permisos[] vigentes (el portal admin espera esta consulta).
    effect(() => {
      const profile = msalProfileSignal();
      if (!profile?.employeeId) return;

      const employeeId = String(profile.employeeId);
      if (this.perfilConsultadoPara === employeeId || this.empleadoEnCarga === employeeId) return;

      console.log('[VacacionesService] Perfil detectado, cargando datos de empleado...');
      this.empleadoEnCarga = employeeId;

      this.getEmpleado(employeeId).subscribe({
        next: (response) => {
          this.empleadoEnCarga = null;
          this.perfilConsultadoPara = employeeId;
          const empleado = response.data?.response ?? response.data ?? response;
          if (!empleado?.personId) {
            marcarPerfilConsultado(false);
            return;
          }

          // numEmpleadoSesion conserva el numero con el que se autentico el
          // usuario, porque es el que espera el API de prima vacacional y no
          // se puede derivar del resto de la respuesta de getEmpleado.
          const data: any = { ...empleado, numEmpleadoSesion: employeeId };
          data.mail = profile.mail ?? data.mail;

          // El rol se deriva automáticamente vía el effect sobre empleadoData.
          // La prima se consulta una vez por carga en su propio effect; aquí se
          // conserva la fecha que ya se tenga para no volver a pedirla.
          const actual: any = empleadoDataSignal();
          if (actual?.numEmpleadoSesion === employeeId && 'fechaPrimaVacacional' in actual) {
            data.fechaPrimaVacacional = actual.fechaPrimaVacacional;
          }
          setEmpleadoData(data);
          marcarPerfilConsultado(true);

          // Solo desde la landing: durante un enlace directo la URL sigue en '/' mientras el
          // guard espera este perfil, y redirigir aquí cancelaría esa navegación.
          if (this.router.url.includes('landing')) {
            this.router.navigate(['/home']);
          }
        },
        error: (err) => {
          this.empleadoEnCarga = null;
          this.perfilConsultadoPara = employeeId;
          // Falla cerrado: sin perfil vigente no hay permisos de portal.
          marcarPerfilConsultado(false);
          console.error('[VacacionesService] Error al inicializar empleado:', err);
        }
      });
    });

    // Prima vacacional (solo consulta, opcion 1). Va en un effect aparte para
    // que se consulte en cada carga de la app, aunque los datos del empleado
    // vengan de localStorage; antes solo se pedia en el primer login.
    effect(() => {
      const profile = msalProfileSignal();
      const data = empleadoDataSignal();
      if (!profile?.employeeId || !data?.personId) return;

      const employeeId = String(profile.employeeId);
      if (String(data.numEmpleadoSesion ?? employeeId) !== employeeId) return;
      if (this.primaConsultadaPara === employeeId) return;
      this.primaConsultadaPara = employeeId;

      this.primaVacacionalService.getPrimaVacacional(employeeId).pipe(
        catchError((err) => {
          console.error('[VacacionesService] Error al consultar prima vacacional:', err);
          return of(null);
        })
      ).subscribe((prima) => {
        const actual = empleadoDataSignal();
        if (!actual) return;
        setEmpleadoData({
          ...actual,
          numEmpleadoSesion: employeeId,
          fechaPrimaVacacional: prima?.data?.response?.fec_primavacacional ?? null
        });
      });
    });
  }



  /**
   * Obtiene la información detallada de un empleado
   * @param employeeId - Número de empleado
   */
  public getEmpleado(employeeId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUri}/employee/${employeeId}?includePhoto=true`).pipe(
      catchError(this._handleError)
    );
  }
  /**
   * Obtiene las notificaciones del usuario de la sesión (el backend lo identifica por el token)
   */
  public getNotificaciones(): Observable<any> {
    return this.http.get<any>(`${this.apiUri}/notifications`).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Marca como leídas las notificaciones del usuario de la sesión: todas, o solo la indicada
   * @param id - Id de una notificación (opcional; sin id se marcan todas)
   */
  public markNotificationsRead(id?: number | string): Observable<any> {
    const query = id == null ? '' : `?id=${encodeURIComponent(String(id))}`;
    return this.http.patch<any>(`${this.apiUri}/notifications/read${query}`, {}).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Obtiene el catálogo de tipos de ausencia/vacaciones con sus días disponibles
   * @param personId Identificador de la persona
   * @param assignmentId Identificador de la asignación
   * @param legalEntityId Identificador de la entidad legal
   */
  public getTiposVacaciones(personId: string, assignmentId: string, legalEntityId: string): Observable<any> {
    const url = `${this.apiUri}/vacations/types?personId=${personId}&assignmentId=${assignmentId}&legalEntityId=${legalEntityId}`;
    return this.http.get<any>(url).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Obtiene el historial de ausencias (vacaciones agendadas) del colaborador
   * @param personId Identificador del colaborador
   */
  public getScheduleVacations(personId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUri}/vacations/schedule?personId=${personId}`).pipe(
      catchError(this._handleError)
    );
  }

  public getVacationSummary(params: {
    personId: string;
    assignmentId: string;
    legalEntityId: string;
    managerId: string;
    role?: string;
  }): Observable<any> {
    const { personId, assignmentId, legalEntityId, managerId, role = 'MANAGER' } = params;
    const url = `${this.apiUri}/employee/vacations/summary?personId=${personId}&assignmentId=${assignmentId}&legalEntityId=${legalEntityId}&role=${role}&managerId=${managerId}`;
    return this.http.get<any>(url).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Obtiene el detalle de días de una ausencia específica
   * @param absenceId Identificador único de la ausencia
   * @param personId Identificador de la persona
   */
  public getVacationDetails(absenceId: string, personId: string): Observable<any> {
    const url = `${this.apiUri}/vacations/details?absenceId=${absenceId}&personId=${personId}&limit=10&offset=0`;
    return this.http.get<any>(url).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Guarda un nuevo registro de vacaciones
   * @param payload Objeto con los datos del empleado, tipo de ausencia y fechas
   */
  public saveVacations(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUri}/vacations`, payload).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Elimina una fecha de vacaciones agendada
   * @param absenceId Identificador único de la ausencia
   */
  public deleteVacation(absenceId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUri}/vacations/${absenceId}`).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Cancela una ausencia agendada del usuario de la sesión
   * @param absenceId idu_folio de la ausencia
   */
  public cancelVacation(absenceId: string): Observable<any> {
    return this.http.post<any>(`${this.apiUri}/vacations/cancel`, { absenceId }).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Actualiza las fechas de una ausencia ya agendada
   * @param payload Objeto con absenceId y el nuevo arreglo de fechas
   */
  public updateVacation(payload: any): Observable<any> {
    return this.http.patch<any>(`${this.apiUri}/vacations`, payload).pipe(
      catchError(this._handleError)
    );
  }

  public getDirectReports(personId: string, assignmentId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUri}/employee/direct-reports?personId=${personId}&assignmentId=${assignmentId}`).pipe(
      catchError(this._handleError)
    );
  }









  /**
   * Manejo centralizado de errores de API.
   * Re-lanza el error original; el detalle técnico se registra en el interceptor
   * y el mensaje limpio para el usuario se resuelve en los componentes.
   */
  private _handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
