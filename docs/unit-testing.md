# Guía de Pruebas Unitarias

## ¿Por qué usar Pruebas Unitarias?

Las pruebas unitarias son una práctica fundamental en el desarrollo de software que consiste en probar componentes individuales de código de forma aislada. En el contexto de aplicaciones Angular, las pruebas unitarias ofrecen múltiples beneficios:

### Beneficios Principales

**1. Detección Temprana de Errores**
- Identifican bugs antes de que lleguen a producción
- Reducen el costo de corrección de errores
- Previenen regresiones en funcionalidades existentes

**2. Mejora de la Calidad del Código**
- Fuerzan a escribir código más modular y testeable
- Promueven el uso de principios SOLID
- Facilitan el refactoring seguro

**3. Documentación Viva**
- Las pruebas sirven como documentación del comportamiento esperado
- Ayudan a nuevos desarrolladores a entender el código
- Mantienen actualizada la especificación de funcionalidades

**4. Confianza en los Cambios**
- Permiten modificar código con seguridad
- Facilitan la integración continua y despliegue continuo
- Reducen el miedo a realizar mejoras

**5. Ahorro de Tiempo a Largo Plazo**
- Automatizan la verificación de funcionalidades
- Reducen el tiempo de testing manual
- Aceleran el ciclo de desarrollo

### En el Contexto de Angular

Para aplicaciones Angular, las pruebas unitarias son especialmente importantes porque:

- **Componentes Complejos**: Los componentes Angular pueden tener lógica compleja de presentación y manejo de estado
- **Servicios de Negocio**: Los servicios contienen lógica crítica que debe funcionar correctamente
- **Integración con APIs**: Las pruebas permiten simular respuestas de APIs sin depender de servicios externos
- **Ciclo de Vida**: Angular tiene un ciclo de vida complejo que debe ser probado adecuadamente

## Jest y Angular Testing Library

### ¿Qué es Jest?

**Jest** es un framework de testing desarrollado por Facebook que se ha convertido en el estándar de facto para pruebas en JavaScript y TypeScript. En nuestro proyecto Angular, Jest ofrece:

#### Características Principales de Jest

**1. Zero Configuration**
- Configuración mínima requerida
- Funciona out-of-the-box con TypeScript
- Detección automática de archivos de prueba

**2. Snapshot Testing**
- Captura el estado de componentes UI
- Detecta cambios no intencionados en la renderización
- Ideal para pruebas de regresión visual

**3. Mocking Poderoso**
- Sistema de mocks integrado y flexible
- Capacidad de mockear módulos completos
- Spies para monitorear llamadas a funciones

**4. Cobertura de Código Integrada**
- Reportes de cobertura sin configuración adicional
- Múltiples formatos de salida (HTML, LCOV, texto)
- Umbrales configurables de cobertura

**5. Paralelización**
- Ejecuta pruebas en paralelo por defecto
- Optimización automática del rendimiento
- Aislamiento entre pruebas

### ¿Qué es Angular Testing Library?

**Angular Testing Library** es una biblioteca que proporciona utilidades simples y completas para probar componentes Angular. Se basa en la filosofía de "testing como un usuario":

#### Principios de Angular Testing Library

**1. Testing Centrado en el Usuario**
- Enfoque en cómo los usuarios interactúan con la aplicación
- Queries basadas en texto visible y roles de accesibilidad
- Evita detalles de implementación interna

**2. Simplicidad y Legibilidad**
- APIs intuitivas y fáciles de usar
- Código de prueba más limpio y mantenible
- Menos boilerplate comparado con TestBed tradicional

**3. Mejores Prácticas por Defecto**
- Promueve pruebas más robustas y confiables
- Integración natural con herramientas de accesibilidad
- Fomenta el desarrollo accesible

#### Ventajas sobre TestBed Tradicional

