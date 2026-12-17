/**
 * Entrada de cache con datos y metadatos
 */
export interface CacheEntry<T = any> {
  data: T;
  timestamp: number;
  ttl: number;
  key: string;
}

/**
 * Configuración del sistema de cache
 */
export interface CacheConfig {
  defaultTtl: number;
  maxEntries: number;
  enableCompression: boolean;
  enableMetrics: boolean;
}

/**
 * Métricas de rendimiento del cache
 */
export interface CacheMetrics {
  hits: number;
  misses: number;
  totalRequests: number;
  hitRate: number;
  cacheSize: number;
}