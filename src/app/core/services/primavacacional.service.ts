import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { environment } from '../../../environments/environment';

@Injectable({
  providedIn: 'root'
})
export class PrimaVacacionalService {
  private http = inject(HttpClient);
  private readonly primaUri = environment.ApiRouts.primaVacacionalUri;

  /**
   * Consulta la fecha de prima vacacional del empleado (opción 1)
   * @param numEmpleado Número de empleado
   */
  public getPrimaVacacional(numEmpleado: string | number): Observable<any> {
    return this.http.post<any>(`${this.primaUri}/v1/primavacacional/consulta`, {
      opcion: 1,
      num_empleado: Number(numEmpleado)
    }).pipe(
      catchError(this._handleError)
    );
  }

  private _handleError(error: HttpErrorResponse) {
    return throwError(() => error);
  }
}