```typescript
// Enfoque tradicional con TestBed
const fixture = TestBed.createComponent(MyComponent);
const component = fixture.componentInstance;
const compiled = fixture.nativeElement;
const button = compiled.querySelector('button');

// Enfoque con Angular Testing Library
const { getByRole } = render(MyComponent);
const button = getByRole('button', { name: /submit/i });
```

**Beneficios:**
- Más cercano a cómo los usuarios interactúan
- Menos frágil ante cambios de implementación
- Mejor accesibilidad por defecto
- Código más expresivo y legible

## Medición de Coverage (Cobertura de Código)

### ¿Qué es el Coverage?

El **coverage** o cobertura de código es una métrica que indica qué porcentaje del código fuente ha sido ejecutado durante las pruebas. Es una herramienta fundamental para evaluar la calidad y completitud de nuestras pruebas unitarias.

### Tipos de Coverage

**1. Statement Coverage (Cobertura de Declaraciones)**
- Mide qué porcentaje de declaraciones de código han sido ejecutadas
- Es el tipo más básico de cobertura
- Ejemplo: Si tienes 100 líneas de código y 80 fueron ejecutadas, tienes 80% de statement coverage

**2. Branch Coverage (Cobertura de Ramas)**
- Mide qué porcentaje de ramas condicionales han sido probadas
- Incluye if/else, switch cases, operadores ternarios
- Más estricto que statement coverage

**3. Function Coverage (Cobertura de Funciones)**
- Mide qué porcentaje de funciones han sido llamadas
- Asegura que todas las funciones definidas sean probadas

**4. Line Coverage (Cobertura de Líneas)**
- Similar a statement coverage pero a nivel de líneas
- Más granular y fácil de interpretar

### Configuración en Nuestro Proyecto

En nuestro proyecto, Jest está configurado para generar reportes de cobertura automáticamente:

```typescript
// jest.config.ts
collectCoverage: false, // Se activa con --coverage flag
coverageDirectory: '<rootDir>/coverage',
coverageReporters: ['text', 'lcov', 'html'],
```

### Cómo Ejecutar Coverage

```bash
# Ejecutar pruebas con reporte de cobertura
npm run test:unit

# El comando anterior ejecuta: jest --coverage
```

### Interpretación de Reportes

**1. Reporte en Terminal (text)**
```
File      | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s
----------|---------|----------|---------|---------|-------------------
All files |   85.5  |   78.2   |   90.1  |   85.5  |
```

**2. Reporte HTML**
- Se genera en la carpeta `coverage/`
- Navegable por navegador web
- Muestra líneas específicas no cubiertas
- Código resaltado por colores

**3. Reporte LCOV**
- Formato estándar para herramientas de CI/CD
- Compatible con SonarQube y otras plataformas
- Útil para integración continua

### Mejores Prácticas de Coverage

**Umbrales Recomendados:**
- **Mínimo aceptable**: 70-80%
- **Buena cobertura**: 80-90%
- **Excelente cobertura**: 90%+

**Importante recordar:**
- 100% de coverage no garantiza código libre de bugs
- Calidad de pruebas > Cantidad de coverage
- Enfocarse en probar lógica crítica de negocio
- Coverage es una guía, no un objetivo absoluto

### Configuración de Umbrales

```typescript
// jest.config.ts - Ejemplo de configuración de umbrales
coverageThreshold: {
  global: {
    branches: 80,
    functions: 80,
    lines: 80,
    statements: 80
  }
}
```

## Cómo Hacer una Prueba Unitaria Sencilla

### Estructura Básica de una Prueba

Una prueba unitaria en Jest sigue una estructura simple y predecible:

```typescript
// ejemplo.test.ts
describe('Descripción del conjunto de pruebas', () => {
  test('Descripción de lo que debe hacer', () => {
    // Arrange (Preparar)
    const input = 'valor de entrada';
    
    // Act (Actuar)
    const result = functionToTest(input);
    
    // Assert (Verificar)
    expect(result).toBe('valor esperado');
  });
});
```

### Ejemplo 1: Probando una Función Simple

Supongamos que tenemos una función utilitaria:

