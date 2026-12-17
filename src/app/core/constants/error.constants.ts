/**
 * Constantes relacionadas con manejo de errores
 */
export const ERROR_CONSTANTS = {
  // Queue limits
  QUEUE: {
    MAX_SIZE: 50,
    SLICE_SIZE: 25,
    RECENT_COUNT: 10
  },
  
  // Error messages
  MESSAGES: {
    PROFILE_LOAD_ERROR: 'Error al cargar perfil',
    API_LOAD_ERROR: 'Error al cargar datos del API local',
    UNKNOWN_ERROR: 'Error desconocido',
    MSAL_INIT_ERROR: 'MSAL initialization failed',
    CONFIG_LOAD_ERROR: 'Error al cargar la configuración',
    SECURE_STORAGE_ERROR: 'Error al guardar valor seguro',
    MENU_LOAD_ERROR: 'Error loading menu data',
    NAVBAR_MENU_ERROR: 'Error loading navbar menu',
    MSAL_TOKEN_ERROR: 'Error al obtener token',
    MSAL_CLEAR_ERROR: 'Error al limpiar datos',
    ERROR_SEND_FAILED: 'Failed to send errors to service',
    INVALID_URL: 'URL inválida'
  },
  
  // Error types
  TYPES: {
    NETWORK_ERROR: 'NetworkError',
    CHUNK_LOAD_ERROR: 'ChunkLoadError',
    NETWORK_ERROR_CODE: 'NETWORK_ERROR'
  },
  
  // Error categories
  CATEGORIES: {
    MSAL: 'msal',
    API: 'api',
    UI: 'ui',
    NETWORK: 'network',
    UNKNOWN: 'unknown',
    AUTH: 'auth',
    CONFIG: 'config'
  },
  
  // Severity levels
  SEVERITY: {
    LOW: 'low',
    MEDIUM: 'medium',
    HIGH: 'high',
    CRITICAL: 'critical'
  }
} as const;