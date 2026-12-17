import { Injectable } from '@angular/core';

/**
 * Servicio para generación segura de números aleatorios y strings
 * Utiliza Web Crypto API en lugar de Math.random() para mayor seguridad
 */
@Injectable({
  providedIn: 'root'
})
export class SecureRandomService {

  /**
   * Genera un string aleatorio seguro usando Web Crypto API
   * @param length Longitud del string a generar
   * @param charset Conjunto de caracteres a usar (por defecto alfanumérico)
   * @returns String aleatorio seguro
   */
  generateSecureString(length: number, charset: string = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'): string {
    if (!window.crypto || !window.crypto.getRandomValues) {
      throw new Error('Web Crypto API no está disponible en este navegador');
    }

    const array = new Uint8Array(length);
    window.crypto.getRandomValues(array);
    
    return Array.from(array, byte => charset[byte % charset.length]).join('');
  }

  /**
   * Genera un ID único seguro para errores
   * @param prefix Prefijo para el ID
   * @returns ID único seguro
   */
  generateSecureErrorId(prefix: string = 'error'): string {
    const timestamp = Date.now();
    const randomPart = this.generateSecureString(9, 'abcdefghijklmnopqrstuvwxyz0123456789');
    return `${prefix}_${timestamp}_${randomPart}`;
  }

  /**
   * Genera un ID de sesión seguro
   * @param prefix Prefijo para el ID de sesión
   * @param randomLength Longitud de la parte aleatoria
   * @returns ID de sesión seguro
   */
  generateSecureSessionId(prefix: string = 'session', randomLength: number = 16): string {
    const timestamp = Date.now();
    const randomPart = this.generateSecureString(randomLength, 'abcdefghijklmnopqrstuvwxyz0123456789');
    return `${prefix}_${timestamp}_${randomPart}`;
  }

  /**
   * Genera un array de bytes aleatorios seguros
   * @param length Número de bytes a generar
   * @returns Uint8Array con bytes aleatorios
   */
  generateSecureBytes(length: number): Uint8Array {
    if (!window.crypto || !window.crypto.getRandomValues) {
      throw new Error('Web Crypto API no está disponible en este navegador');
    }

    const array = new Uint8Array(length);
    window.crypto.getRandomValues(array);
    return array;
  }

  /**
   * Genera un número entero aleatorio seguro en un rango
   * @param min Valor mínimo (inclusivo)
   * @param max Valor máximo (exclusivo)
   * @returns Número entero aleatorio seguro
   */
  generateSecureInteger(min: number, max: number): number {
    if (min >= max) {
      throw new Error('El valor mínimo debe ser menor que el máximo');
    }

    const range = max - min;
    const bytesNeeded = Math.ceil(Math.log2(range) / 8);
    const maxValid = Math.floor(256 ** bytesNeeded / range) * range;

    let randomValue: number;
    do {
      const randomBytes = this.generateSecureBytes(bytesNeeded);
      randomValue = randomBytes.reduce((acc, byte, index) => acc + byte * (256 ** index), 0);
    } while (randomValue >= maxValid);

    return min + (randomValue % range);
  }

  /**
   * Genera un número decimal aleatorio seguro entre 0 y 1
   * @returns Número decimal aleatorio seguro
   */
  generateSecureFloat(): number {
    const bytes = this.generateSecureBytes(4);
    const uint32 = new Uint32Array(bytes.buffer)[0];
    return uint32 / (0xFFFFFFFF + 1);
  }

  /**
   * Genera un UUID v4 seguro
   * @returns UUID v4 string
   */
  generateSecureUUID(): string {
    if (!window.crypto || !window.crypto.getRandomValues) {
      throw new Error('Web Crypto API no está disponible en este navegador');
    }

    // Generar 16 bytes aleatorios
    const bytes = this.generateSecureBytes(16);
    
    // Configurar versión (4) y variante (RFC 4122)
    bytes[6] = (bytes[6] & 0x0f) | 0x40; // Versión 4
    bytes[8] = (bytes[8] & 0x3f) | 0x80; // Variante RFC 4122

    // Convertir a string hexadecimal con guiones
    const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
    return [
      hex.substring(0, 8),
      hex.substring(8, 12),
      hex.substring(12, 16),
      hex.substring(16, 20),
      hex.substring(20, 32)
    ].join('-');
  }

  /**
   * Verifica si Web Crypto API está disponible
   * @returns true si está disponible, false en caso contrario
   */
  isWebCryptoAvailable(): boolean {
    return !!(window.crypto && window.crypto.getRandomValues);
  }

  /**
   * Genera un token seguro para CSP nonce
   * @param length Longitud del token
   * @returns Token base64 seguro
   */
  generateSecureNonce(length: number = 16): string {
    const bytes = this.generateSecureBytes(length);
    return btoa(String.fromCharCode(...bytes));
  }
}