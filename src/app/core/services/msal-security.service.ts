import { computed, signal } from '@angular/core';
import { environment } from '../../../environments/environment';
import { SECURITY_CONSTANTS, TIME_CONSTANTS, VALIDATION_CONSTANTS } from '../constants';
import { SecurityValidation, TokenValidation } from '../models/security.model';

/**
 * Servicio de seguridad MSAL con validaciones y protecciones
 */

// ✅ Configuración MSAL reactiva
const msalConfig = environment.authIdp.MSID;

// ✅ Estado global de seguridad usando signals
export const securityState = signal<SecurityValidation>({
  isValid: false,
  errors: [],
  warnings: []
});

export const lastValidation = signal<Date | null>(null);

// ✅ Computed signals para acceso reactivo
export const isSecurityValid = computed(() => securityState().isValid);
export const securityErrors = computed(() => securityState().errors);
export const securityWarnings = computed(() => securityState().warnings);

// ✅ Función para validar dominios permitidos
export const validateAllowedDomain = (url: string): boolean => {
  try {
    const { hostname } = new URL(url);
    return msalConfig.allowedDomains.some((allowedDomain: string) =>
      hostname === allowedDomain || hostname.endsWith(`.${allowedDomain}`)
    );
  } catch {
    console.warn('[MsalSecurity] URL inválida:', url);
    return false;
  }
};

// ✅ Función para validar tokens
export const validateToken = (expiresOn: number, issuedAt?: number): TokenValidation => {
  const now = Date.now();
  const expiryTime = expiresOn * 1000;
  const timeUntilExpiry = expiryTime - now;
  const needsRefresh = timeUntilExpiry <= msalConfig.tokenRefreshBuffer;
  
  let isTooOld = false;
  if (issuedAt) {
    const tokenAge = now - (issuedAt * 1000);
    isTooOld = tokenAge > msalConfig.maxTokenAge;
  }

  return {
    isValid: timeUntilExpiry > 0 && !isTooOld,
    needsRefresh,
    isTooOld,
    timeUntilExpiry: Math.max(0, timeUntilExpiry)
  };
};

// ✅ Función para sanitizar scopes
export const sanitizeScopes = (requestedScopes: string[]): string[] => {
  const allowedScopes = new Set([
    ...msalConfig.scopes,
    'openid', 'profile', 'email', 'offline_access'
  ]);

  return requestedScopes.filter(scope => {
    const isAllowed = allowedScopes.has(scope);
    if (!isAllowed) {
      console.warn('[MsalSecurity] Scope no permitido:', scope);
    }
    return isAllowed;
  });
};

// ✅ Función para generar headers de seguridad
export const getSecurityHeaders = (): Record<string, string> => {
  const baseHeaders = {
    'X-Content-Type-Options': SECURITY_CONSTANTS.HEADERS.CONTENT_TYPE_OPTIONS,
    'X-Frame-Options': SECURITY_CONSTANTS.HEADERS.FRAME_OPTIONS,
    'X-XSS-Protection': SECURITY_CONSTANTS.HEADERS.XSS_PROTECTION,
    'Referrer-Policy': SECURITY_CONSTANTS.HEADERS.REFERRER_POLICY,
    'Permissions-Policy': SECURITY_CONSTANTS.HEADERS.PERMISSIONS_POLICY
  };

  if (!msalConfig.enableCSP) return baseHeaders;

  const cspDirectives = [
    `default-src ${SECURITY_CONSTANTS.CSP.DEFAULT_SRC}`,
    `connect-src ${SECURITY_CONSTANTS.CSP.DEFAULT_SRC} ${msalConfig.allowedDomains.map((d: string) => `https://*.${d} https://${d}`).join(' ')}`,
    `script-src ${SECURITY_CONSTANTS.CSP.SCRIPT_SRC}`,
    `style-src ${SECURITY_CONSTANTS.CSP.STYLE_SRC}`,
    `img-src ${SECURITY_CONSTANTS.CSP.IMG_SRC}`,
    `font-src ${SECURITY_CONSTANTS.CSP.FONT_SRC}`,
    `frame-ancestors ${SECURITY_CONSTANTS.CSP.FRAME_ANCESTORS}`,
    `base-uri ${SECURITY_CONSTANTS.CSP.BASE_URI}`,
    `form-action ${SECURITY_CONSTANTS.CSP.FORM_ACTION}`
  ];

  return {
    ...baseHeaders,
    'Content-Security-Policy': cspDirectives.join('; ')
  };
};

