/**
 * Constantes relacionadas con API y comunicación HTTP
 */
export const API_CONSTANTS = {
  // Retry configuration
  RETRY: {
    ATTEMPTS: 3,
    DELAY: 1_000,
    BACKOFF_FACTOR: 2
  },
  
  // Cacheable endpoints
  // '/permissions' se quitó: la clave de caché no incluye al usuario y la lista de
  // permisos del portal (/portal/permissions) debe ser siempre la actual.
  CACHEABLE_ENDPOINTS: [
    '/profile',
    '/settings'
  ],
  
  // HTTP Status codes
  STATUS_CODES: {
    UNAUTHORIZED: 401,
    FORBIDDEN: 403,
    NOT_FOUND: 404,
    INTERNAL_SERVER_ERROR: 500
  },
  
  // Content types
  CONTENT_TYPES: {
    JSON: 'application/json',
    FORM_DATA: 'multipart/form-data',
    URL_ENCODED: 'application/x-www-form-urlencoded'
  },
  
  // HTTP Methods
  METHODS: {
    GET: 'GET',
    POST: 'POST',
    PUT: 'PUT',
    DELETE: 'DELETE',
    PATCH: 'PATCH'
  },
  
  // Base number for parsing
  PARSING: {
    DECIMAL_BASE: 10
  }
} as const;