```typescript
// src/app/core/utils/math.util.ts
export function add(a: number, b: number): number {
  return a + b;
}

export function multiply(a: number, b: number): number {
  return a * b;
}
```

Su prueba correspondiente sería:

```typescript
// src/app/core/utils/math.util.test.ts
import { add, multiply } from './math.util';

describe('Math Utils', () => {
  describe('add function', () => {
    test('should add two positive numbers correctly', () => {
      // Arrange
      const a = 5;
      const b = 3;
      
      // Act
      const result = add(a, b);
      
      // Assert
      expect(result).toBe(8);
    });

    test('should handle negative numbers', () => {
      expect(add(-2, 3)).toBe(1);
      expect(add(-5, -3)).toBe(-8);
    });

    test('should handle zero', () => {
      expect(add(0, 5)).toBe(5);
      expect(add(5, 0)).toBe(5);
    });
  });

  describe('multiply function', () => {
    test('should multiply two numbers correctly', () => {
      expect(multiply(4, 3)).toBe(12);
    });

    test('should return zero when multiplying by zero', () => {
      expect(multiply(5, 0)).toBe(0);
    });
  });
});
```

### Ejemplo 2: Probando un Servicio Angular

```typescript
// src/app/core/services/calculator.service.ts
import { Injectable } from '@angular/core';

@Injectable({
  providedIn: 'root'
})
export class CalculatorService {
  private history: number[] = [];

  calculate(operation: string, a: number, b: number): number {
    let result: number;
    
    switch (operation) {
      case 'add':
        result = a + b;
        break;
      case 'subtract':
        result = a - b;
        break;
      default:
        throw new Error('Operación no soportada');
    }
    
    this.history.push(result);
    return result;
  }

  getHistory(): number[] {
    return [...this.history];
  }

  clearHistory(): void {
    this.history = [];
  }
}
```

Prueba del servicio:

```typescript
// src/app/core/services/calculator.service.test.ts
import { TestBed } from '@angular/core/testing';
import { CalculatorService } from './calculator.service';

describe('CalculatorService', () => {
  let service: CalculatorService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(CalculatorService);
  });

  test('should be created', () => {
    expect(service).toBeTruthy();
  });

  describe('calculate method', () => {
    test('should add two numbers correctly', () => {
      const result = service.calculate('add', 5, 3);
      expect(result).toBe(8);
    });

    test('should subtract two numbers correctly', () => {
      const result = service.calculate('subtract', 10, 4);
      expect(result).toBe(6);
    });

    test('should throw error for unsupported operation', () => {
      expect(() => {
        service.calculate('divide', 10, 2);
      }).toThrow('Operación no soportada');
    });

    test('should add result to history', () => {
      service.calculate('add', 2, 3);
      service.calculate('subtract', 10, 5);
      
      const history = service.getHistory();
      expect(history).toEqual([5, 5]);
    });
  });

  describe('history management', () => {
    test('should return empty history initially', () => {
      expect(service.getHistory()).toEqual([]);
    });

    test('should clear history', () => {
      service.calculate('add', 1, 1);
      service.clearHistory();
      
      expect(service.getHistory()).toEqual([]);
    });
  });
});
```

### Ejemplo 3: Probando un Componente Simple con Angular Testing Library

```typescript
// src/app/shared/components/counter.component.ts
import { Component, signal } from '@angular/core';

@Component({
  selector: 'app-counter',
  template: `
    <div>
      <p data-testid="counter-value">Count: {{ count() }}</p>
      <button data-testid="increment-btn" (click)="increment()">+</button>
      <button data-testid="decrement-btn" (click)="decrement()">-</button>
      <button data-testid="reset-btn" (click)="reset()">Reset</button>
    </div>
  `
})
export class CounterComponent {
  count = signal(0);

  increment() {
    this.count.update(value => value + 1);
  }

  decrement() {
    this.count.update(value => value - 1);
  }

  reset() {
    this.count.set(0);
  }
}
```

Prueba del componente:

