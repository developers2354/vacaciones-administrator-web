import { HttpHandlerFn, HttpInterceptorFn, HttpRequest, HttpResponse } from '@angular/common/http';
import { inject, Injector } from '@angular/core';
import { from, Observable, throwError, timer } from 'rxjs';
import { catchError, retry, switchMap, tap } from 'rxjs/operators';
import { environment } from '../../../environments/environment';
import { API_CONSTANTS } from '../constants';
import { ApiCacheService } from '../services/api-cache.service';
import { getAccessToken } from '../services/msal-token.service';
import { SecureLoggerService } from '../services/secure-logger.service';

/**
 * Interceptor funcional para autenticación automática de APIs locales
 */

// Configuración del interceptor
const API_CONFIG = {
  baseUrl: environment.appConfig,
  retryAttempts: API_CONSTANTS.RETRY.ATTEMPTS,
  retryDelay: API_CONSTANTS.RETRY.DELAY,
  cacheableEndpoints: ['/profile', '/settings'],
  authRequiredEndpoints: [
    '/prima/',
    '/api/v1',
    '/vacaciones-swagger/',
    '/rhconecta/api/'
  ]
};

// Verificar si URL requiere autenticación
const requiresAuth = (url: string): boolean => {
  return API_CONFIG.authRequiredEndpoints.some(endpoint => url.includes(endpoint));
};

// Verificar si respuesta es cacheable
const isCacheable = (url: string, method: string): boolean => {
  return method === 'GET' &&
    API_CONFIG.cacheableEndpoints.some(endpoint => url.includes(endpoint));
};

// Generar clave de cache
const generateCacheKey = (req: HttpRequest<any>): string => {
  const params = req.params.toString();
  return `${req.method}_${req.url}${params ? `_${params}` : ''}`;
};

// Interceptor funcional principal
export const apiAuthInterceptor: HttpInterceptorFn = (req: HttpRequest<any>, next: HttpHandlerFn): Observable<any> => {
  const secureLogger = inject(SecureLoggerService);
  const injector = inject(Injector);

  // Excluir Microsoft Graph, procesar solo APIs locales
  if (req.url.includes('graph.microsoft.com') || req.url.includes('microsoftonline.com')) {
    return next(req); // MSAL Interceptor maneja estas URLs
  }

  // Excluir archivos estáticos, assets y la landing page
  if (req.url.includes('/assets/') || req.url.includes('.json') || req.url.includes('/landing')) {
    return next(req);
  }

  // Procesar solo URLs de API local
  if (!req.url.includes(API_CONFIG.baseUrl) && !requiresAuth(req.url)) {
    return next(req);
  }

  // Verificar cache para requests GET
  const cacheKey = generateCacheKey(req);
  if (isCacheable(req.url, req.method)) {
    const cached = ApiCacheService.get(cacheKey);

    if (cached) {
      secureLogger.logCache('HIT', cacheKey, { hitRate: ApiCacheService.hitRate() }, 'ApiAuthInterceptor');
      return from([cached]);
    }
    secureLogger.logCache('MISS', cacheKey, undefined, 'ApiAuthInterceptor');
  }

  // Obtener token y agregar a headers
  return getAccessToken(injector, ['api://365d5e87-d398-4a85-b604-20734894a903/administrator-vacations']).pipe(
    switchMap(token => {
      if (!token) {
        const error = new Error('No se pudo obtener token de autenticación');
        //console.error('[ApiAuthInterceptor] Error:', error.message, { url: req.url, method: req.method });
        return throwError(() => error);
      }
      const isoTimestamp = new Date().toISOString();
      const transactionId = crypto.randomUUID();
      const coppelLatitude = '24.8091'; 
      const coppelLongitude = '-107.3940';
      // Clonar request y agregar headers de autenticación
      // Archivos (p. ej. el PDF de lineamientos) conservan su propio Content-Type.
      const keepContentType = req.headers.has('Content-Type') || req.body instanceof Blob;
      const authReq = req.clone({
        setHeaders: {
          'Authorization': `Bearer ${token}`,
          ...(keepContentType ? {} : { 'Content-Type': 'application/json' }),
          'X-Requested-With': 'XMLHttpRequest',
          'X-Coppel-Date-Request': isoTimestamp,
          'X-Coppel-Latitude': coppelLatitude,
          'X-Coppel-Longitude': coppelLongitude,
          'X-Coppel-TransactionId': transactionId
        }
      });

      return next(authReq).pipe(
        // Guardar respuesta en cache si es cacheable
        tap(response => {
          if (response instanceof HttpResponse && isCacheable(req.url, req.method)) {
            ApiCacheService.set(cacheKey, response);
            secureLogger.logCache('SET', cacheKey, undefined, 'ApiAuthInterceptor');
            secureLogger.logMetrics(ApiCacheService.metrics(), 'ApiAuthInterceptor');
          }
        })
      );
    }),
    // Reintentos automaticos unicamente ante fallas de red, es decir cuando no
    // hubo respuesta del servicio (status 0). Si el backend respondio, aunque
    // sea con error, no se reintenta: un error de negocio va a fallar igual en
    // cada intento y repetir una peticion que el servicio pudo haber procesado
    // arriesga duplicar registros.
    retry({
      count: API_CONFIG.retryAttempts,
      delay: (error) => {
        if (error?.status !== 0) return throwError(() => error);
        return timer(API_CONFIG.retryDelay);
      }
    }),
    // Manejo de errores. Nunca se reenvía la petición sin token: si MSAL no
    // está listo o no hay cuenta, la petición falla y el backend no recibe
    // una llamada anónima (antes se mandaba next(req) sin Authorization).
    catchError(error => throwError(() => error))
  );
};