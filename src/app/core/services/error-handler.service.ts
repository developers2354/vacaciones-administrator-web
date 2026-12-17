import { DOCUMENT } from '@angular/common';
import { ErrorHandler, Injectable, inject } from '@angular/core';
import { environment } from '../../../environments/environment';
import { ERROR_CONSTANTS, TIME_CONSTANTS } from '../constants';
import { StructuredError } from '../models/error.model';
import { SecureRandomService } from './secure-random.service';

/**
 * Servicio mejorado para manejo de errores
 * Extiende ErrorHandler de Angular para capturar errores globales
 */
@Injectable()
export class ErrorHandlerService extends ErrorHandler {
  private readonly document = inject(DOCUMENT);
  private errorQueue: StructuredError[] = [];
  private sessionId: string;
  private secureRandomService?: SecureRandomService;

  constructor() {
    super();
    try {
      this.secureRandomService = inject(SecureRandomService);
    } catch (e) {
      console.warn('[ErrorHandlerService] SecureRandomService no disponible, usando fallback');
    }
    this.sessionId = this.generateSessionId();
    this.setupGlobalErrorHandlers();
  }

  /**
   * Maneja errores de Angular
   */
  override handleError(error: any): void {
    const structuredError = this.createStructuredError(error);
    this.logError(structuredError);

    // Llamar al handler original en desarrollo
    if (!environment.production) {
      super.handleError(error);
    }
  }

  /**
   * Configura manejadores globales de errores
   */
  private setupGlobalErrorHandlers(): void {
    // Errores de JavaScript no capturados
    window.addEventListener('error', (event) => {
      const structuredError: StructuredError = {
        message: event.message,
        stack: event.error?.stack,
        url: event.filename,
        line: event.lineno,
        column: event.colno,
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        sessionId: this.sessionId,
        severity: 'high',
        category: 'unknown'
      };
      this.logError(structuredError);
    });

    // Promesas rechazadas no manejadas
    window.addEventListener('unhandledrejection', (event) => {
      const structuredError: StructuredError = {
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        timestamp: Date.now(),
        userAgent: navigator.userAgent,
        sessionId: this.sessionId,
        severity: 'high',
        category: 'unknown'
      };
      this.logError(structuredError);
    });
  }

  /**
   * Crea un error estructurado a partir de cualquier tipo de error
   */
  private createStructuredError(error: any): StructuredError {
    const message = this.extractErrorMessage(error);
    const category = this.categorizeError(error);
    const severity = this.determineSeverity(error, category);

    return {
      message,
      stack: error?.stack,
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      sessionId: this.sessionId,
      severity,
      category,
      context: this.extractErrorContext(error)
    };
  }

  /**
   * Extrae el mensaje de error de diferentes tipos de errores
   */
  private extractErrorMessage(error: any): string {
    if (typeof error === 'string') return error;
    if (error?.message) return error.message;
    if (error?.error?.message) return error.error.message;
    if (error?.name) return `${error.name}: ${error.message || 'Unknown error'}`;
    return 'Unknown error occurred';
  }

  /**
   * Categoriza el error según su tipo o contenido
   */
  private categorizeError(error: any): StructuredError['category'] {
    const message = this.extractErrorMessage(error).toLowerCase();

    if (message.includes('msal') || message.includes('authentication') || message.includes('token')) {
      return 'msal';
    }
    if (message.includes('http') || message.includes('api') || message.includes('fetch')) {
      return 'api';
    }
    if (message.includes('network') || message.includes('connection')) {
      return 'network';
    }
    if (error?.name === 'ChunkLoadError' || message.includes('loading chunk')) {
      return 'ui';
    }

    return 'unknown';
  }

  /**
   * Determina la severidad del error
   */
  private determineSeverity(error: any, category: StructuredError['category']): StructuredError['severity'] {
    // Errores MSAL son críticos para la autenticación
    if (category === 'msal') return 'critical';

    // Errores de API son importantes
    if (category === 'api') return 'high';

    // Errores de red pueden ser temporales
    if (category === 'network') return 'medium';

    // Errores de UI generalmente son menos críticos
    if (category === 'ui') return 'low';

    return 'medium';
  }

