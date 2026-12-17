# Sistema de Configuración de Aplicación

## 🎯 Objetivo

Sistema de configuración dinámica que carga settings desde API externa al inicializar la aplicación, proporcionando branding, URLs de servicios y configuración de UI usando **Signals** para estado reactivo.

## 🏗️ Arquitectura

```mermaid
graph LR
    A[App Init] --> B[Config API]
    B --> C[App Settings Signal]
    C --> D[UI Reactive Update]
    
    subgraph "Config Sources"
        E[Local JSON]
        F[Remote API]
        G[Environment URL]
    end
    
    B --> E
    B --> F
    B --> G
```

## ⚙️ Estructura de Configuración

### Interface Principal
```typescript
interface AppSettings {
  haveMenu: boolean;
  navbarMenuApi: string;
  sidebarMenuApi: string;
  webApiBaseUrl: string;        // URL base para APIs (incluye user API)
  navbarStyle: string;
  companyName: string;
  appName: string;
  appLogo: string;
  footerTitle: string;
  [key: string]: any; // Extensible para nuevas propiedades
}
```

### Propiedades Principales
- **haveMenu**: Controla visibilidad del sistema de navegación
- **navbarMenuApi**: URL para obtener elementos del navbar
- **sidebarMenuApi**: URL para obtener elementos del sidebar
- **webApiBaseUrl**: URL base para APIs de la aplicación (usado por user-api.service)
- **navbarStyle**: Estilo visual del navbar
- **companyName**: Nombre de la empresa
- **appName**: Nombre de la aplicación
- **appLogo**: URL del logo de la aplicación
- **footerTitle**: Título del footer

### Environments Tipados
```typescript
interface Environment {
  appId: string;
  production: boolean;
  envName: 'PRODUCTION' | 'DEVELOPMENT' | 'LOCAL' | 'STAGING';
  appConfig: string; // URL de configuración
  authIdp: { MSID: MsalConfig; };
}
```

## 🔧 API de Configuración

### Signals de Estado
```typescript
import { appSettings, isAppConfigLoaded } from '../core/signals';

// Configuración actual
const settings = appSettings();

// Estado de carga
const isLoaded = isAppConfigLoaded();
```

## 💻 Uso en Componentes

### Acceso Reactivo a Configuración
```typescript
@Component({
  template: `
    @if (isConfigLoaded()) {
      <header>
        <img [src]="appLogo" [alt]="companyName">
        <h1>{{ appName }}</h1>
      </header>
      @if (haveMenu) {
        <nav><!-- Menú dinámico --></nav>
      }
    } @else {
      <p>Cargando configuración...</p>
    }
  `
})
export class AppComponent {
  isConfigLoaded = isAppConfigLoaded;
  
  // Getters reactivos
  get appLogo(): string {
    return appSettings()?.appLogo || '';
  }
  
  get companyName(): string {
    return appSettings()?.companyName || '';
  }
  
  get haveMenu(): boolean {
    return appSettings()?.haveMenu || false;
  }
}
```

### Configuración de Servicios Dinámicos
```typescript
@Injectable()
export class MenuService {
  fetchSidebarMenu(): Observable<MenuOptionModel[]> {
    const settings = appSettings();
    const apiUrl = settings?.sidebarMenuApi;
    
    if (!apiUrl) return of([]);
    
    return this.http.get<MenuOptionModel[]>(apiUrl);
  }
}
```

### User API Service con webApiBaseUrl
```typescript
// user-api.service.ts usa webApiBaseUrl de configuración
export function getUserByEmployeeId(employeeId: string | number): Observable<UserApi | undefined> {
  const http = inject(HttpClient);
  const settings = appSettings();
  
  if (!settings?.webApiBaseUrl) {
    console.error('[UserApiService] webApiBaseUrl no está configurado en appSettings');
    return of(undefined);
  }
  
  return http.get<UserApi[]>(`${settings.webApiBaseUrl}/users`).pipe(
    map(users => users.find(u => u.numeroempleado === numericEmployeeId))
  );
}
```

### Bloqueo de Aplicación hasta Carga
```typescript
@Component({
  template: `
    @if (isInProgress()) {
      <progress [value]="progress()"></progress>
    }
    @if (isConfigLoaded()) {
      <app-layout-container />
    }
  `
})
export class App {
  public progress = progress;
  public isInProgress = isInProgress;
  public isConfigLoaded = isAppConfigLoaded;
}
```

## ⚡ Características Únicas

### Configuración Multi-Entorno
```typescript
// environment.local.ts
export const environment: Environment = {
  appId: 'coppel-framework-local',
  envName: 'LOCAL',
  appConfig: 'assets/config/app-config.local.json'
};

// environment.production.ts
export const environment: Environment = {
  appId: 'coppel-framework-prod',
  envName: 'PRODUCTION',
  appConfig: 'https://api.coppel.com/config/app-settings'
};
```

### Extensibilidad Dinámica
```typescript
// Configuración extensible con propiedades dinámicas
const customFeature = appSettings()?.['customFeature'] || false;
const themeConfig = appSettings()?.['theme'] || {};
const apiEndpoints = appSettings()?.['endpoints'] || {};

// Uso en servicios
@Injectable()
export class CustomService {
  get apiUrl(): string {
    return appSettings()?.['customApiUrl'] || 'default-url';
  }
  
  get featureEnabled(): boolean {
    return appSettings()?.['enableCustomFeature'] || false;
  }
}
```

### Branding Dinámico
```typescript
// Layouts usan configuración reactiva
@Component({
  template: `
    <nav [class]="navbarStyle">
      <img [src]="appLogo" [alt]="companyName">
      <span>{{ appName }}</span>
    </nav>
    <footer>
      <p>{{ footerTitle }}</p>
    </footer>
  `
})
export class LayoutComponent {
  protected get navbarStyle(): string {
    return appSettings()?.navbarStyle || '';
  }
  
  protected get appLogo(): string {
    return appSettings()?.appLogo || '';
  }
  
  protected get companyName(): string {
    return appSettings()?.companyName || '';
  }
  
  protected get footerTitle(): string {
    return appSettings()?.footerTitle || '';
  }
}
```

## 🎯 Casos de Uso Específicos

### URLs de Servicios Dinámicas
- **APIs de menú**: Configurables por entorno
- **Base URLs**: Diferentes por ambiente
- **Endpoints**: Extensibles vía configuración

### Branding Corporativo
- **Logos**: Configurables por cliente/marca
- **Nombres**: Dinámicos según aplicación
- **Estilos**: Temas personalizables

### Feature Flags
- **Funcionalidades**: Habilitación/deshabilitación remota
- **Configuraciones**: Parámetros dinámicos
- **Experimentos**: A/B testing via configuración