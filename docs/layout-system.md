# Sistema de Layouts Dinámicos

## 🎯 Objetivo

Sistema que cambia automáticamente entre layouts `simple` (solo navbar) y `full` (navbar + sidebar + footer) según la ruta, usando **Signals** y **Effects** para gestión reactiva del estado.

## 🏗️ Arquitectura

```mermaid
graph LR
    A[Router Navigation] --> B[Layout Effect]
    B --> C[Route Data]
    C --> D{Layout Type?}
    D -->|simple| E[Custom Layout]
    D -->|full| F[Full Layout]
```

## 🎛️ API Principal

### Signals de Estado
```typescript
import { 
  currentLayoutSignal,
  layoutSelectors,
  layoutActions 
} from '../core/services/layout.service';

// Estado actual
const layout = currentLayoutSignal(); // 'simple' | 'full'

// Selectores computados
const isSimple = layoutSelectors.isSimpleLayout();
const isFull = layoutSelectors.isFullLayout();
const cssClasses = layoutSelectors.layoutClasses(); // 'layout-simple'
```

### Acciones
```typescript
// Cambio manual
layoutActions.setLayout('simple');
layoutActions.toggleLayout();
layoutActions.resetToDefault(); // 'full'
```

## 🛣️ Configuración de Rutas

```typescript
// Metadatos en rutas
export interface RouteWithLayout {
  layout?: LayoutType;
}

export const routes: Routes = [
  {
    path: 'landing',
    loadComponent: () => import('./features/landing-page/landing-page'),
    data: { layout: 'simple' } as RouteWithLayout
  },
  {
    path: 'home',
    canActivate: [MsalGuard],
    loadComponent: () => import('./features/home-page/home-page'),
    data: { layout: 'full' } as RouteWithLayout
  }
];
```

## 🎨 Componentes de Layout

### Layout Container (Selector)
```typescript
@Component({
  template: `
    @switch (currentLayout()) {
      @case ('simple') { <app-custom-layout /> }
      @case ('full') { <app-full-layout /> }
      @default { <app-full-layout /> }
    }
  `
})
export class LayoutContainer {
  protected currentLayout = currentLayoutSignal;
}
```

### Custom Layout (Simple)
```typescript
@Component({
  template: `
    <nav id="clt-navbar" [class]="navbarStyle">
      <div class="logo">
        <img [src]="appLogo" [alt]="companyName">
      </div>
    </nav>
    <main id="main">
      <div class="content">
        <router-outlet></router-outlet>
      </div>
    </main>
  `
})
export class CustomLayout {
  // Configuración dinámica desde appSettings
  protected get companyName(): string {
    return appSettings()?.companyName || '';
  }
  protected get appLogo(): string {
    return appSettings()?.appLogo || '';
  }
  protected get navbarStyle(): string {
    return appSettings()?.navbarStyle || '';
  }
}
```

### Full Layout (Completo)
```typescript
@Component({
  template: `
    <app-sidebar/>
    <app-navbar/>
    <main id="main">
      <app-submenu/>
      <div class="content">
        <router-outlet></router-outlet>
      </div>
      <app-footer/>
    </main>
  `
})
export class FullLayout {}
```

## 💻 Uso en Componentes

### Detección de Layout
```typescript
@Component({
  template: `
    <div [class]="layoutClasses()">
      @if (isFullLayout()) {
        <button (click)="toggleSidebar()">☰</button>
      }
      <h1>{{ title }}</h1>
    </div>
  `
})
export class HeaderComponent {
  layoutClasses = layoutSelectors.layoutClasses;
  isFullLayout = layoutSelectors.isFullLayout;
  
  toggleSidebar() {
    toggleSidebar(); // Sidebar signal action
  }
}
```

### Cambio Programático
```typescript
@Component({
  template: `
    <button (click)="switchToSimple()">Modo Simple</button>
    <button (click)="switchToFull()">Modo Completo</button>
    <p>Layout actual: {{ currentLayout() }}</p>
  `
})
export class LayoutControlComponent {
  currentLayout = currentLayoutSignal;
  
  switchToSimple() {
    layoutActions.setLayout('simple');
  }
  
  switchToFull() {
    layoutActions.setLayout('full');
  }
}
```

## ⚡ Características Únicas

### Cambio Automático por Ruta
```typescript
// Effect que escucha navegación automáticamente
effect(() => {
  const subscription = router.events.pipe(
    filter(event => event instanceof NavigationEnd)
  ).subscribe(() => {
    const route = getCurrentRoute(router);
    const data = route?.snapshot.data as RouteWithLayout;
    if (data?.layout) {
      layoutActions.setLayout(data.layout);
    }
  });
  
  // Cleanup automático
  return () => subscription.unsubscribe();
});
```

### Integración con App Settings
- **Configuración dinámica**: Logo, estilos y textos desde API
- **Reactivo**: Cambios automáticos cuando se actualiza configuración
- **Fallbacks**: Valores por defecto si no hay configuración

### Responsividad Integrada
- **Breakpoint Observer**: Sidebar se adapta a móviles
- **Auto-hide**: Comportamiento diferente por dispositivo
- **Handset detection**: Cierre automático en móviles

## 🎯 Casos de Uso

### Simple Layout
- Landing pages
- Páginas de autenticación
- Error pages
- Páginas públicas sin menú

### Full Layout
- Dashboard principal
- Páginas de aplicación
- Herramientas internas
- Páginas con navegación completa