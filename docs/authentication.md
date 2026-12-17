# Autenticación MSAL - Microsoft Entra ID

## 📋 Descripción General

Sistema de autenticación empresarial integrado con **Microsoft Entra ID** usando MSAL Angular. Proporciona Single Sign-On (SSO), gestión automática de tokens y sincronización con Microsoft Graph API.

## 🔧 Configuración

### Variables de Entorno
```typescript
// src/environments/environment.ts
authIdp: {
  MSID: {
    tenantId: '76d81621-b9a9-4786-bb8f-a2efa839eee2',
    clientId: '11a7a763-48d7-4e32-819e-55fd5b7be8c1',
    authorityUrl: 'https://login.microsoftonline.com',
    redirectUri: 'http://localhost:4200',
    graphUrl: 'https://graph.microsoft.com',
    scopes: ['User.Read'],
    profileCacheTTL: 300000,
    cacheLocation: 'sessionStorage'
  }
}
```

### Factory de Configuración
- **Archivo**: [`msid.factory.ts`](../src/app/core/factories/msid.factory.ts)
- **Función**: `provideMsal()`
- **Incluye**: Instancia MSAL, interceptor, guard, inicialización automática

## 🔐 Servicios de Autenticación

### MSAL Auth Service
**Archivo**: [`msal-auth.service.ts`](../src/app/core/services/msal-auth.service.ts)

#### Funciones Principales
```typescript
loginRedirect(): void                    // Inicio de sesión
logout(): void                          // Cierre de sesión
loadUserProfile(): void                 // Carga manual del perfil
getAccessToken(scopes?: string[]): Promise<string>  // Obtener token
isAuthenticated(): boolean              // Verificar autenticación
getActiveAccountInfo(): any             // Obtener cuenta activa
```

## 📊 Signals de Usuario

### User Profile Signal
**Archivo**: [`user-profile.signal.ts`](../src/app/core/signals/user-profile/user-profile.signal.ts)

#### Signals Principales
```typescript
// Estado del perfil MSAL
msalProfileSignal: Signal<MsalProfile | null>
userDisplayName: Signal<string>
userInitials: Signal<string>
isUserAuthenticated: Signal<boolean>

// Estado de carga
isLoadingProfile: Signal<boolean>
profileError: Signal<string | null>

// Datos del API local
userApiDataSignal: Signal<UserApi | null>
completeUserProfile: Signal<CombinedUserProfile>
```

#### Acciones Principales
```typescript
setMsalProfile(profile: MsalProfile | null): void
setLoadingProfile(loading: boolean): void
setUserApiData(userData: UserApi | null): void
resetAllUserState(): void
```

## 🛡️ Protección de Rutas

### MSAL Guard
```typescript
// app.routes.ts
{
  path: 'home',
  canActivate: [MsalGuard],
  loadComponent: () => import('./features/home-page/home-page'),
  data: { layout: 'full' }
}
```

## 📱 Uso en Componentes

### Ejemplo Básico
```typescript
import { Component } from '@angular/core';
import { loginRedirect, logout } from '../../core/services';
import { msalProfileSignal, userDisplayName } from '../../core/signals';

@Component({
  selector: 'app-example',
  template: `
    @if (profile()) {
      <p>Bienvenido, {{ displayName() }}!</p>
      <button (click)="logout()">Cerrar Sesión</button>
    } @else {
      <button (click)="login()">Iniciar Sesión</button>
    }
  `
})
export class ExampleComponent {
  profile = msalProfileSignal;
  displayName = userDisplayName;

  login() { loginRedirect(); }
  logout() { logout(); }
}
```

### Ejemplo con Estados de Carga
```typescript
@Component({
  selector: 'app-profile',
  template: `
    @switch (profileStatus()) {
      @case ('loading') { <p>Cargando perfil...</p> }
      @case ('error') { <p>Error: {{ profileError() }}</p> }
      @case ('loaded') {
        <div>
          <h3>{{ userDisplayName() }}</h3>
          <p>{{ profile()?.mail }}</p>
        </div>
      }
    }
  `
})
export class ProfileComponent {
  profile = msalProfileSignal;
  profileStatus = profileStatus;
  profileError = profileError;
  userDisplayName = userDisplayName;
}
```

## 🔄 Interceptor MSAL

### Configuración Automática
```typescript
// Recursos protegidos configurados automáticamente
const protectedResourceMap = new Map<string, Array<string>>();
protectedResourceMap.set('https://graph.microsoft.com/v1.0/me', ['User.Read']);
protectedResourceMap.set('https://graph.microsoft.com/v1.0/users', ['User.ReadBasic.All']);
```

### Exclusiones
- APIs locales (manejadas por API Auth Interceptor)
- Recursos públicos
- URLs de configuración

## 🚀 Características Avanzadas

### Cache de Perfil
- TTL configurable (por defecto 5 minutos)
- Almacenamiento en sessionStorage
- Limpieza automática al cerrar sesión

### Manejo de Errores
- Errores de red manejados automáticamente
- Reintentos automáticos para tokens
- Logging detallado en desarrollo

### Integración con API Local
- Carga automática de datos del empleado
- Combinación de perfil MSAL y datos locales
- Estados de carga independientes

## 📈 Beneficios

1. **Seguridad**: Autenticación empresarial robusta
2. **UX**: Single Sign-On sin interrupciones
3. **Performance**: Cache inteligente de tokens y perfiles
4. **Mantenibilidad**: Arquitectura Signal-First
5. **Escalabilidad**: Fácil extensión de scopes y permisos
