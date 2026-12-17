import { HttpErrorResponse, HttpHandlerFn, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { throwError } from 'rxjs';
import { catchError } from 'rxjs/operators';
import { SecureLoggerService } from '../services/secure-logger.service';
import { getUserMessage } from '../utils/user-error-message.util';

/**
 * Intercepta todos los errores HTTP: clasifica por código (4xx negocio / 5xx técnico),
 * registra el detalle técnico en logs (nunca al usuario) y adjunta un mensaje limpio.
 */
export const httpErrorInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn) => {
  const secureLogger = inject(SecureLoggerService);
  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      const status = error?.status ?? 0;
      const userMessage = getUserMessage(error);
      // Adjuntar el mensaje limpio para que los componentes lo consuman
      (error as any).userMessage = userMessage;

      // Registrar SOLO en logs el detalle técnico, clasificado por tipo
      const detalle = { status, url: req.url, method: req.method };
      if (status >= 500 || status === 0) {
        secureLogger.logError('Error técnico en petición HTTP', detalle, 'HttpErrorInterceptor');
      } else {
        secureLogger.logWarning('Error de negocio en petición HTTP', detalle, 'HttpErrorInterceptor');
      }
      return throwError(() => error);
    })
  );
};
