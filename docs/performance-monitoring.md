# Sistema de Monitoreo de Performance

## 🎯 Objetivo

Sistema de monitoreo de **Core Web Vitals** y métricas personalizadas que recolecta datos de rendimiento en tiempo real usando **Performance API** nativa y **PerformanceObserver**.

## 🏗️ Arquitectura

```mermaid
graph TB
    A[Performance API] --> B[PerformanceObserver]
    B --> C[Core Web Vitals]
    C --> D[Custom Metrics]
    D --> E[Analytics System]
```

## 🎛️ API Principal

### Inicialización
```typescript
import { PerformanceMonitorService } from '../core/services';

// Solo en producción
performanceMonitor.initialize();
```

### Core Web Vitals Automáticos
```typescript
// Métricas recolectadas automáticamente:
// - LCP (Largest Contentful Paint)
// - FID (First Input Delay) 
// - CLS (Cumulative Layout Shift)
// - FCP (First Contentful Paint)
// - TTFB (Time to First Byte)

const metrics = performanceMonitor.getMetrics();
```

### Métricas Personalizadas
```typescript
// Registro manual
performanceMonitor.recordCustomMetric('api-call', 250);

// Medición automática de funciones
const result = await performanceMonitor.measureFunction('operation', async () => {
  return await heavyOperation();
});
```

## 🔧 Características Únicas

### PerformanceObserver Nativo
- **LCP Observer**: Detecta elemento más grande renderizado
- **FID Observer**: Mide delay de primera interacción
- **CLS Observer**: Acumula cambios de layout inesperados
- **Fallback**: Performance API básica como respaldo

### Rating Automático
```typescript
// Umbrales según Google Core Web Vitals
const thresholds = {
  'LCP': { good: 2500, poor: 4000 },    // ms
  'FID': { good: 100, poor: 300 },      // ms
  'CLS': { good: 0.1, poor: 0.25 },     // score
  'FCP': { good: 1800, poor: 3000 },    // ms
  'TTFB': { good: 800, poor: 1800 }     // ms
};

// Rating: 'good' | 'needs-improvement' | 'poor'
```

### Navigation Timing Automático
```typescript
// Métricas de carga automáticas al evento 'load'
// - page-load-time: Tiempo total de carga
// - dom-content-loaded: Tiempo hasta DOMContentLoaded
// - first-byte: Time to First Byte
```

### Gestión de Memoria
- **Límite**: Máximo 100 métricas personalizadas
- **Cleanup**: Mantiene últimas 50 al superar límite
- **Clear**: `clearMetrics()` para reset completo

## 💻 Interfaces

### WebVitalsMetric
```typescript
interface WebVitalsMetric {
  name: 'CLS' | 'FID' | 'FCP' | 'LCP' | 'TTFB';
  value: number;
  rating: 'good' | 'needs-improvement' | 'poor';
  delta: number;
  id: string;
  navigationType: string;
}
```

### CustomMetric
```typescript
interface CustomMetric {
  name: string;
  value: number;
  timestamp: number;
  context?: Record<string, any>;
}
```

## 🎯 Casos de Uso

### Monitoreo Automático
- **Core Web Vitals**: Recolección en background
- **Page Load**: Métricas de navegación
- **Resource Timing**: Tiempo de assets

### Métricas de Aplicación
- **API Calls**: Tiempo de respuesta
- **User Actions**: Latencia de interacciones
- **Function Performance**: Operaciones críticas

### Reporting
```typescript
// Reporte textual
const report = performanceMonitor.generatePerformanceReport();

// Datos estructurados
const { webVitals, custom } = performanceMonitor.getMetrics();
```

## 📊 Integración con Analytics

```typescript
// Preparado para:
// - Google Analytics 4
// - DataDog RUM
// - New Relic Browser
// - Custom endpoints

private sendMetricToAnalytics(metric: WebVitalsMetric): void {
  if (environment.production) {
    // gtag('event', metric.name, { value: metric.value });
  }
}
```

## 🛠️ Configuración

```typescript
// app.config.ts
export const appConfig: ApplicationConfig = {
  providers: [
    provideMonitoring(), // Incluye PerformanceMonitorService
  ]
};
```

## 🔄 Flujo

1. **Inicialización**: Solo en producción
2. **Observers**: PerformanceObserver para métricas modernas
3. **Fallback**: Performance API básica
4. **Collection**: Recolección continua
5. **Rating**: Clasificación automática
6. **Analytics**: Envío configurable

## 📈 Beneficios

- **Core Web Vitals**: Cumplimiento de estándares Google
- **Performance Insights**: Datos objetivos de rendimiento
- **Optimización**: Identificación de cuellos de botella
- **User Experience**: Monitoreo de experiencia real
- **Analytics Ready**: Integración con herramientas externas