/**
 * Constantes relacionadas con tiempo, timeouts y TTLs
 */
export const TIME_CONSTANTS = {
  // Cache TTLs
  PROFILE_CACHE_TTL: 300_000,        // 5 minutos
  API_CACHE_DEFAULT_TTL: 300_000,    // 5 minutos
  
  // Token management
  TOKEN_REFRESH_BUFFER: 300_000,     // 5 minutos
  MAX_TOKEN_AGE: 3_600_000,          // 1 hora
  
  // Validations
  MIN_TOKEN_REFRESH_BUFFER: 60_000,  // 1 minuto
  MAX_TOKEN_AGE_LIMIT: 86_400_000,   // 24 horas
  
  // Retry delays
  API_RETRY_DELAY: 1_000,            // 1 segundo
  
  // Session generation
  RANDOM_STRING_LENGTH: 9,
} as const;