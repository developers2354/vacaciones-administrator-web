import { Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { LogSanitizer } from '../utils/log-sanitizer.util';
import { ErrorHandlerService } from './error-handler.service';

/**
 * Servicio de logging seguro que previene ataques de Log Forging
 * Integra con ErrorHandlerService y utiliza LogSanitizer para sanitización
 */
@Injectable({
  providedIn: 'root'
})
export class SecureLoggerService {
  private readonly errorHandler = inject(ErrorHandlerService);

  /**
   * Registra información de manera segura
   * @param message - Mensaje principal
   * @param data - Datos adicionales para logging
   * @param component - Componente o servicio que genera el log
   */
  logInfo(message: string, data?: any, component?: string): void {
    const sanitizedMessage = LogSanitizer.sanitize(message);
    const sanitizedData = data ? LogSanitizer.sanitizeObject(data) : undefined;
    const prefix = component ? `[${LogSanitizer.sanitize(component)}]` : '[APP]';
    
    if (environment.production) {
      // En producción, usar el ErrorHandlerService para logging estructurado
      this.errorHandler.logCustomError(sanitizedMessage, {
        component,
        data: sanitizedData,
        level: 'info'
      }, 'low');
    } else {
      // En desarrollo, mostrar en consola con datos sanitizados
      //console.log(`${prefix} ${sanitizedMessage}`, sanitizedData);
    }
  }

  /**
   * Registra advertencias de manera segura
   * @param message - Mensaje principal
   * @param data - Datos adicionales para logging
   * @param component - Componente o servicio que genera el log
   */
  logWarning(message: string, data?: any, component?: string): void {
    const sanitizedMessage = LogSanitizer.sanitize(message);
    const sanitizedData = data ? LogSanitizer.sanitizeObject(data) : undefined;
    const prefix = component ? `[${LogSanitizer.sanitize(component)}]` : '[APP]';
    
    if (environment.production) {
      this.errorHandler.logCustomError(sanitizedMessage, {
        component,
        data: sanitizedData,
        level: 'warning'
      }, 'medium');
    } else {
      console.warn(`${prefix} ${sanitizedMessage}`, sanitizedData);
    }
  }

  /**
   * Registra errores de manera segura
   * @param message - Mensaje principal
   * @param data - Datos adicionales para logging
   * @param component - Componente o servicio que genera el log
   */
  logError(message: string, data?: any, component?: string): void {
    const sanitizedMessage = LogSanitizer.sanitize(message);
    const sanitizedData = data ? LogSanitizer.sanitizeObject(data) : undefined;
    const prefix = component ? `[${LogSanitizer.sanitize(component)}]` : '[APP]';
    
    if (environment.production) {
      this.errorHandler.logCustomError(sanitizedMessage, {
        component,
        data: sanitizedData,
        level: 'error'
      }, 'high');
    } else {
      console.error(`${prefix} ${sanitizedMessage}`, sanitizedData);
    }
  }

  /**
   * Registra información de cache de manera segura
   * @param action - Acción realizada (HIT, MISS, SET, etc.)
   * @param cacheKey - Clave de cache (será sanitizada)
   * @param additionalData - Datos adicionales
   * @param component - Componente que genera el log
   */
  logCache(action: string, cacheKey: string, additionalData?: any, component: string = 'Cache'): void {
    const sanitizedAction = LogSanitizer.sanitize(action);
    const sanitizedKey = LogSanitizer.sanitize(cacheKey);
    const sanitizedData = additionalData ? LogSanitizer.sanitizeObject(additionalData) : undefined;
    
    this.logInfo(`Cache ${sanitizedAction}: ${sanitizedKey}`, sanitizedData, component);
  }

  /**
   * Registra información de API de manera segura
   * @param method - Método HTTP
   * @param url - URL de la API
   * @param params - Parámetros de la request
   * @param action - Acción realizada
   * @param component - Componente que genera el log
   */
  logApiCall(method: string, url: string, params?: string, action?: string, component: string = 'API'): void {
    const sanitizedMethod = LogSanitizer.sanitize(method);
    const sanitizedUrl = LogSanitizer.sanitizeUrl(url);
    const sanitizedParams = params ? LogSanitizer.sanitizeParams(params) : '[no-params]';
    const sanitizedAction = action ? LogSanitizer.sanitize(action) : '';
    
    const message = `${sanitizedAction} ${sanitizedMethod} ${sanitizedUrl}`;
    const data = params ? { params: sanitizedParams } : undefined;
    
    this.logInfo(message, data, component);
  }

  /**
   * Registra métricas de manera segura
   * @param metricsData - Datos de métricas
   * @param component - Componente que genera el log
   */
  logMetrics(metricsData: Record<string, any>, component: string = 'Metrics'): void {
    const sanitizedMetrics = LogSanitizer.sanitizeObject(metricsData);
    this.logInfo('Métricas actuales', sanitizedMetrics, component);
  }

  /**
   * Registra eventos de autenticación de manera segura
   * @param event - Evento de autenticación
   * @param data - Datos adicionales (sin información sensible)
   * @param component - Componente que genera el log
   */
  logAuth(event: string, data?: any, component: string = 'Auth'): void {
    const sanitizedEvent = LogSanitizer.sanitize(event);
    const sanitizedData = data ? LogSanitizer.sanitizeObject(data) : undefined;
    
    // Los eventos de autenticación son importantes, usar nivel medium
    if (environment.production) {
      this.errorHandler.logCustomError(`Auth: ${sanitizedEvent}`, {
        component,
        data: sanitizedData,
        level: 'auth'
      }, 'medium');
    } else {
      //console.log(`[${component}] ${sanitizedEvent}`, sanitizedData);
    }
  }

  /**
   * Método de conveniencia para debug en desarrollo
   * @param message - Mensaje de debug
   * @param data - Datos adicionales
   * @param component - Componente que genera el log
   */
  logDebug(message: string, data?: any, component?: string): void {
    if (!environment.production) {
      const sanitizedMessage = LogSanitizer.sanitize(message);
      const sanitizedData = data ? LogSanitizer.sanitizeObject(data) : undefined;
      const prefix = component ? `[${LogSanitizer.sanitize(component)}]` : '[DEBUG]';
      
      console.debug(`${prefix} ${sanitizedMessage}`, sanitizedData);
    }
  }
}