```typescript
// src/app/shared/components/counter.component.test.ts
import { render, screen, fireEvent } from '@testing-library/angular';
import { CounterComponent } from './counter.component';

describe('CounterComponent', () => {
  test('should render initial count as 0', async () => {
    await render(CounterComponent);
    
    expect(screen.getByTestId('counter-value')).toHaveTextContent('Count: 0');
  });

  test('should increment count when + button is clicked', async () => {
    await render(CounterComponent);
    
    const incrementBtn = screen.getByTestId('increment-btn');
    fireEvent.click(incrementBtn);
    
    expect(screen.getByTestId('counter-value')).toHaveTextContent('Count: 1');
  });

  test('should decrement count when - button is clicked', async () => {
    await render(CounterComponent);
    
    // Primero incrementamos para tener un valor positivo
    fireEvent.click(screen.getByTestId('increment-btn'));
    fireEvent.click(screen.getByTestId('increment-btn'));
    
    // Luego decrementamos
    fireEvent.click(screen.getByTestId('decrement-btn'));
    
    expect(screen.getByTestId('counter-value')).toHaveTextContent('Count: 1');
  });

  test('should reset count to 0 when reset button is clicked', async () => {
    await render(CounterComponent);
    
    // Incrementamos varias veces
    fireEvent.click(screen.getByTestId('increment-btn'));
    fireEvent.click(screen.getByTestId('increment-btn'));
    fireEvent.click(screen.getByTestId('increment-btn'));
    
    // Reseteamos
    fireEvent.click(screen.getByTestId('reset-btn'));
    
    expect(screen.getByTestId('counter-value')).toHaveTextContent('Count: 0');
  });
});
```

### Mejores Prácticas para Pruebas Sencillas

**1. Nomenclatura Clara**
- Usa nombres descriptivos para tus pruebas
- Sigue el patrón: "should [expected behavior] when [condition]"

**2. Patrón AAA (Arrange, Act, Assert)**
- **Arrange**: Prepara los datos y el estado inicial
- **Act**: Ejecuta la función o acción a probar
- **Assert**: Verifica que el resultado sea el esperado

**3. Una Prueba, Una Responsabilidad**
- Cada prueba debe verificar un solo comportamiento
- Evita pruebas que verifiquen múltiples cosas

**4. Datos de Prueba Significativos**
- Usa valores que tengan sentido en el contexto
- Evita números mágicos sin explicación

**5. Limpieza entre Pruebas**
- Usa `beforeEach` y `afterEach` para setup y cleanup
- Asegúrate de que las pruebas sean independientes

## Enlaces a Documentación Oficial

### Jest