// ✅ Función para validar configuración MSAL
export const validateConfiguration = (): SecurityValidation => {
  const errors: string[] = [];
  const warnings: string[] = [];
  const config = msalConfig;

  // Validaciones críticas
  if (!config.clientId?.match(VALIDATION_CONSTANTS.PATTERNS.GUID)) {
    errors.push(VALIDATION_CONSTANTS.MESSAGES.INVALID_CLIENT_ID);
  }

  if (!config.tenantId?.match(VALIDATION_CONSTANTS.PATTERNS.GUID)) {
    errors.push(VALIDATION_CONSTANTS.MESSAGES.INVALID_TENANT_ID);
  }

  if (!config.redirectUri || !validateAllowedDomain(config.redirectUri)) {
    errors.push(VALIDATION_CONSTANTS.MESSAGES.INVALID_REDIRECT_URI);
  }

  if (!config.scopes?.length) {
    errors.push(VALIDATION_CONSTANTS.MESSAGES.MISSING_SCOPES);
  }

  // Validaciones de seguridad
  if (environment.production && !config.enableCSP) {
    warnings.push('CSP debería estar habilitado en producción');
  }

  if (config.tokenRefreshBuffer < TIME_CONSTANTS.MIN_TOKEN_REFRESH_BUFFER) {
    warnings.push('Token refresh buffer muy bajo (< 1 minuto)');
  }

  if (config.maxTokenAge > TIME_CONSTANTS.MAX_TOKEN_AGE_LIMIT) {
    warnings.push('Max token age muy alto (> 24 horas)');
  }

  const validation: SecurityValidation = {
    isValid: errors.length === 0,
    errors,
    warnings
  };

  // Actualizar estado usando signals
  securityState.set(validation);
  lastValidation.set(new Date());

  return validation;
};

// ✅ Función para limpiar datos sensibles
export const clearSensitiveData = (): void => {
  try {
    const storages = [sessionStorage, localStorage];
    
    storages.forEach(storage => {
      const msalKeys = Object.keys(storage).filter(key =>
        key.startsWith(SECURITY_CONSTANTS.STORAGE_PATTERNS.MSAL_PREFIX) ||
        key.includes(SECURITY_CONSTANTS.STORAGE_PATTERNS.TOKEN_PATTERN) ||
        key.includes(SECURITY_CONSTANTS.STORAGE_PATTERNS.ACCOUNT_PATTERN)
      );
      
      msalKeys.forEach(key => storage.removeItem(key));
    });

    //console.log('[MsalSecurity] Datos sensibles limpiados');
  } catch (error) {
    console.error('[MsalSecurity] Error al limpiar datos:', error);
  }
};

// ✅ Función de inicialización automática
export const initializeSecurity = (): SecurityValidation => {
  //console.log('[MsalSecurity] Inicializando validaciones de seguridad...');
  return validateConfiguration();
};

// ✅ Función para obtener estado completo de seguridad
export const getSecurityStatus = () => ({
  state: securityState(),
  isValid: isSecurityValid(),
  errors: securityErrors(),
  warnings: securityWarnings(),
  lastValidation: lastValidation()
});

// ✅ Inicialización automática al importar el módulo
initializeSecurity();

// ✅ Exportar todas las funciones como servicio funcional
export const MsalSecurityService = {
  // Estado reactivo
  securityState: securityState.asReadonly(),
  isSecurityValid,
  securityErrors,
  securityWarnings,
  lastValidation: lastValidation.asReadonly(),
  
  // Funciones de validación
  validateAllowedDomain,
  validateToken,
  sanitizeScopes,
  validateConfiguration,
  
  // Funciones de seguridad
  getSecurityHeaders,
  clearSensitiveData,
  getSecurityStatus,
  
  // Inicialización
  initialize: initializeSecurity
} as const;