import { computed, inject, signal } from '@angular/core';
import { BrowserAuthError, InteractionRequiredAuthError } from '@azure/msal-browser';
import { ErrorCategory, ErrorInfo, ErrorStats } from '../models/error.model';
import { SecureRandomService } from './secure-random.service';

/**
 * Error Handler global para MSAL con categorización y recuperación automática
 */

// ✅ Estado de errores usando signals
const errorHistory = signal<ErrorInfo[]>([]);
const currentError = signal<ErrorInfo | null>(null);
const errorStats = signal<ErrorStats>({
  totalErrors: 0,
  authErrors: 0,
  networkErrors: 0,
  configErrors: 0,
  lastError: null
});

// ✅ Computed signals para acceso reactivo
export const hasErrors = computed(() => errorHistory().length > 0);
export const criticalErrors = computed(() => 
  errorHistory().filter(error => error.severity === 'critical')
);
export const recentErrors = computed(() => 
  errorHistory().slice(-10) // Últimos 10 errores
);

// ✅ Función para categorizar errores
const categorizeError = (error: any): ErrorCategory => {
  if (error instanceof BrowserAuthError) {
    if (error instanceof InteractionRequiredAuthError) {
      return { type: 'auth', severity: 'medium', recoverable: true };
    }
    return { type: 'auth', severity: 'high', recoverable: false };
  }
  
  if (error?.name === 'NetworkError' || error?.code === 'NETWORK_ERROR') {
    return { type: 'network', severity: 'medium', recoverable: true };
  }
  
  if (error?.message?.includes('configuration') || error?.message?.includes('config')) {
    return { type: 'config', severity: 'critical', recoverable: false };
  }
  
  return { type: 'unknown', severity: 'low', recoverable: false };
};

// ✅ Función para generar ID único de error usando crypto seguro
const generateErrorId = (): string => {
  const secureRandomService = inject(SecureRandomService);
  return secureRandomService.generateSecureErrorId('error');
};

// ✅ Función para logging de errores
const logError = (errorInfo: ErrorInfo): void => {
  const logMessage = `[MSAL Error] ${errorInfo.type.toUpperCase()} - ${errorInfo.message}`;
  
  switch (errorInfo.severity) {
    case 'critical':
      console.error(logMessage, errorInfo);
      break;
    case 'high':
      console.error(logMessage, errorInfo);
      break;
    case 'medium':
      console.warn(logMessage, errorInfo);
      break;
    case 'low':
      console.log(logMessage, errorInfo);
      break;
  }
};

// ✅ Función principal para manejar errores
export const handleError = (error: any, context?: string): ErrorInfo => {
  const { type, severity, recoverable } = categorizeError(error);
  
  const errorInfo: ErrorInfo = {
    id: generateErrorId(),
    type,
    severity,
    message: error?.message || 'Error desconocido',
    originalError: error,
    timestamp: new Date(),
    context,
    recoverable
  };
  
  const history = errorHistory();
  const newHistory = [...history, errorInfo].slice(-50);
  errorHistory.set(newHistory);
  currentError.set(errorInfo);
  
  const stats = errorStats();
  const newStats: ErrorStats = {
    totalErrors: stats.totalErrors + 1,
    authErrors: stats.authErrors + (type === 'auth' ? 1 : 0),
    networkErrors: stats.networkErrors + (type === 'network' ? 1 : 0),
    configErrors: stats.configErrors + (type === 'config' ? 1 : 0),
    lastError: errorInfo
  };
  errorStats.set(newStats);
  
  logError(errorInfo);
  return errorInfo;
};


// ✅ Exportar servicio funcional
export const MsalErrorHandler = {
  hasErrors,
  criticalErrors,
  recentErrors,
  currentError: currentError.asReadonly(),
  errorStats: errorStats.asReadonly(),
  handle: handleError,
  categorize: categorizeError
} as const;