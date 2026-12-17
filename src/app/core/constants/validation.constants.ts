/**
 * Constantes relacionadas con validación y patrones
 */
export const VALIDATION_CONSTANTS = {
  // Regex patterns
  PATTERNS: {
    GUID: /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i,
    EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
    EMPLOYEE_ID: /^\d+$/
  },
  
  // Validation messages
  MESSAGES: {
    INVALID_CLIENT_ID: 'ClientId debe ser un GUID válido',
    INVALID_TENANT_ID: 'TenantId debe ser un GUID válido',
    INVALID_REDIRECT_URI: 'RedirectUri inválido o no está en dominios permitidos',
    MISSING_SCOPES: 'Debe configurar al menos un scope',
    LOW_REFRESH_BUFFER: 'Token refresh buffer muy bajo (< 1 minuto)',
    HIGH_TOKEN_AGE: 'Max token age muy alto (> 24 horas)',
    CSP_WARNING: 'CSP debería estar habilitado en producción',
    MISSING_NAVBAR_API: 'No se ha definido la URL de API Menu de navegación en la configuración',
    MISSING_SIDEBAR_API: 'No se ha definido la URL de API Menu lateral en la configuración'
  },
  
  // Log levels
  LOG_LEVELS: {
    ERROR: 'Error',
    WARNING: 'Warning',
    INFO: 'Info',
    VERBOSE: 'Verbose'
  },
  
  // Cache locations
  CACHE_LOCATIONS: {
    SESSION_STORAGE: 'sessionStorage',
    LOCAL_STORAGE: 'localStorage'
  }
} as const;