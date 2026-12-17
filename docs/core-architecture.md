# Core - Arquitectura y Servicios

## 📋 Descripción General

El módulo **Core** contiene la funcionalidad central del framework, implementando una arquitectura Signal-First con servicios, factories, modelos e interceptores que proporcionan la base para toda la aplicación.

## 🏗️ Arquitectura Signal-First

### Principios Fundamentales
- **Estado Reactivo**: Gestión de estado con Angular Signals
- **Inmutabilidad**: Estado inmutable por defecto
- **Computed Values**: Valores derivados automáticamente
- **Effects**: Efectos secundarios controlados

### Estructura de Signals
```
src/app/core/signals/
├── app-settings/           # Configuración global de la aplicación
├── load-tracker/           # Estado de carga y progreso
├── sidebar-state/          # Estado del sidebar
└── user-profile/           # Perfil de usuario y autenticación
```

## 🔧 Servicios Principales

### Layout Service
- **Archivo**: [`layout.service.ts`](../src/app/core/services/layout.service.ts)
- **Propósito**: Gestión dinámica de layouts
- **Características**:
  - Cambio automático de layout según la ruta
  - Soporte para layouts: `simple` y `full`
  - Signals reactivos para estado del layout

### MSAL Auth Service
- **Archivo**: [`msal-auth.service.ts`](../src/app/core/services/msal-auth.service.ts)
- **Propósito**: API pública para autenticación
- **Funciones principales**:
  - `loginRedirect()`: Inicio de sesión
  - `logout()`: Cierre de sesión
  - `loadUserProfile()`: Carga de perfil de usuario
  - `getAccessToken()`: Obtención de tokens

### Performance Monitor Service
- **Archivo**: [`performance-monitor.service.ts`](../src/app/core/services/performance-monitor.service.ts)
- **Propósito**: Monitoreo de Core Web Vitals
- **Métricas monitoreadas**:
  - LCP (Largest Contentful Paint)
  - FID (First Input Delay)
  - CLS (Cumulative Layout Shift)
  - Métricas personalizadas

### API Cache Service
- **Archivo**: [`api-cache.service.ts`](../src/app/core/services/api-cache.service.ts)
- **Propósito**: Sistema de cache inteligente para APIs
- **Características**:
  - Cache en memoria con TTL
  - Métricas de hit rate
  - Limpieza automática

## 🏭 Factories (Providers Funcionales)

### App Settings Factory
- **Archivo**: [`app-settings.factory.ts`](../src/app/core/factories/app-settings.factory.ts)
- **Función**: `provideAppSettings()`
- **Propósito**: Inicialización de configuración global

### MSAL Factory
- **Archivo**: [`msid.factory.ts`](../src/app/core/factories/msid.factory.ts)
- **Función**: `provideMsal()`
- **Propósito**: Configuración completa de Microsoft Entra ID
- **Incluye**:
  - Instancia MSAL singleton
  - Configuración de interceptor
  - Configuración de guard

### Layout Factory
- **Archivo**: [`layout.factory.ts`](../src/app/core/factories/layout.factory.ts)
- **Función**: `provideLayout()`
- **Propósito**: Inicialización del sistema de layouts

### Monitoring Factory
- **Archivo**: [`monitoring.factory.ts`](../src/app/core/factories/monitoring.factory.ts)
- **Función**: `provideMonitoring()`
- **Propósito**: Configuración de monitoreo de performance

## 📊 Modelos de Datos

### App Settings Model
```typescript
interface AppSettings {
  haveMenu: boolean;
  navbarMenuApi: string;
  sidebarMenuApi: string;
  webApiBaseUrl: string;
  navbarStyle: string;
  companyName: string;
  appName: string;
  appLogo: string;
  footerTitle: string;
  [key: string]: any;
}
```

### MSAL Profile Model
```typescript
interface MsalProfile {
  id: string;
  displayName: string;
  mail: string;
  userPrincipalName: string;
  givenName?: string;
  surname?: string;
  jobTitle?: string;
  employeeId?: string;
  department?: string;
  companyName?: string;
}
```

### Menu Model
```typescript
interface MenuOptionModel {
  name: string;
  url: string;
  icon: string;
  badge?: BadgeModel;
  children?: Array<SubMenuOptionModel>;
}
```

## 🔒 Interceptores

### API Auth Interceptor
- **Archivo**: [`api-auth.interceptor.ts`](../src/app/core/interceptors/api-auth.interceptor.ts)
- **Tipo**: Functional Interceptor
- **Propósito**: Autenticación automática para APIs locales
- **Características**:
  - Exclusión de Microsoft Graph APIs
  - Agregado automático de tokens Bearer
  - Sistema de reintentos
  - Integración con cache

## 🚀 Uso y Configuración

### Configuración en app.config.ts
```typescript
export const appConfig: ApplicationConfig = {
  providers: [
    provideAppSettings(),
    provideLoadTracker(),
    provideSecureStorage(),
    provideLayout(),
    provideMonitoring(),
    provideMsal(),
    // ... otros providers
  ]
};
```

### Uso de Signals en Componentes
```typescript
import { msalProfileSignal, userDisplayName } from './core/signals';

@Component({...})
export class MyComponent {
  profile = msalProfileSignal;
  displayName = userDisplayName;
}
```

## 📈 Beneficios de la Arquitectura

1. **Performance**: Signals optimizan re-renderizado
2. **Mantenibilidad**: Separación clara de responsabilidades
3. **Escalabilidad**: Fácil extensión de funcionalidades
4. **Testing**: Servicios y signals fáciles de testear
5. **Type Safety**: TypeScript en toda la arquitectura