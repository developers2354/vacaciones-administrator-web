# Sistema de Autenticación MSAL

## 🎯 Objetivo

Sistema de autenticación empresarial con **Microsoft Entra ID** que combina SSO, gestión automática de tokens y sincronización dual: perfil MSAL + datos de empleado desde API local.

## 🏗️ Flujo de Autenticación

```mermaid
sequenceDiagram
    participant U as Usuario
    participant A as Angular App
    participant M as MSAL Service
    participant E as Microsoft Entra ID
    participant G as Microsoft Graph
    participant L as API Local

    U->>A: Accede a ruta protegida
    A->>M: Verifica autenticación
    M->>E: Redirige a login
    E->>U: Presenta formulario de login
    U->>E: Credenciales
    E->>M: Token de acceso
    M->>G: Solicita perfil Microsoft
    M->>L: Solicita datos de empleado
    G->>M: Perfil Microsoft
    L->>M: Datos empleado
    M->>A: Perfil combinado
    A->>U: Acceso concedido
```

## 🔐 API Principal

### Funciones de Autenticación
```typescript
import { loginRedirect, logout, getAccessToken } from '../core/services';

// Inicio de sesión con redirección
loginRedirect();

// Cierre de sesión completo
logout();

// Token para Microsoft Graph
const token = await getAccessToken(['User.Read']);
```

### Signals de Estado Dual
```typescript
import { 
  msalProfileSignal,        // Perfil de Microsoft
  userApiDataSignal,        // Datos del empleado (API local)
  completeUserProfile,      // Perfil combinado
  userDisplayName,          // Nombre calculado
  userInitials             // Iniciales calculadas
} from '../core/signals';

// Perfiles separados
const msalProfile = msalProfileSignal();     // Microsoft Graph
const employeeData = userApiDataSignal();    // API Coppel

// Perfil unificado
const complete = completeUserProfile();
```

## 🛡️ Protección de Rutas

```typescript
// Rutas protegidas con MsalGuard
{
  path: 'home',
  canActivate: [MsalGuard],
  loadComponent: () => import('./features/home-page/home-page')
}
```

## 📊 Estados de Usuario Específicos

### Signals Computados Únicos
```typescript
// Nombre inteligente (prioriza displayName > userPrincipalName)
userDisplayName: Signal<string>

// Iniciales automáticas (maneja nombres simples y compuestos)
userInitials: Signal<string>

// Estado de carga independiente para cada fuente
isLoadingProfile: Signal<boolean>      // Microsoft Graph
isLoadingUserApi: Signal<boolean>      // API Local

// Estados de error separados
profileError: Signal<string | null>
userApiError: Signal<string | null>
```

### Perfil Combinado
```typescript
completeUserProfile: Signal<{
  msal: MsalProfile | null;           // Datos de Microsoft
  userApi: UserApi | null;            // Datos del empleado
  isLoadingMsal: boolean;
  isLoadingUserApi: boolean;
}>
```

## 💻 Uso Avanzado

### Componente con Estados Duales
```typescript
@Component({
  template: `
    @switch (authStatus()) {
      @case ('loading-msal') { <p>Cargando perfil Microsoft...</p> }
      @case ('loading-employee') { <p>Cargando datos empleado...</p> }
      @case ('complete') {
        <div>
          <h3>{{ displayName() }}</h3>
          <p>Email: {{ msalProfile()?.mail }}</p>
          <p>Empleado: {{ employeeData()?.numeroempleado }}</p>
        </div>
      }
      @case ('error') { <p>Error en autenticación</p> }
    }
  `
})
export class ProfileComponent {
  msalProfile = msalProfileSignal;
  employeeData = userApiDataSignal;
  displayName = userDisplayName;
  
  // Estado computado personalizado
  authStatus = computed(() => {
    const msal = this.msalProfile();
    const employee = this.employeeData();
    const loadingMsal = isLoadingProfile();
    const loadingEmployee = isLoadingUserApi();
    
    if (loadingMsal) return 'loading-msal';
    if (loadingEmployee) return 'loading-employee';
    if (msal && employee) return 'complete';
    return 'error';
  });
}
```

