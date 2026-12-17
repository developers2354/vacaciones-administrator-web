/**
 * Exportaciones centralizadas de todas las constantes
 */

// Importar todas las constantes
import { TIME_CONSTANTS } from './time.constants';
import { PERFORMANCE_CONSTANTS } from './performance.constants';
import { SECURITY_CONSTANTS } from './security.constants';
import { API_CONSTANTS } from './api.constants';
import { ERROR_CONSTANTS } from './error.constants';
import { VALIDATION_CONSTANTS } from './validation.constants';

// Exportar todas las constantes
export { TIME_CONSTANTS } from './time.constants';
export { PERFORMANCE_CONSTANTS } from './performance.constants';
export { SECURITY_CONSTANTS } from './security.constants';
export { API_CONSTANTS } from './api.constants';
export { ERROR_CONSTANTS } from './error.constants';
export { VALIDATION_CONSTANTS } from './validation.constants';
export { USER_MESSAGES } from './user-messages.constants';

// Exportar constantes agrupadas para facilidad de uso
export const APP_CONSTANTS = {
  TIME: TIME_CONSTANTS,
  PERFORMANCE: PERFORMANCE_CONSTANTS,
  SECURITY: SECURITY_CONSTANTS,
  API: API_CONSTANTS,
  ERROR: ERROR_CONSTANTS,
  VALIDATION: VALIDATION_CONSTANTS
} as const;

// Re-exportar tipos útiles
export type TimeConstant = typeof TIME_CONSTANTS;
export type PerformanceConstant = typeof PERFORMANCE_CONSTANTS;
export type SecurityConstant = typeof SECURITY_CONSTANTS;
export type ApiConstant = typeof API_CONSTANTS;
export type ErrorConstant = typeof ERROR_CONSTANTS;
export type ValidationConstant = typeof VALIDATION_CONSTANTS;