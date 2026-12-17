import { computed, signal } from '@angular/core';
import { Observable, of, timer } from 'rxjs';
import { tap, shareReplay } from 'rxjs/operators';
import { CacheEntry, CacheConfig, CacheMetrics } from '../models/cache.model';
import { environment } from '../../../environments/environment';

/**
 * Sistema de cache inteligente para optimizar llamadas a API local
 */

// ✅ Configuración por defecto usando valores del environment
const DEFAULT_CONFIG: CacheConfig = {
  defaultTtl: environment.authIdp.MSID.profileCacheTTL, // Usar TTL del environment
  maxEntries: 100,
  enableCompression: false,
  enableMetrics: true
};

// ✅ Estado del cache usando signals
const cacheStore = signal<Map<string, CacheEntry>>(new Map());
const cacheConfig = signal<CacheConfig>(DEFAULT_CONFIG);
const cacheMetrics = signal<CacheMetrics>({
  hits: 0,
  misses: 0,
  totalRequests: 0,
  hitRate: 0,
  cacheSize: 0
});

// ✅ Computed signals para acceso reactivo
export const cacheSize = computed(() => cacheStore().size);

// ✅ Función para generar clave de cache
const generateCacheKey = (url: string, params?: Record<string, any>): string => {
  const baseKey = url.replace(/[^a-zA-Z0-9]/g, '_');
  if (!params) return baseKey;
  
  const paramString = Object.keys(params)
    .sort()
    .map(key => `${key}=${JSON.stringify(params[key])}`)
    .join('&');
  
  return `${baseKey}_${btoa(paramString).replace(/[^a-zA-Z0-9]/g, '')}`;
};

// ✅ Función para verificar si una entrada está expirada
const isExpired = (entry: CacheEntry): boolean => {
  return Date.now() - entry.timestamp > entry.ttl;
};

// ✅ Función para actualizar métricas
const updateMetrics = (isHit: boolean): void => {
  const current = cacheMetrics();
  const newMetrics: CacheMetrics = {
    hits: current.hits + (isHit ? 1 : 0),
    misses: current.misses + (isHit ? 0 : 1),
    totalRequests: current.totalRequests + 1,
    hitRate: 0, // Se calculará en computed
    cacheSize: cacheStore().size
  };
  
  cacheMetrics.set(newMetrics);
};

// ✅ Función para obtener datos del cache
export const getFromCache = <T>(key: string): T | null => {
  const store = cacheStore();
  const entry = store.get(key);
  
  if (!entry) {
    updateMetrics(false);
    return null;
  }
  
  if (isExpired(entry)) {
    store.delete(key);
    cacheStore.set(new Map(store));
    updateMetrics(false);
    return null;
  }
  
  updateMetrics(true);
  return entry.data as T;
};
export const hitRate = computed(() => {
  const metrics = cacheMetrics();
  return metrics.totalRequests > 0 ? metrics.hits / metrics.totalRequests : 0;
});
export const cacheEntries = computed(() => Array.from(cacheStore().values()));
// ✅ Función para guardar en cache
export const setCache = <T>(key: string, data: T, ttl?: number): void => {
  const store = cacheStore();
  const config = cacheConfig();
  
  // Verificar límite de entradas
  if (store.size >= config.maxEntries) {
    // Eliminar la entrada más antigua
    const oldestKey = Array.from(store.keys())[0];
    store.delete(oldestKey);
  }
  
  const entry: CacheEntry<T> = {
    data,
    timestamp: Date.now(),
    ttl: ttl || config.defaultTtl,
    key
  };
  
  store.set(key, entry);
  cacheStore.set(new Map(store));
};

// ✅ Función para cache con Observable
export const cacheObservable = <T>(
  key: string,
  source$: Observable<T>,
  ttl?: number
): Observable<T> => {
  const cached = getFromCache<T>(key);
  
  if (cached !== null) {
    return of(cached);
  }
  
  return source$.pipe(
    tap(data => setCache(key, data, ttl)),
    shareReplay(1)
  );
};

// ✅ Función para limpiar cache
export const clearCache = (pattern?: string): void => {
  const store = cacheStore();
  
  if (!pattern) {
    store.clear();
  } else {
    const regex = new RegExp(pattern);
    Array.from(store.keys())
      .filter(key => regex.test(key))
      .forEach(key => store.delete(key));
  }
  
  cacheStore.set(new Map(store));
};


// ✅ Exportar servicio funcional
export const ApiCacheService = {
  // Estado reactivo
  cacheSize,
  hitRate,
  cacheEntries,
  metrics: cacheMetrics.asReadonly(),
  
  // Funciones principales
  get: getFromCache,
  set: setCache,
  cache: cacheObservable,
  clear: clearCache,
  
  // Utilidades
  generateKey: generateCacheKey,
  updateConfig: (config: Partial<CacheConfig>) => {
    cacheConfig.update(current => ({ ...current, ...config }));
  }
} as const;