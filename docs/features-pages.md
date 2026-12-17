# Features y Páginas

## 🎯 Objetivo

Conjunto de páginas funcionales que demuestran las capacidades del framework, incluyendo **autenticación**, **almacenamiento seguro**, **catálogo de iconos** e **integración PrimeNG**.

## 🏗️ Arquitectura de Rutas

```mermaid
graph TB
    A[App Routes] --> B[Landing Page - Simple Layout]
    A --> C[Home Page - Full Layout]
    A --> D[Tools Page - Full Layout]
    A --> E[Coltrane Icons - Full Layout]
    A --> F[Coltrane Prime - Full Layout]
    
    G[MsalGuard] --> C
    G --> D
    G --> E
    G --> F
```

## 🛣️ Sistema de Rutas

### Configuración de Rutas
```typescript
export interface RouteWithLayout {
  layout?: LayoutType; // 'simple' | 'full'
}

export const routes: Routes = [
  { path: '', redirectTo: 'landing' },
  { 
    path: 'landing', 
    component: LandingPage,
    data: { layout: 'simple' }
  },
  { 
    path: 'home', 
    canActivate: [MsalGuard],
    component: HomePage,
    data: { layout: 'full' }
  }
  // ... más rutas
];
```

### Lazy Loading
```typescript
// Todas las páginas usan lazy loading
loadComponent: () => import('./features/home-page/home-page')
  .then(m => m.HomePage)
```

## 📄 Páginas Disponibles

### Landing Page (`/landing`)
- **Layout**: Simple (sin sidebar/navbar)
- **Propósito**: Página de entrada con opciones de autenticación
- **Características**:
  - Autologin directo a `/home`
  - Login interactivo con MSAL
  - Logout manual
  - Instrucciones de configuración

```html
<!-- Opciones de autenticación -->
<a cl-button routerLink="/home">Autologin</a>
<button cl-button (click)="login()">Interactive Login</button>
<button cl-button (click)="logout()">Logout</button>
```

### Home Page (`/home`)
- **Layout**: Full (con sidebar/navbar)
- **Protección**: MsalGuard
- **Propósito**: Página principal post-autenticación
- **Estado**: Página básica de bienvenida

### Tools Page (`/tools`)
- **Layout**: Full
- **Protección**: MsalGuard
- **Propósito**: Herramientas de desarrollo y testing

#### Secure Storage Demo
```html
<!-- Formulario para añadir valores seguros -->
<form (ngSubmit)="saveSecureItem(newKey.value, newValue.value)">
  <input pInputText #newKey placeholder="Clave" required />
  <input pInputText #newValue placeholder="Valor" required />
  <button cl-button type="submit">Añadir</button>
</form>

<!-- Tabla con PrimeNG -->
<p-table [value]="storageList" responsiveLayout="scroll">
  <!-- Muestra clave original, valor encriptado y desencriptado -->
</p-table>
```

#### Profile Viewer
```html
<!-- Perfil MSAL -->
<ng-container *ngIf="msalProfile() as profile">
  <pre>{{ profile | json }}</pre>
</ng-container>

<!-- Datos API Local -->
<ng-container *ngIf="userApiData() as userData">
  <pre>{{ userData | json }}</pre>
</ng-container>
```

### Coltrane Icons Page (`/coltrane-icons`)
- **Layout**: Full
- **Protección**: MsalGuard
- **Propósito**: Catálogo visual de iconos Coltrane

```html
<section id="coltrane-icons">
  @for (icon of coltraneIconsCatalog; track icon) {
    <div class="preview">
      <i [class]="'clt clt-' + icon"></i>
      <div class='cl-caption'>{{ icon }}</div>
    </div>
  }
</section>
```

### Coltrane Prime Page (`/coltrane-prime`)
- **Layout**: Full
- **Protección**: MsalGuard
- **Propósito**: Demostración de componentes PrimeNG

```html
<!-- Timeline component -->
<p-timeline [value]="events">
  <ng-template #content let-event>
    {{ event.status }}
  </ng-template>
</p-timeline>
```

## 🔧 Características Técnicas

### Layout Dinámico
- **Simple Layout**: Solo contenido, sin navegación
- **Full Layout**: Sidebar + Navbar + Footer
- **Switching**: Automático basado en `data.layout`

### Protección de Rutas
```typescript
// MsalGuard protege rutas autenticadas
canActivate: [MsalGuard]

// Landing page es pública
// Resto requiere autenticación
```

### Signals Integration
```typescript
// Uso de signals en componentes
msalProfile = msalProfileSignal;
userApiData = userApiDataSignal;
```

### PrimeNG Components
- **p-table**: Tablas responsivas
- **p-timeline**: Líneas de tiempo
- **pInputText**: Inputs estilizados
- **Responsive**: Layout adaptativo automático

## 🎯 Casos de Uso

### Desarrollo y Testing
- **Tools Page**: Testing de almacenamiento seguro
- **Profile Viewer**: Debug de autenticación
- **Storage Demo**: Validación de encriptación

### Catálogos de Componentes
- **Icons Page**: Referencia visual de iconos
- **Prime Page**: Demostración de PrimeNG
- **Design System**: Ejemplos de uso

### Flujo de Autenticación
- **Landing**: Punto de entrada
- **Home**: Dashboard principal
- **Protected Routes**: Contenido autenticado

## 📱 Responsive Design

### Breakpoints
- **Desktop**: Full layout con sidebar
- **Mobile**: Sidebar colapsable
- **Tablet**: Layout adaptativo

### PrimeNG Responsive
```html
<!-- Tablas responsivas automáticas -->
<p-table responsiveLayout="scroll">
```

## 🔄 Navegación

### Programática
```typescript
// Router navigation
routerLink="/home"

// Métodos de autenticación
login() // MSAL interactive
logout() // Clear session
```

### Guard Protection
- **Redirect**: No autenticado → `/landing`
- **Access**: Autenticado → Cualquier ruta protegida
- **Persistence**: Sesión mantenida automáticamente