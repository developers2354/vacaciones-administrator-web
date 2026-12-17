# Sistema de Signals y Estado Reactivo

## 🎯 Objetivo

Arquitectura **Signal-First** de Angular 19 que gestiona estado global reactivo con separación clara entre **estado privado**, **selectores** y **acciones**, eliminando dependencias circulares y side effects.

## 🏗️ Arquitectura

```mermaid
graph TB
    A[Private Signals] --> B[Readonly Selectors]
    B --> C[Computed Selectors]
    D[Pure Actions] --> A
    
    E[App Settings] --> F[Load Tracker]
    F --> G[Sidebar State]
    G --> H[User Profile]
```

## 🎛️ Patrón de Organización

```typescript
// ✅ Estado privado (internal state)
const _signal = signal<T>(initialValue);

// ✅ Selectores (readonly)
export const publicSignal = _signal.asReadonly();

// ✅ Selectores computados
export const derivedSignal = computed(() => transformation(_signal()));

// ✅ Acciones puras (solo mutación)
export function updateSignal(value: T): void {
  _signal.set(value);
}
```

## 🔧 Módulos de Estado

### App Settings Signal
- **Propósito**: Configuración global inmutable después de carga inicial
- **Características**: Estado de solo lectura, carga única al inicio
- **Selectores**: `appSettings()`, `isAppConfigLoaded()`

### Load Tracker Signal
- **Propósito**: Estados de carga y progreso global
- **Características**: Auto-stop al 100%, wrapper para operaciones async
- **Selectores**: `isLoading()`, `progress()`, `isComplete()`

### Sidebar State Signal
- **Propósito**: Control de apertura/cierre y selección de menú
- **Características**: Reset automático, estados combinados
- **Selectores**: `isSidebarOpen()`, `selectedSidebarOption()`

### User Profile Signal (Dual Source)
- **Propósito**: Gestión de perfiles MSAL + API local por separado
- **Características**: Estados independientes, selectores derivados automáticos
- **Selectores**: `msalProfileSignal()`, `userApiDataSignal()`, `userDisplayName()`

## 💻 Características Únicas

### Computed Selectors Automáticos
```typescript
// Auto-derivación de datos del usuario
export const userInitials = computed(() => {
  const profile = _msalProfile();
  // Lógica para generar iniciales automáticamente
});

// Estados de progreso automáticos
export const isComplete = computed(() => _progress() >= 100);
```

### Acciones con Auto-cleanup
```typescript
// Progress con auto-stop
export function setProgress(value: number): void {
  _progress.set(Math.min(Math.max(value, 0), 100));
  if (value >= 100) _isLoading.set(false);
}

// Reset combinado
export function resetSidebar(): void {
  closeSidebar();
  clearSidebarSelection();
}
```

### Wrapper para Async Operations
```typescript
// Manejo automático de loading states
export async function withLoading<T>(asyncFn: () => Promise<T>): Promise<T> {
  try {
    startLoading();
    return await asyncFn();
  } finally {
    stopLoading();
  }
}
```

### Estados de Error Separados
- **Dual tracking**: Errores independientes para MSAL y API local
- **Estados automáticos**: loading, error, loaded, empty
- **Reset inteligente**: Limpieza automática al iniciar nuevas operaciones

## 🎯 Beneficios Arquitecturales

### Signal-First Approach
- **Reactividad**: Actualizaciones automáticas en toda la aplicación
- **Performance**: Change detection optimizado de Angular 19
- **Debugging**: Estados predecibles y trazables

### Separación de Responsabilidades
- **Estado privado**: Mutación controlada internamente
- **Selectores**: Acceso de solo lectura
- **Acciones**: Funciones puras sin side effects

### Gestión de Errores
- **Estados independientes**: Cada módulo maneja sus propios errores
- **Recovery automático**: Reset de errores al reintentar operaciones
- **Debugging**: Estados de error específicos y descriptivos

### Utils para Desarrollo
- **Debugging helpers**: Funciones para obtener estado como string
- **Info completa**: Selectores que combinan múltiples estados
- **Testing**: Funciones puras fáciles de testear

## 🔄 Flujo de Datos

1. **Inicialización**: Signals privados con valores por defecto
2. **Carga**: Acciones puras actualizan estado interno
3. **Reactividad**: Computed selectors se actualizan automáticamente
4. **Consumo**: Componentes usan selectores readonly
5. **Cleanup**: Reset automático cuando es necesario

## 📦 Exportación Centralizada

```typescript
// src/app/core/signals/index.ts
export * from './app-settings';
export * from './load-tracker';
export * from './sidebar-state';
export * from './user-profile';
```

Importación simplificada en componentes:
```typescript
import { 
  appSettings, 
  isLoading, 
  isSidebarOpen, 
  userDisplayName 
} from '../core/signals';