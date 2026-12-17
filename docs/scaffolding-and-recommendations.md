# Scaffolding y Recomendaciones - Coppel Framework Angular SPA

## 🏗️ Arquitectura del Scaffolding

### **Estructura de Directorios**
```
src/app/
├── core/                    # Funcionalidad central del framework
│   ├── constants/          # Constantes centralizadas por dominio
│   ├── factories/          # Providers y configuración de servicios
│   ├── interceptors/       # Interceptors HTTP funcionales
│   ├── models/            # Interfaces y tipos TypeScript
│   ├── services/          # Servicios funcionales (no clases)
│   └── signals/           # Estado reactivo con Angular Signals
├── features/              # Páginas y funcionalidades específicas
├── layouts/               # Layouts reutilizables (full, custom)
└── shared/               # Componentes y servicios compartidos
```

### **Patrones de Diseño Implementados**

#### **1. Functional Services Pattern**
- Servicios como funciones puras exportadas
- Sin clases, solo funciones y constantes
- Mejor tree-shaking y performance

#### **2. Signal-First Architecture**
- Estado reactivo con Angular Signals
- Computed signals para valores derivados
- Separación clara entre estado y acciones

#### **3. Centralized Constants**
- Constantes organizadas por dominio (time, security, api, etc.)
- Uso de environment para configuración específica
- Evita hardcoding y mejora mantenibilidad

#### **4. Standalone Components**
- Componentes independientes sin NgModules
- Lazy loading optimizado
- Mejor encapsulación

## 🎯 Recomendaciones para Código Futuro

### **Servicios**
```typescript
// ✅ HACER: Servicios funcionales
export function createUserService() {
  return { loadUser, updateUser, deleteUser };
}

// ❌ EVITAR: Clases de servicio innecesarias
@Injectable()
export class UserService { }
```

### **Estado con Signals**
```typescript
// ✅ HACER: Signals para estado reactivo
const _users = signal<User[]>([]);
export const users = computed(() => _users());
export function addUser(user: User) { _users.update(list => [...list, user]); }

// ❌ EVITAR: BehaviorSubject para estado simple
private usersSubject = new BehaviorSubject<User[]>([]);
```

### **Constantes**
```typescript
// ✅ HACER: Constantes centralizadas
import { TIME_CONSTANTS } from '../constants';
const timeout = TIME_CONSTANTS.API_TIMEOUT;

// ❌ EVITAR: Valores hardcodeados
const timeout = 5000;
```

### **Componentes**
```typescript
// ✅ HACER: Standalone components
@Component({
  standalone: true,
  imports: [CommonModule],
  template: `...`
})
export class UserComponent { }

// ❌ EVITAR: NgModules para componentes simples
@NgModule({ declarations: [UserComponent] })
export class UserModule { }
```

### **Interceptors**
```typescript
// ✅ HACER: Functional interceptors
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  return next(addAuthHeader(req));
};

// ❌ EVITAR: Class-based interceptors
@Injectable()
export class AuthInterceptor implements HttpInterceptor { }
```

## 📋 Checklist de Desarrollo

### **Antes de Crear Código**
- [ ] ¿Existe una constante para este valor?
- [ ] ¿Puedo usar un signal en lugar de Observable?
- [ ] ¿Es necesaria una clase o puedo usar funciones?
- [ ] ¿El componente puede ser standalone?

### **Antes de Commit**
- [ ] Eliminar imports no utilizados
- [ ] Verificar que no hay funciones muertas
- [ ] Comentarios en español, concisos y profesionales
- [ ] Constantes centralizadas en lugar de hardcoding

### **Estructura de Archivos**
- [ ] Modelos en `core/models/`
- [ ] Constantes en `core/constants/` por dominio
- [ ] Servicios funcionales en `core/services/`
- [ ] Estado en `core/signals/` con separación clara

## 🚀 Beneficios del Scaffolding

1. **Performance**: Tree-shaking optimizado, signals reactivos
2. **Mantenibilidad**: Constantes centralizadas, código funcional
3. **Escalabilidad**: Estructura modular, separación de responsabilidades
4. **Developer Experience**: TypeScript estricto, patrones consistentes
5. **Bundle Size**: Standalone components, lazy loading eficiente

## 🔧 Herramientas de Desarrollo

- **Angular 19.0.0** con Signal-First approach
- **TypeScript estricto** para type safety
- **MSAL v4** para autenticación Microsoft Entra ID
- **Functional programming** para servicios y utilidades
- **Centralized constants** para configuración