**Documentación Principal**
- [Jest Official Documentation](https://jestjs.io/docs/getting-started) - Guía completa y referencia de API
- [Jest Configuration](https://jestjs.io/docs/configuration) - Opciones de configuración detalladas
- [Jest CLI Options](https://jestjs.io/docs/cli) - Comandos y opciones de línea de comandos

**Guías Específicas**
- [Testing Asynchronous Code](https://jestjs.io/docs/asynchronous) - Pruebas de código asíncrono
- [Mock Functions](https://jestjs.io/docs/mock-functions) - Guía completa de mocking
- [Snapshot Testing](https://jestjs.io/docs/snapshot-testing) - Pruebas de snapshot para UI
- [Code Coverage](https://jestjs.io/docs/code-coverage) - Configuración y uso de cobertura

**Recursos Adicionales**
- [Jest Cheat Sheet](https://github.com/sapegin/jest-cheat-sheet) - Referencia rápida de sintaxis
- [Jest Community](https://jestjs.io/community) - Recursos de la comunidad

### Angular Testing Library

**Documentación Principal**
- [Angular Testing Library Docs](https://testing-library.com/docs/angular-testing-library/intro) - Introducción y conceptos básicos
- [API Reference](https://testing-library.com/docs/angular-testing-library/api) - Referencia completa de API
- [Examples](https://testing-library.com/docs/angular-testing-library/examples) - Ejemplos prácticos

**Testing Library Core**
- [Guiding Principles](https://testing-library.com/docs/guiding-principles) - Filosofía y principios fundamentales
- [Queries](https://testing-library.com/docs/queries/about) - Guía de queries para encontrar elementos
- [User Events](https://testing-library.com/docs/user-event/intro) - Simulación de interacciones de usuario

**Recursos Específicos para Angular**
- [Component Testing](https://testing-library.com/docs/angular-testing-library/examples#testing-components) - Pruebas de componentes
- [Service Testing](https://testing-library.com/docs/angular-testing-library/examples#testing-services) - Pruebas de servicios
- [Router Testing](https://testing-library.com/docs/angular-testing-library/examples#testing-with-router) - Pruebas con Angular Router

### Documentación de Angular Testing

**Angular Official Testing Guide**
- [Angular Testing Guide](https://angular.io/guide/testing) - Guía oficial de Angular para testing
- [Testing Services](https://angular.io/guide/testing-services) - Pruebas específicas de servicios
- [Testing Components](https://angular.io/guide/testing-components-basics) - Fundamentos de pruebas de componentes
- [Testing Pipes](https://angular.io/guide/testing-pipes) - Pruebas de pipes personalizados

### Herramientas Complementarias

**Jest Preset Angular**
- [jest-preset-angular](https://github.com/thymikee/jest-preset-angular) - Configuración específica para Angular
- [Setup Guide](https://github.com/thymikee/jest-preset-angular#setup) - Guía de configuración paso a paso

**Testing Utilities**
- [@testing-library/jest-dom](https://github.com/testing-library/jest-dom) - Matchers adicionales para DOM
- [@testing-library/user-event](https://github.com/testing-library/user-event) - Eventos de usuario más realistas

### Recursos de Aprendizaje

**Cursos y Tutoriales**
- [Testing JavaScript](https://testingjavascript.com/) - Curso completo de Kent C. Dodds
- [Angular Testing Masterclass](https://angular-university.io/course/angular-testing-course) - Curso específico de Angular
- [Jest Crash Course](https://www.youtube.com/watch?v=7r4xVDI2vho) - Tutorial en video

**Blogs y Artículos**
- [Kent C. Dodds Blog](https://kentcdodds.com/blog) - Artículos sobre testing y mejores prácticas
- [Angular Blog - Testing](https://blog.angular.io/tagged/testing) - Artículos oficiales sobre testing en Angular
- [Jest Blog](https://jestjs.io/blog) - Noticias y actualizaciones de Jest

### Comunidad y Soporte

**Foros y Discusiones**
- [Jest GitHub Discussions](https://github.com/facebook/jest/discussions) - Preguntas y discusiones sobre Jest
- [Angular Discord](https://discord.gg/angular) - Comunidad de Angular con canal de testing
- [Testing Library Discord](https://discord.gg/testing-library) - Comunidad específica de Testing Library

**Stack Overflow Tags**
- [jest](https://stackoverflow.com/questions/tagged/jest) - Preguntas sobre Jest
- [angular-testing](https://stackoverflow.com/questions/tagged/angular-testing) - Preguntas sobre testing en Angular
- [angular-testing-library](https://stackoverflow.com/questions/tagged/angular-testing-library) - Preguntas específicas de Angular Testing Library

---

## Comandos Rápidos de Referencia

```bash
# Ejecutar todas las pruebas
npm run test

# Ejecutar pruebas con cobertura
npm run test:unit

# Ejecutar pruebas en modo watch
npm run test:watch

# Ejecutar pruebas específicas
npm run test -- --testNamePattern="Calculator"

# Ejecutar pruebas de un archivo específico
npm run test -- calculator.service.test.ts

# Generar reporte de cobertura en HTML
npm run test:unit && open coverage/index.html
```

¡Con esta guía tienes todo lo necesario para comenzar a escribir pruebas unitarias efectivas en tu proyecto Angular!