  /**
   * Extrae contexto adicional del error
   */
  private extractErrorContext(error: any): Record<string, any> {
    const context: Record<string, any> = {};

    if (error?.status) context['httpStatus'] = error.status;
    if (error?.url) context['url'] = error.url;
    if (error?.name) context['errorType'] = error.name;

    // Información del navegador
    context['viewport'] = {
      width: window.innerWidth,
      height: window.innerHeight
    };

    context['location'] = {
      href: window.location.href,
      pathname: window.location.pathname
    };

    return context;
  }

  /**
   * Registra el error en consola y cola para envío
   */
  private logError(error: StructuredError): void {
    // Log en consola con formato apropiado
    const logMethod = this.getLogMethod(error.severity);
    logMethod(`[${error.category.toUpperCase()}] ${error.message}`, {
      severity: error.severity,
      timestamp: new Date(error.timestamp).toISOString(),
      context: error.context
    });

    // Agregar a cola para envío
    this.errorQueue.push(error);

    // Limitar tamaño de la cola
    if (this.errorQueue.length > ERROR_CONSTANTS.QUEUE.MAX_SIZE) {
      this.errorQueue = this.errorQueue.slice(-ERROR_CONSTANTS.QUEUE.SLICE_SIZE);
    }

    // Enviar errores críticos inmediatamente
    if (error.severity === 'critical') {
      this.sendErrorsToService([error]);
    }
  }

  /**
   * Obtiene el método de log apropiado según la severidad
   */
  private getLogMethod(severity: StructuredError['severity']): (...args: any[]) => void {
    switch (severity) {
      case 'critical':
      case 'high':
        return console.error.bind(console);
      case 'medium':
        return console.warn.bind(console);
      case 'low':
      default:
        return console.log.bind(console);
    }
  }

  /**
   * Envía errores al servicio de logging
   */
  private async sendErrorsToService(errors: StructuredError[]): Promise<void> {
    if (!environment.production) return;

    try {
      // En una implementación real, enviarías a un servicio como Sentry, LogRocket, etc.
      //console.log('[Error Handler] Would send errors to logging service:', errors);

      // Ejemplo de envío a API
      // await fetch('/api/errors', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(errors)
      // });

    } catch (sendError) {
      console.error('[Error Handler] Failed to send errors to service:', sendError);
    }
  }

  /**
   * Genera un ID único para la sesión usando crypto seguro
   */
  private generateSessionId(): string {
    if (this.secureRandomService) {
      return this.secureRandomService.generateSecureSessionId('session', TIME_CONSTANTS.RANDOM_STRING_LENGTH);
    }
    // Fallback si SecureRandomService no está disponible
    const timestamp = Date.now();
    const randomPart = Array.from(crypto.getRandomValues(new Uint8Array(5)), b => b.toString(36).padStart(2, '0')).join('').substring(0, 9);
    return `session_${timestamp}_${randomPart}`;
  }

  /**
   * Registra un error manualmente
   */
  logCustomError(message: string, context?: Record<string, any>, severity: StructuredError['severity'] = 'medium'): void {
    const error: StructuredError = {
      message,
      timestamp: Date.now(),
      userAgent: navigator.userAgent,
      sessionId: this.sessionId,
      severity,
      category: 'unknown',
      context
    };

    this.logError(error);
  }

  /**
   * Obtiene errores de la cola
   */
  getErrorQueue(): StructuredError[] {
    return [...this.errorQueue];
  }

  /**
   * Limpia la cola de errores
   */
  clearErrorQueue(): void {
    this.errorQueue = [];
  }

  /**
   * Envía todos los errores pendientes
   */
  async flushErrors(): Promise<void> {
    if (this.errorQueue.length === 0) return;

    const errorsToSend = [...this.errorQueue];
    this.clearErrorQueue();

    await this.sendErrorsToService(errorsToSend);
  }

  /**
   * Obtiene estadísticas de errores
   */
  getErrorStats(): {
    total: number;
    bySeverity: Record<StructuredError['severity'], number>;
    byCategory: Record<StructuredError['category'], number>;
  } {
    const stats = {
      total: this.errorQueue.length,
      bySeverity: { low: 0, medium: 0, high: 0, critical: 0 },
      byCategory: { msal: 0, api: 0, ui: 0, network: 0, unknown: 0 }
    };

    this.errorQueue.forEach(error => {
      stats.bySeverity[error.severity]++;
      stats.byCategory[error.category]++;
    });

    return stats;
  }
}
