/**
 * Utilidad para sanitizar datos antes de escribirlos en logs
 * Previene ataques de Log Forging mediante la sanitización de entrada de usuario
 */
export class LogSanitizer {
  /**
   * Sanitiza un valor cualquiera para uso seguro en logs
   * @param value - Valor a sanitizar
   * @returns Valor sanitizado como string
   */
  static sanitize(value: any): string {
    // Manejar valores null/undefined
    if (value === null || value === undefined) {
      return '[null]';
    }
    
    // Convertir a string de forma segura
    const stringValue = String(value);
    
    // Aplicar sanitización
    return stringValue
      .replace(/[\r\n\t]/g, '_')           // Reemplazar saltos de línea y tabs por guión bajo
      .replace(/[\x00-\x1F\x7F]/g, '')    // Eliminar caracteres de control ASCII
      .replace(/[<>'"&]/g, match => {     // Escapar caracteres HTML peligrosos
        const escapeMap: Record<string, string> = {
          '<': '&lt;',
          '>': '&gt;',
          '"': '&quot;',
          "'": '&#x27;',
          '&': '&amp;'
        };
        return escapeMap[match] || match;
      })
      .substring(0, 1000); // Limitar longitud para prevenir ataques DoS
  }
  
  /**
   * Sanitiza un objeto completo para logging
   * @param obj - Objeto a sanitizar
   * @returns Objeto con todas las propiedades sanitizadas
   */
  static sanitizeObject(obj: Record<string, any>): Record<string, string> {
    const sanitized: Record<string, string> = {};
    
    for (const [key, value] of Object.entries(obj)) {
      sanitized[this.sanitize(key)] = this.sanitize(value);
    }
    
    return sanitized;
  }
  
  /**
   * Sanitiza una URL para logging seguro
   * @param url - URL a sanitizar
   * @returns URL sanitizada
   */
  static sanitizeUrl(url: string): string {
    try {
      const urlObj = new URL(url);
      // Mantener solo protocolo, host y pathname, eliminar query params sensibles
      return this.sanitize(`${urlObj.protocol}//${urlObj.host}${urlObj.pathname}`);
    } catch {
      // Si no es una URL válida, aplicar sanitización general
      return this.sanitize(url);
    }
  }
  
  /**
   * Sanitiza parámetros de consulta HTTP
   * @param params - String de parámetros
   * @returns Parámetros sanitizados
   */
  static sanitizeParams(params: string): string {
    if (!params || params.trim() === '') {
      return '[empty]';
    }
    
    // Sanitizar parámetros pero mantener estructura básica
    return this.sanitize(params)
      .replace(/([&=])/g, '$1') // Mantener separadores de parámetros
      .substring(0, 500); // Limitar longitud específica para parámetros
  }
}