# Sistema de Almacenamiento Seguro

## 🎯 Objetivo

Almacenamiento cifrado con **AES-GCM + PBKDF2** que usa el `appId` como base criptográfica para proteger datos sensibles en sessionStorage con API funcional moderna.

## 🔐 Arquitectura Criptográfica

```mermaid
graph LR
    A[appId] --> B[PBKDF2 100k iter]
    B --> C[AES-256 Key]
    D[Datos] --> E[AES-GCM + IV]
    C --> E
    E --> F[Base64 + Prefijo]
    F --> G[sessionStorage]
```

## 🔑 API Funcional

```typescript
import { secureStorageService } from '../core/services';

// Guardar cualquier tipo de dato
await secureStorageService.setItem('token', 'abc123');
await secureStorageService.setItem('prefs', { theme: 'dark' });

// Recuperar con tipos y defaults
const token = await secureStorageService.getItem<string>('token');
const theme = await secureStorageService.getItem('theme', 'light');

// Eliminar
secureStorageService.removeItem('token');
```

## 🛡️ Características Únicas

### Derivación de Claves Inteligente
```typescript
// Clave derivada UNA sola vez por sesión
let derivedKeyPromise: Promise<CryptoKey> | null = null;

// Configuración robusta
const CONFIG = {
  keyPrefix: 'secure__',
  iterations: 100_000,        // Resistente a fuerza bruta
  ivLength: 12               // 96 bits para GCM
};
```

### Serialización Automática
```typescript
// Detecta automáticamente strings vs objetos
await secureStorageService.setItem('complex', {
  token: 'jwt',
  expires: Date.now(),
  permissions: ['read', 'write']
});

// Deserialización tipada automática
const data = await secureStorageService.getItem<ComplexType>('complex');
```

### Manejo de Errores Robusto
```typescript
// Retorna default si hay error de desencriptación
const result = await secureStorageService.getItem('corrupted', 'fallback');
// Si datos corruptos o clave incorrecta → 'fallback'
```

## 💻 Casos de Uso Específicos

### Tokens de Sesión
```typescript
interface UserSession {
  accessToken: string;
  refreshToken: string;
  expiresAt: number;
}

await secureStorageService.setItem<UserSession>('session', {
  accessToken: 'jwt-token',
  refreshToken: 'refresh-token', 
  expiresAt: Date.now() + 3600000
});
```

### Preferencias de Usuario
```typescript
await secureStorageService.setItem('userPrefs', {
  theme: 'dark',
  language: 'es',
  notifications: true
});
```

### Cache Temporal Seguro
```typescript
// Datos sensibles que se limpian al cerrar pestaña
await secureStorageService.setItem('tempData', sensitiveApiResponse);
```

## 🔍 Herramientas de Desarrollo

### Visualización en Tools Page
```typescript
// Inspecciona almacenamiento seguro en desarrollo
public async refreshStorageView(): Promise<void> {
  // Muestra claves 'secure__*' con contenido desencriptado
  for (let key of sessionStorage) {
    if (key.startsWith('secure__')) {
      const decrypted = await secureStorageService.getItem(originalKey);
      // Muestra encrypted vs decrypted
    }
  }
}
```

### Debug en Consola
```typescript
// Ver datos encriptados
Object.keys(sessionStorage)
  .filter(k => k.startsWith('secure__'))
  .forEach(k => console.log(k, sessionStorage.getItem(k)));
```

## ⚡ Ventajas Técnicas

### Seguridad
- **AES-GCM**: Encriptación + autenticación integrada
- **IV aleatorio**: Único por operación
- **PBKDF2**: 100k iteraciones contra ataques
- **Prefijo único**: Evita colisiones

### Performance
- **Clave única**: Derivada una vez por sesión
- **Browser-only**: Detección automática de entorno
- **Graceful fallback**: No opera en SSR

### UX
- **sessionStorage**: Auto-limpieza al cerrar pestaña
- **API simple**: Tres métodos principales
- **Tipos automáticos**: TypeScript completo
- **Error handling**: Valores por defecto automáticos

## 🚨 Limitaciones

- **Clave base**: Basada en `appId` (no secreto de usuario)
- **Contexto seguro**: Requiere HTTPS para Web Crypto API
- **Browser only**: No funciona en SSR/Node.js
- **sessionStorage**: Limitado a ~5MB por dominio