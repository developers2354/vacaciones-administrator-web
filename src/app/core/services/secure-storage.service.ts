import { environment } from '../../../environments/environment';

let derivedKeyPromise: Promise<CryptoKey> | null = null;

/**
 * Verifica disponibilidad del entorno de navegador
 */
function getIsBrowser(): boolean {
  return typeof window !== 'undefined' && typeof sessionStorage !== 'undefined';
}

/**
 * Obtiene la configuración de seguridad desde environment
 */
function getSecurityConfig() {
  return environment.security.crypto;
}

/**
 * Deriva clave criptográfica usando appId y salt mediante PBKDF2
 */
async function getDerivedKey(): Promise<CryptoKey> {
  if (derivedKeyPromise) return derivedKeyPromise;

  const config = getSecurityConfig();
  const encoder = new TextEncoder();
  const pps = environment.appId;
  const salt = encoder.encode(config.saltText);

  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    encoder.encode(pps),
    'PBKDF2',
    false,
    config.keyUsages.import
  );

  derivedKeyPromise = crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt,
      iterations: config.iterations,
      hash: 'SHA-256'
    },
    keyMaterial,
    { name: 'AES-GCM', length: 256 },
    false,
    config.keyUsages.derive
  );

  return derivedKeyPromise;
}

/**
 * Genera vector de inicialización aleatorio
 */
function generateIV(): Uint8Array {
  const config = getSecurityConfig();
  const iv = new Uint8Array(config.ivLength);
  return crypto.getRandomValues(iv);
}

/**
 * Codifica string a ArrayBuffer
 */
function encode(str: string): ArrayBuffer {
  return new TextEncoder().encode(str).buffer;
}

/**
 * Decodifica ArrayBuffer a string
 */
function decode(buffer: ArrayBuffer): string {
  return new TextDecoder().decode(buffer);
}

/**
 * Convierte ArrayBuffer a string base64
 */
function toBase64(buffer: ArrayBuffer): string {
  const bytes = new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

/**
 * Convierte string base64 a ArrayBuffer
 */
function fromBase64(base64: string): ArrayBuffer {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes.buffer;
}

/**
 * Encripta valor usando AES-GCM
 */
async function encrypt(value: string): Promise<string> {
  const iv = generateIV();
  const key = await getDerivedKey();
  const data = encode(value);

  const encrypted = await crypto.subtle.encrypt(
    { name: 'AES-GCM', iv: iv as unknown as ArrayBuffer },
    key,
    data
  );

  const combined = new Uint8Array(iv.length + encrypted.byteLength);
  combined.set(iv, 0);
  combined.set(new Uint8Array(encrypted), iv.length);

  return toBase64(combined.buffer);
}

/**
 * Desencripta valor base64 usando AES-GCM
 */
async function decrypt(value: string): Promise<string> {
  const config = getSecurityConfig();
  const data = fromBase64(value);
  const iv = new Uint8Array(data.slice(0, config.ivLength));
  const ciphertext = data.slice(config.ivLength);
  const key = await getDerivedKey();

  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: iv as unknown as ArrayBuffer },
    key,
    ciphertext
  );

  return decode(decrypted);
}

/**
 * API pública del servicio de almacenamiento seguro
 */
export const secureStorageService = {
  async setItem(key: string, value: any): Promise<void> {
    if (!getIsBrowser()) return;

    try {
      const config = getSecurityConfig();
      const valueStr = typeof value === 'string' ? value : JSON.stringify(value);
      const encrypted = await encrypt(valueStr);
      sessionStorage.setItem(config.keyPrefix + key, encrypted);
    } catch (error) {
      console.error(`[SecureStorage] Error al guardar ${key} en sessionStorage`, error);
    }
  },

  async getItem<T>(key: string, defaultValue?: T): Promise<T | undefined> {
    if (!getIsBrowser()) return defaultValue;

    try {
      const config = getSecurityConfig();
      const encrypted = sessionStorage.getItem(config.keyPrefix + key);
      if (!encrypted) return defaultValue;

      const decrypted = await decrypt(encrypted);
      try {
        return JSON.parse(decrypted) as T;
      } catch {
        return decrypted as unknown as T;
      }
    } catch (error) {
      console.error(`[SecureStorage] Error al leer ${key} de sessionStorage`, error);
      return defaultValue;
    }
  },

  removeItem(key: string): void {
    if (!getIsBrowser()) return;
    const config = getSecurityConfig();
    sessionStorage.removeItem(config.keyPrefix + key);
  }
} as const;
