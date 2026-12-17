# Sistema de Menús y Navegación

## 🎯 Objetivo

Sistema de navegación dinámica que carga menús desde APIs configurables, gestiona estados de selección jerárquicos con **Signals** y proporciona auto-hide inteligente en móviles.

## 🏗️ Arquitectura

```mermaid
graph TB
    A[App Settings APIs] --> B[Menu Service]
    B --> C[Sidebar Component]
    C --> D[Sidebar State Signal]
    D --> E[Selection Hierarchy]
    
    F[Breakpoint Observer] --> G[Mobile Detection]
    G --> H[Auto-hide Logic]
```

## 🎛️ API Principal

### Signals de Estado
```typescript
import { 
  isSidebarOpen,
  toggleSidebar,
  closeSidebar,
  clearSidebarSelection 
} from '../core/signals';

// Control del sidebar
toggleSidebar();
closeSidebar();
clearSidebarSelection();
```

### Modelos Únicos
```typescript
interface MenuOptionModel {
  name: string;
  url: string;
  icon: string;
  badge?: BadgeModel;
  children?: Array<SubMenuOptionModel>; // Anidación infinita
}

interface BadgeModel {
  text: string;
  type: 'info' | 'warning' | 'error' | 'success';
}
```

## 🔧 URLs Dinámicas

```typescript
// APIs configurables desde app settings
fetchSidebarMenu(): Observable<MenuOptionModel[]> {
  const apiUrl = appSettings()?.sidebarMenuApi;
  return apiUrl ? this.http.get<MenuOptionModel[]>(apiUrl) : of([]);
}
```

## 💻 Características Únicas

### Estados de Selección Jerárquicos
```typescript
// Gestión por niveles de profundidad
public selectedOptions: { [deep: number]: MenuOptionModel } = {};

// Nivel 0: Menú principal
// Nivel 1: Submenú  
// Nivel N: Anidación profunda

public selectOption(selectedOption: MenuOptionModel, deep: number) {
  this.selectedOptions[deep] = selectedOption;
  
  // Auto-hide en móviles al seleccionar
  if (this.isHandset) {
    closeSidebar();
  }
}
```

### Effect Reactivo para Limpieza
```typescript
private setupSidebarEffect(): void {
  effect(() => {
    const sidebarOpen = isSidebarOpen();
    this.visibleSidebar = sidebarOpen;
    
    // Limpiar selecciones automáticamente al cerrar
    if (!sidebarOpen) {
      this.selectedOptions = {};
    }
  });
}
```

### Responsividad Inteligente
```typescript
// Detección automática de dispositivos
private setupBreakpoints(): void {
  this.breakpointObserver.observe(Breakpoints.Handset)
    .pipe(map(result => result.matches))
    .subscribe(isHandset => { 
      this.isHandset = isHandset;
    });
}

// Comportamiento adaptativo:
// Desktop: Sidebar permanece abierto
// Mobile: Auto-hide al navegar
```

### Badges Dinámicos con CSS Automático
```typescript
// Template con clases automáticas
@if (option.badge) {
  <span class="badge" [class]="'badge-' + option.badge.type">
    {{ option.badge.text }}
  </span>
}

// Genera: badge-info, badge-warning, badge-error, badge-success
```

### Iconos Coltrane Automáticos
```typescript
// Formateo automático de iconos
public formatIcon = (icon: string) => 'clt icon clt-' + icon;

// 'menu' → 'clt icon clt-menu'
// 'user' → 'clt icon clt-user'
```

### Anidación Recursiva
```typescript
// Componente recursivo para submenús
@if (option.children && isSelected) {
  <div class="submenu">
    @for (child of option.children; track child.url) {
      <app-sidebar-option 
        [option]="child" 
        [deep]="deep + 1"
        (optionSelected)="onChildSelected($event)">
      </app-sidebar-option>
    }
  </div>
}
```

## 🎯 Casos de Uso Específicos

### Menús Multinivel
- **Jerarquía**: Soporte para anidación infinita
- **Estados**: Selección independiente por nivel
- **Navegación**: Breadcrumb automático

### Badges Contextuales
- **Notificaciones**: Contadores dinámicos
- **Estados**: Indicadores visuales
- **Tipos**: info, warning, error, success

### Comportamiento Móvil
- **Auto-hide**: Cierre automático al navegar
- **Gestos**: Swipe para abrir/cerrar
- **Overlay**: Fondo semitransparente

### Reset Automático
- **Limpieza**: Estados se resetean al cerrar sidebar
- **Memoria**: No persiste selecciones entre sesiones
- **Performance**: Garbage collection automático
