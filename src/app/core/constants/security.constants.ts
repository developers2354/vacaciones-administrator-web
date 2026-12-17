/**
 * Constantes relacionadas con seguridad y encriptación
 */
export const SECURITY_CONSTANTS = {
  // Encryption
  ENCRYPTION: {
    ITERATIONS: 100_000,
    IV_LENGTH: 12,
    KEY_LENGTH: 256,
    ALGORITHM: 'AES-GCM',
    HASH: 'SHA-256'
  },
  
  // HTTP Security Headers
  HEADERS: {
    CONTENT_TYPE_OPTIONS: 'nosniff',
    FRAME_OPTIONS: 'DENY',
    XSS_PROTECTION: '1; mode=block',
    REFERRER_POLICY: 'strict-origin-when-cross-origin',
    PERMISSIONS_POLICY: 'camera=(), microphone=(), geolocation=()'
  },
  
  // CSP Directives
  CSP: {
    DEFAULT_SRC: "'self'",
    SCRIPT_SRC: "'self' 'unsafe-inline' 'unsafe-eval'",
    STYLE_SRC: "'self' 'unsafe-inline'",
    IMG_SRC: "'self' data: https:",
    FONT_SRC: "'self' data:",
    FRAME_ANCESTORS: "'none'",
    BASE_URI: "'self'",
    FORM_ACTION: "'self'"
  },
  
  // Storage keys patterns
  STORAGE_PATTERNS: {
    MSAL_PREFIX: 'msal.',
    TOKEN_PATTERN: 'token',
    ACCOUNT_PATTERN: 'account'
  }
} as const;