### Cache de Perfil Inteligente
- **TTL configurable**: 5 minutos por defecto
- **Limpieza automática**: Al cerrar sesión
- **Reintentos**: Automáticos para tokens expirados

## 🔄 Interceptor Dual

### Microsoft Graph APIs
- **Automático**: Tokens MSAL agregados
- **Scopes**: User.Read, User.ReadBasic.All

### APIs Locales
- **Exclusión**: No usa tokens MSAL
- **Manejo**: API Auth Interceptor separado

## ⚡ Características Únicas

### Gestión de Tokens Avanzada
- **Renovación silenciosa**: Antes de expiración
- **Buffer configurable**: 5 minutos por defecto
- **Fallback**: Reautenticación automática

### Integración Empresarial
- **Datos duales**: Microsoft + empleado local
- **Estados independientes**: Carga y errores separados
- **Perfil unificado**: Vista consolidada automática

### Manejo de Errores Específico
- **Network errors**: Reintentos automáticos
- **Token errors**: Renovación silenciosa
- **API errors**: Logging detallado en desarrollo

## 📝 Historial de Actualizaciones

### Migración a MSAL v5.x (Enero 2026)

#### Cambios Implementados

**APIs Deprecadas Removidas:**
- ❌ `enableAccountStorageEvents()` - Removido de `IPublicClientApplication`
- ❌ `EventType.ACCOUNT_ADDED` - Ya no disponible en MSAL v5+
- ❌ `EventType.ACCOUNT_REMOVED` - Ya no disponible en MSAL v5+

**Nuevas Implementaciones:**
- ✅ `EventType.ACTIVE_ACCOUNT_CHANGED` - Reemplaza eventos de cuenta agregada/removida
- ✅ Gestión automática de eventos de cuenta sin configuración adicional

#### Archivo Modificado

**[`msal-auth-state.service.ts`](../src/app/core/services/msal-auth-state.service.ts)**

```typescript
// ❌ ANTES (MSAL v4.x)
initialize(): void {
  this.authService.instance.enableAccountStorageEvents();
  
  const accountChangesSub = this.msalBroadcastService.msalSubject$
    .pipe(
      filter((msg: any) =>
        msg.eventType === EventType.ACCOUNT_ADDED ||
        msg.eventType === EventType.ACCOUNT_REMOVED
      )
    )
    .subscribe((result: any) => {
      if (result.eventType === EventType.ACCOUNT_ADDED) {
        checkAndSetActiveAccount();
      }
    });
}

// ✅ DESPUÉS (MSAL v5.x)
initialize(): void {
  checkAndSetActiveAccount();
  
  const accountChangesSub = this.msalBroadcastService.msalSubject$
    .pipe(
      filter((msg: any) => msg.eventType === EventType.ACTIVE_ACCOUNT_CHANGED)
    )
    .subscribe(() => {
      if (this.authService.instance.getAllAccounts().length === 0) {
        window.location.pathname = appSettings()?.['login'] || '/';
      } else {
        checkAndSetActiveAccount();
      }
    });
}
```

#### Beneficios de la Migración

1. **Compatibilidad**: Alineado con MSAL v5.1.0 y @azure/msal-angular v5.0.3
2. **Simplificación**: Menos configuración manual, eventos gestionados automáticamente
3. **Mejor rendimiento**: Evento único `ACTIVE_ACCOUNT_CHANGED` en lugar de múltiples eventos
4. **Mantenibilidad**: Código más limpio y fácil de mantener

#### Versiones Actuales

```json
{
  "@azure/msal-angular": "^5.0.3",
  "@azure/msal-browser": "^5.1.0"
}
```

#### Notas de Migración

- No se requieren cambios en la configuración de MSAL
- Los guards y interceptores funcionan sin modificaciones
- La funcionalidad de autenticación permanece idéntica para el usuario final
- Los eventos de cuenta ahora se manejan de forma más eficiente internamente