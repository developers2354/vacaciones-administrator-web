# Interceptores y Servicios HTTP

## 🎯 Objetivo

Sistema de interceptores HTTP que proporciona **autenticación automática**, **cache inteligente** y **reintentos** para APIs locales.

## 🏗️ Arquitectura

```mermaid
graph TB
    A[HTTP Request] --> B[API Auth Interceptor]
    B --> C[Token + Cache]
    C --> D[API Call]
    D --> E[Response]
```

## 🔧 API Auth Interceptor

### Interceptor Funcional
```typescript
export const apiAuthInterceptor: HttpInterceptorFn = (req, next) => {
  // Excluir Microsoft Graph
  if (req.url.includes('graph.microsoft.com')) {
    return next(req);
  }
  
  return getAccessToken(['User.Read']).pipe(
    switchMap(token => {
      const authReq = req.clone({
        setHeaders: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json'
        }
      });
      return next(authReq);
    })
  );
};
```

### Características
- **Filtrado inteligente**: Excluye Microsoft Graph automáticamente
- **Token automático**: Inyecta Bearer token
- **Reintentos**: 3 intentos con delay
- **Cache integration**: Almacena respuestas GET

## 💾 API Cache Service

### Cache con Signals
```typescript
const cacheStore = signal<Map<string, CacheEntry>>(new Map());
const cacheMetrics = signal<CacheMetrics>({
  hits: 0,
  misses: 0,
  hitRate: 0
});

export const cacheSize = computed(() => cacheStore().size);
export const hitRate = computed(() => {
  const metrics = cacheMetrics();
  return metrics.totalRequests > 0 ? metrics.hits / metrics.totalRequests : 0;
});
```

### API Principal
```typescript
// Obtener del cache
const cached = ApiCacheService.get<UserData>('user_profile');

// Guardar en cache
ApiCacheService.set('user_profile', userData, 300000); // 5 min TTL

// Cache con Observable
const data$ = ApiCacheService.cache(
  'api_users',
  http.get<User[]>('/api/users'),
  600000 // 10 min TTL
);
```

## 🎯 Características Técnicas

### Interceptor Funcional
- **Sintaxis moderna**: HttpInterceptorFn
- **Tree-shakeable**: Optimización de bundle
- **Composable**: Fácil combinación

### Cache Inteligente
- **TTL automático**: Expiración configurable
- **Límite**: Máximo 100 entradas, LRU eviction
- **Métricas**: Hit rate en tiempo real
- **Pattern matching**: Clear por regex

### Error Handling
```typescript
catchError(error => {
  MsalErrorHandler.handle(error, `ApiAuthInterceptor - ${req.method} ${req.url}`);
  return throwError(() => error);
})
```

### Retry Logic
```typescript
retry({
  count: 3,
  delay: 1000
})
```

## 🔄 Flujo

1. **Request**: HTTP iniciado
2. **Interceptor**: Procesa request
3. **Cache Check**: Verifica cache GET
4. **Token**: Agrega Bearer token
5. **API Call**: Ejecuta con auth
6. **Cache Store**: Almacena si cacheable
7. **Response**: Retorna datos

## 📊 Métricas

```typescript
// Métricas en tiempo real
const metrics = ApiCacheService.metrics();
console.log(`Hit Rate: ${ApiCacheService.hitRate()}`);
console.log(`Cache Size: ${ApiCacheService.cacheSize()}`);
```

## 🛠️ Configuración

```typescript
// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(
      withInterceptors([apiAuthInterceptor])
    )
  ]
};

// Cache config
ApiCacheService.updateConfig({
  defaultTtl: 300000,     // 5 min
  maxEntries: 100,        // Max entries
  enableMetrics: true     // Enable metrics
});
```

## 🎯 Beneficios

- **Performance**: Cache reduce requests
- **Seguridad**: Autenticación automática
- **Confiabilidad**: Reintentos automáticos
- **Monitoreo**: Métricas en tiempo real
