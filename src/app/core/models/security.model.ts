/**
 * Validación de token MSAL
 */
export interface TokenValidation {
  isValid: boolean;
  needsRefresh: boolean;
  isTooOld: boolean;
  timeUntilExpiry: number;
}

/**
 * Validación de seguridad general
 */
export interface SecurityValidation {
  isValid: boolean;
  errors: string[];
  warnings: string[];
}