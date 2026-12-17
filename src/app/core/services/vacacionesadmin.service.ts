import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpHeaders, HttpParams } from '@angular/common/http';
import { Observable, from, of, throwError } from 'rxjs';
import { catchError, map, mergeMap, shareReplay, switchMap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { CatalogItem } from '../models/catalog.model';
import { ExportFormat, ReportKind, ReportPage } from '../models/report.model';
import { EscalatedRequest, FeatureFlag, GuidelinesMetadata, PortalPermissionInput, PortalPermissionRecord, PortalWorkerLookup } from '../models/portal.model';
import { TeamKpis } from '../models/team-kpis.model';

@Injectable({
  providedIn: 'root'
})
export class VacacionesAdminService {
  private http = inject(HttpClient);
  private readonly apiUri = environment.ApiRouts.apiUri;

  /**
   * Obtiene los departamentos/centros asignados al gerente
   */
  public getDepartments(personId: string, assignmentId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUri}/employee/departments?personId=${personId}&assignmentId=${assignmentId}`).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Busca empleados por nombre o número de empleado, opcionalmente filtrados por departamento.
   * @param params Objeto con personNumber, displayName, departmentId, personId, assignmentId, limit, offset
   */
  public searchWorkers(params: any): Observable<any> {
    let url = `${this.apiUri}/workers/search?personId=${params.personId}&assignmentId=${params.assignmentId}`;
    
    if (params.personNumber) url += `&personNumber=${params.personNumber}`;
    if (params.displayName) url += `&displayName=${params.displayName}`;
    if (params.departmentId && params.departmentId.toString() !== '-1') url += `&departmentId=${params.departmentId}`;
    if (params.limit) url += `&limit=${params.limit}`;
    if (params.offset) url += `&offset=${params.offset}`;

    return this.http.get<any>(url).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Registra una nueva suplencia temporal
   * @param payload Objeto con numEmpleado, personId, nombrePersona, fechaAlta, fechaFin, assignmentIdGerente, puesto
   *                (el gerente es el usuario de la sesión; lo fija el backend)
   */
  public saveSubstitute(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUri}/employee/substitutes`, payload).pipe(
      catchError(this._handleError)
    );
  }

  public getSubstitutesManager(personIdGerente: string): Observable<any> {
    return this.http.get<any>(`${this.apiUri}/employee/substitutes/manager/${personIdGerente}?page=1&size=100`).pipe(
      catchError(this._handleError)
    );
  }

  public deleteSubstitute(id: number | string): Observable<any> {
    return this.http.delete<any>(`${this.apiUri}/employee/substitutes/${id}`).pipe(
      catchError(this._handleError)
    );
  }

  public patchSubstitute(id: number | string, payload: { fechaFin: string }): Observable<any> {
    return this.http.patch<any>(`${this.apiUri}/employee/substitutes/${id}`, payload).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Obtiene el catálogo de motivos para agregar días de vacaciones
   */
  public getCatalogReasons(): Observable<any> {
    return this.http.get<any>(`${this.apiUri}/catalog/reasons`).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Catálogo de empresas (Oracle legalEmployersLov, MX) para el combo Empresa de Reportes.
   * Devuelve [{ id, name }] ya desenvuelto de la respuesta `wrap` del XAPI.
   */
  public getLegalEmployers(): Observable<CatalogItem[]> {
    return this.http.get<any>(`${this.apiUri}/catalog/legal-employers`).pipe(
      map(res => this._unwrapCatalog(res)),
      catchError(this._handleError)
    );
  }

  /**
   * Catálogo de direcciones para el combo Dirección de Reportes.
   * @param companyId OrganizationId de la empresa seleccionada (reservado para la cascada)
   */
  public getDirections(companyId?: string): Observable<CatalogItem[]> {
    let params = new HttpParams();
    if (companyId) params = params.set('companyId', companyId);
    return this.http.get<any>(`${this.apiUri}/catalog/directions`, { params }).pipe(
      map(res => this._unwrapCatalog(res)),
      catchError(this._handleError)
    );
  }

  /**
   * Catálogo de departamentos para el combo Departamento de Reportes.
   * @param companyId OrganizationId de la empresa seleccionada (reservado para la cascada)
   * @param directionId OrganizationId de la dirección seleccionada (reservado para la cascada)
   */
  public getCatalogDepartments(companyId?: string, directionId?: string): Observable<CatalogItem[]> {
    let params = new HttpParams();
    if (companyId) params = params.set('companyId', companyId);
    if (directionId) params = params.set('directionId', directionId);
    return this.http.get<any>(`${this.apiUri}/catalog/departments`, { params }).pipe(
      map(res => this._unwrapCatalog(res)),
      catchError(this._handleError)
    );
  }

  private _unwrapCatalog(res: any): CatalogItem[] {
    const catalogo = res?.data?.response?.catalogo;
    return Array.isArray(catalogo) ? catalogo : [];
  }

  /**
   * Página de un reporte BI Publisher.
   * @param kind 'general' (18 columnas, requiere date) o 'terminations' (bajas)
   * @param filters Filtros del reporte; los vacíos no se envían
   */
  public getReport(kind: ReportKind, filters: Record<string, string | number | null | undefined>): Observable<ReportPage> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(filters)) {
      if (value !== null && value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return this.http.get<any>(`${this.apiUri}/reports/${kind}`, { params }).pipe(
      map(res => {
        const r = res?.data?.response ?? {};
        return {
          rows: Array.isArray(r.reporte) ? r.reporte : [],
          limit: Number(r.limit ?? 0),
          offset: Number(r.offset ?? 0),
          hasMore: r.hasMore === true
        } as ReportPage;
      }),
      catchError(this._handleError)
    );
  }

  /**
   * Descarga el reporte completo como archivo (sin paginar). El backend arma el archivo
   * a partir del Data CSV de BI Publisher, con encabezados legibles.
   * Los errores llegan como Blob: se convierten a JSON para que getUserMessage los lea igual.
   * @param kind 'general' o 'terminations'
   * @param filters Filtros del reporte; los vacíos no se envían
   * @param format 'csv' o 'xlsx' (Excel)
   */
  public exportReport(
    kind: ReportKind,
    filters: Record<string, string | number | null | undefined>,
    format: ExportFormat = 'csv'
  ): Observable<Blob> {
    let params = new HttpParams().set('format', format);
    for (const [key, value] of Object.entries(filters)) {
      if (value !== null && value !== undefined && value !== '') params = params.set(key, String(value));
    }
    return this.http.get(`${this.apiUri}/reports/${kind}/export`, { params, responseType: 'blob' }).pipe(
      catchError(this._blobErrorToJson)
    );
  }

  /**
   * Con responseType 'blob' el cuerpo de error también llega como Blob: se convierte a
   * JSON para que getUserMessage / getPortalErrorMessage lo lean igual que los demás.
   */
  private _blobErrorToJson = (error: HttpErrorResponse): Observable<never> => {
    if (!(error.error instanceof Blob)) return throwError(() => error);
    return from(error.error.text()).pipe(
      switchMap(text => {
        let body: unknown = text;
        try { body = JSON.parse(text); } catch { /* cuerpo no JSON: se deja como texto */ }
        return throwError(() => new HttpErrorResponse({
          error: body, headers: error.headers, status: error.status,
          statusText: error.statusText, url: error.url ?? undefined
        }));
      })
    );
  };

  // ── Lineamientos (RF12-14): PDF único, versionado con If-Match ──

  /** Datos del documento vigente; existe=false si aún no se ha subido. */
  public getGuidelinesMetadata(): Observable<GuidelinesMetadata> {
    return this.http.get<any>(`${this.apiUri}/guidelines/metadata`).pipe(
      map(res => (res?.data?.response?.documento ?? { existe: false }) as GuidelinesMetadata),
      catchError(this._handleError)
    );
  }

  /** PDF vigente (Blob). */
  public getGuidelinesPdf(): Observable<Blob> {
    return this.http.get(`${this.apiUri}/guidelines`, { responseType: 'blob' }).pipe(
      catchError(this._blobErrorToJson)
    );
  }

  /**
   * Sube una nueva versión del PDF (requiere GUIDELINES_WRITE).
   * @param version versión que el usuario tenía cargada (If-Match); null si aún no hay documento
   */
  public putGuidelines(file: File, version: number | null): Observable<GuidelinesMetadata> {
    let headers = new HttpHeaders({
      'Content-Type': 'application/pdf',
      'x-file-name': encodeURIComponent(file.name)
    });
    if (version !== null) headers = headers.set('If-Match', String(version));
    return this.http.put<any>(`${this.apiUri}/guidelines`, file, { headers }).pipe(
      map(res => res?.data?.response?.documento as GuidelinesMetadata),
      catchError(this._handleError)
    );
  }

  // ── Portal de administración (Fase 2): permisos de Liquidaciones ──
  // (el rol y los permisos del usuario de la sesión llegan en GET /employee/{num})

  /** Colaboradores con permiso del portal, ambos roles (requiere TERMINATION_GRANTS_WRITE). */
  public getPortalPermissions(): Observable<PortalPermissionRecord[]> {
    return this.http.get<any>(`${this.apiUri}/portal/permissions`).pipe(
      map(res => {
        const list = res?.data?.response?.permisos;
        return Array.isArray(list) ? list as PortalPermissionRecord[] : [];
      }),
      catchError(this._handleError)
    );
  }

  /**
   * Busca al colaborador en Oracle por número de empleado (requiere TERMINATION_GRANTS_WRITE).
   * 404 si no existe.
   */
  public lookupPortalWorker(numEmpleado: string): Observable<PortalWorkerLookup> {
    return this.http.get<any>(`${this.apiUri}/portal/workers/${encodeURIComponent(numEmpleado)}`).pipe(
      map(res => res?.data?.response?.colaborador as PortalWorkerLookup),
      catchError(this._handleError)
    );
  }

  /** Alta o cambio de permiso (rol LIQUIDACIONES o ADMIN_PERSONAL). */
  public putPortalPermission(numEmpleado: string, body: PortalPermissionInput): Observable<PortalPermissionRecord> {
    return this.http.put<any>(`${this.apiUri}/portal/permissions/${encodeURIComponent(numEmpleado)}`, body).pipe(
      map(res => res?.data?.response?.permiso as PortalPermissionRecord),
      catchError(this._handleError)
    );
  }

  /** Baja de un permiso del portal. */
  public deletePortalPermission(numEmpleado: string): Observable<unknown> {
    return this.http.delete<any>(`${this.apiUri}/portal/permissions/${encodeURIComponent(numEmpleado)}`).pipe(
      map(res => res?.data?.response?.permiso),
      catchError(this._handleError)
    );
  }

  // ── Funcionalidades globales (feature flags, requiere FEATURE_FLAGS_WRITE) ──

  public getFeatureFlags(): Observable<FeatureFlag[]> {
    return this.http.get<any>(`${this.apiUri}/portal/feature-flags`).pipe(
      map(res => {
        const list = res?.data?.response?.funcionalidades;
        return Array.isArray(list) ? list as FeatureFlag[] : [];
      }),
      catchError(this._handleError)
    );
  }

  public putFeatureFlag(clave: string, habilitado: boolean): Observable<FeatureFlag> {
    return this.http.put<any>(`${this.apiUri}/portal/feature-flags/${encodeURIComponent(clave)}`, { habilitado }).pipe(
      map(res => res?.data?.response?.funcionalidad as FeatureFlag),
      catchError(this._handleError)
    );
  }

  /**
   * KPIs de la pantalla Estructura (foto horaria por gerente): total del subárbol, activos hoy,
   * en vacaciones y próximas salidas (7 días). Devuelve null si aún no hay foto para el gerente.
   */
  public getTeamKpis(managerId: string): Observable<TeamKpis | null> {
    const params = new HttpParams().set('managerId', managerId);
    return this.http.get<any>(`${this.apiUri}/team/kpis`, { params }).pipe(
      map(res => (res?.data?.response?.kpis ?? null) as TeamKpis | null),
      catchError(this._handleError)
    );
  }

  /**
   * Obtiene la lista de colaboradores a cargo (equipo)
   * @param managerId Identificador del gerente o sustituto
   * @param limit Cantidad de registros por página
   * @param offset Desplazamiento (inicio de registros)
   */
  public getTeamData(
    managerId: string = '',
    limit: number = 10,
    offset: number = 0,
    filters?: { departmentId?: string; month?: number | null; year?: number | null; query?: string }
  ): Observable<any> {
    let url = `${this.apiUri}/team/data?limit=${limit}&offset=${offset}`;
    if (managerId) url += `&managerId=${managerId}`;
    // Si departmentId es "-1" (TODOS), convertir a "" (vacío) para el backend
    if (filters?.departmentId) {
      const departmentId = filters.departmentId === '-1' ? '' : filters.departmentId;
      url += `&departmentId=${departmentId}`;
    }
    if (filters?.month) url += `&month=${filters.month}`;
    if (filters?.year) url += `&year=${filters.year}`;
    if (filters?.query?.trim()) url += `&query=${encodeURIComponent(filters.query.trim())}`;
    return this.http.get<any>(url).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Obtiene la foto de un empleado en formato base64
   * @param personId Identificador de la persona
   */
  public getEmployeePhoto(personId: string): Observable<any> {
    const url = `${this.apiUri}/team/employee/photo?personId=${personId}`;
    return this.http.get<any>(url).pipe(
      catchError(this._handleError)
    );
  }

  /** Fotos ya pedidas en la sesión (data URL o null), por personId. */
  private readonly fotoCache = new Map<string, Observable<string | null>>();

  /** Foto como data URL (o null si no tiene / falla), cacheada durante la sesión. */
  public getFotoUrl(personId: string): Observable<string | null> {
    const key = String(personId ?? '');
    if (!key) return of(null);
    let foto = this.fotoCache.get(key);
    if (!foto) {
      foto = this.getEmployeePhoto(key).pipe(
        map(r => {
          const b64 = r?.data?.response?.photo;
          return b64 ? `data:image/png;base64,${b64}` : null;
        }),
        catchError(() => of(null)),
        shareReplay(1)
      );
      this.fotoCache.set(key, foto);
    }
    return foto;
  }

  /**
   * Carga diferida de fotos: las pide de 4 en 4 y emite cada una al llegar, para que la
   * pantalla se pinte de inmediato (con iniciales) y la foto aparezca sola después.
   */
  public cargarFotos(personIds: string[]): Observable<{ personId: string; url: string | null }> {
    const ids = [...new Set(personIds.map(id => String(id ?? '')).filter(Boolean))];
    return from(ids).pipe(
      mergeMap(id => this.getFotoUrl(id).pipe(map(url => ({ personId: id, url }))), 4)
    );
  }

  /**
   * Solicita un ajuste de balance de vacaciones (añadir días adicionales)
   * @param payload Objeto con personNumber, assignmentNumber, planName y value
   */
  public addVacationBalance(payload: any): Observable<any> {
    return this.http.post<any>(`${this.apiUri}/vacations/balance/add`, payload).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * Aprueba o rechaza una solicitud de vacaciones (asíncrono).
   * Quién autoriza y con qué identidad se firma en Oracle lo decide el backend a partir del token.
   */
  public vacationAction(payload: {
    absenceId: string;
    action: 'APPROVE' | 'REJECT';
    comments: string;
  }): Observable<any> {
    return this.http.patch<any>(`${this.apiUri}/vacations/action`, payload).pipe(
      catchError(this._handleError)
    );
  }

  /**
   * RF27: solicitudes pendientes de colaboradores que son suplentes activos de su propio
   * jefe directo (N+1), que debe atender el jefe de ese jefe (N+2, el usuario de la sesión).
   */
  public getEscalatedRequests(assignmentId: string): Observable<EscalatedRequest[]> {
    const params = new HttpParams().set('assignmentId', assignmentId);
    return this.http.get<any>(`${this.apiUri}/vacations/escalated`, { params }).pipe(
      map(res => {
        const list = res?.data?.response?.escaladas;
        return Array.isArray(list) ? list as EscalatedRequest[] : [];
      }),
      catchError(this._handleError)
    );
  }

  /**
   * Obtiene el detalle completo de una ausencia con empalmes (rol MANAGER)
   */
  public getVacationDetails(params: {
    absenceId: string;
    personId: string;
    managerId: string;
    assignmentId: string;
    legalEntityId: string;
    role?: string;
    limit?: number;
    offset?: number;
  }): Observable<any> {
    const { absenceId, personId, managerId, assignmentId, legalEntityId, role = 'MANAGER', limit = 10, offset = 0 } = params;
    const url = `${this.apiUri}/vacations/details?absenceId=${absenceId}&personId=${personId}&managerId=${managerId}&role=${role}&assignmentId=${assignmentId}&legalEntityId=${legalEntityId}&limit=${limit}&offset=${offset}`;
    return this.http.get<any>(url).pipe(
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
