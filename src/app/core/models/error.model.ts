/**
 * Información de error para manejo centralizado MSAL
 */
export interface ErrorInfo {
  id: string;
  type: 'auth' | 'network' | 'config' | 'unknown';
  severity: 'low' | 'medium' | 'high' | 'critical';
  message: string;
  originalError: any;
  timestamp: Date;
  context?: string;
  recoverable: boolean;
}

/**
 * Estadísticas de errores MSAL
 */
export interface ErrorStats {
  totalErrors: number;
  authErrors: number;
  networkErrors: number;
  configErrors: number;
  lastError: ErrorInfo | null;
}

/**
 * Categoría de error MSAL
 */
export interface ErrorCategory {
  type: ErrorInfo['type'];
  severity: ErrorInfo['severity'];
  recoverable: boolean;
}

/**
 * Error estructurado para logging global
 */
export interface StructuredError {
  message: string;
  stack?: string;
  url?: string;
  line?: number;
  column?: number;
  timestamp: number;
  userAgent: string;
  userId?: string;
  sessionId?: string;
  context?: Record<string, any>;
  severity: 'low' | 'medium' | 'high' | 'critical';
  category: 'msal' | 'api' | 'ui' | 'network' | 'unknown';
}