# Coppel Framework - Angular SPA Template

[![Angular](https://img.shields.io/badge/Angular-21.1.5-red.svg)](https://angular.io/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.9.3-blue.svg)](https://www.typescriptlang.org/)
[![PrimeNG](https://img.shields.io/badge/PrimeNG-21.1.1-orange.svg)](https://primeng.org/)
[![Coltrane](https://img.shields.io/badge/ColtranePrime-2.0.1-yellow.svg)](https://coltrane.coppel.com/)

Una plantilla moderna de Angular SPA que implementa las mejores prácticas de desarrollo, autenticación empresarial con Microsoft Entra ID, y el sistema de diseño Coltrane de Grupo Coppel.

Para saber más sobre la plantilla recomendamos **leer el archivo general de la carpeta de documentación (docs)**

## 🚀 Características Principales

### ✨ Arquitectura Moderna
- **Signal-First Architecture**: Gestión de estado reactivo con Angular Signals
- **Standalone Components**: Arquitectura modular sin NgModules
- **Functional Providers**: Configuración moderna de servicios
- **Lazy Loading**: Carga diferida optimizada

### 🔐 Autenticación Empresarial
- **Microsoft Entra ID**: Integración completa con MSAL Angular
- **Single Sign-On**: Autenticación unificada empresarial
- **Token Management**: Gestión automática y renovación de tokens
- **Profile Integration**: Sincronización con Microsoft Graph API

### 🎨 Sistema de Diseño
- **Coltrane Design System**: Sistema oficial de Grupo Coppel
- **PrimeNG Integration**: Componentes UI empresariales
- **Responsive Design**: Adaptativo para todos los dispositivos
- **Dark Mode Support**: Soporte para modo oscuro

### ⚡ Rendimiento y Monitoreo
- **Core Web Vitals**: Monitoreo automático de métricas
- **API Caching**: Sistema de cache inteligente
- **Performance Monitoring**: Seguimiento detallado
- **Error Handling**: Manejo centralizado de errores

## 🛠️ Tecnologías

### Core Framework
- **Angular 20.3.6**: Framework principal con las últimas características
- **TypeScript 5.8.2**: Tipado estático y características modernas
- **RxJS 7.8.0**: Programación reactiva para operaciones asíncronas

### UI/UX
- **PrimeNG 20.2.0**: Biblioteca de componentes UI empresariales
- **Coltrane Design System**: Sistema de diseño de Grupo Coppel
- **Angular CDK**: Herramientas de desarrollo de componentes
- **SCSS**: Preprocesador CSS para estilos avanzados

### Autenticación
- **@azure/msal-angular 4.0.15**: Biblioteca oficial de Microsoft para Angular
- **@azure/msal-browser 4.15.0**: Core de MSAL para navegadores

## 📦 Instalación

### Prerrequisitos
- Node.js 20.x o superior
- npm 9.x o superior
- Angular CLI 20.x

### Pasos de Instalación

1. **Clonar el repositorio**
```bash
git clone <repository-url>
cd coppelframework-webclient-angularspa
```

2. **Instalar dependencias**
```bash
npm install
```

3. **Configurar variables de entorno**
```bash
# Configurar archivos de environment según el entorno
# src/environments/environment.local.ts
# src/environments/environment.development.ts
# src/environments/environment.staging.ts
```

4. **Ejecutar la aplicación**
```bash
# Desarrollo local
npm run start:local

# Desarrollo
npm run start:dev

# QA/Staging
npm run start:qa
```

## 🚀 Scripts Disponibles

```bash
# Desarrollo
npm run start          # Servidor de desarrollo (producción)
npm run start:local    # Servidor local
npm run start:dev      # Servidor desarrollo
npm run start:qa       # Servidor staging

# Build
npm run build          # Build producción
npm run build:local    # Build local
npm run build:dev      # Build desarrollo
npm run build:qa       # Build staging

# Pruebas
npm run test           # Ejecutar pruebas unitarias
npm run test:unit      # Ejecutar pruebas unitarias con cobertura
npm run test:watch     # Ejecutar pruebas en modo watch

# Utilidades
npm run watch          # Build con watch mode
```

## 🧪 Pruebas Unitarias

El proyecto utiliza **Jest** como framework principal para pruebas unitarias, configurado específicamente para Angular con las siguientes librerías:

### Librerías de Testing
- **Jest 30.2.0**: Framework de testing principal
- **jest-preset-angular 15.0.3**: Preset específico para proyectos Angular
- **@testing-library/angular 18.1.0**: Utilidades para testing de componentes Angular
- **@testing-library/jest-dom 6.9.1**: Matchers adicionales para DOM testing
- **@testing-library/user-event 14.6.1**: Simulación de eventos de usuario
- **jest-environment-jsdom 30.2.0**: Entorno DOM para las pruebas
- **ts-jest 29.4.5**: Transformador TypeScript para Jest

### Configuración
- **Cobertura de código**: Reportes en formato text, lcov y html
- **Reportes**: Generación automática de reportes XML para SonarQube
- **Entorno**: jsdom para simulación del navegador
- **Archivos de prueba**: Patrón `*.test.ts`

### Ejecutar Pruebas
```bash
# Ejecutar todas las pruebas unitarias
npm run test:unit

## 📁 Estructura del Proyecto

```
src/
├── app/
│   ├── core/                    # Funcionalidades centrales
│   │   ├── factories/           # Providers funcionales
│   │   ├── interceptors/        # HTTP interceptors
│   │   ├── models/              # Interfaces y tipos
│   │   ├── services/            # Servicios de negocio
│   │   └── signals/             # Estado global con Signals
│   ├── features/                # Páginas y funcionalidades
│   ├── layouts/                 # Componentes de layout
│   └── environments/            # Configuraciones de entorno
├── styles/                      # Estilos globales
│   ├── vendors/coltrane/        # Sistema de diseño Coltrane
│   └── templates/               # Plantillas de estilos
└── public/                      # Assets estáticos
```

## 📚 Documentación Específica

### 🏗️ Arquitectura y Core
- [**Autenticación MSAL**](docs/msal-authentication.md) - Sistema dual de autenticación con Microsoft Entra ID
- [**Sistema de Signals**](docs/signals-system.md) - Gestión de estado reactivo Signal-First
- [**Almacenamiento Seguro**](docs/secure-storage.md) - Encriptación AES-GCM con PBKDF2
- [**Interceptores HTTP**](docs/http-interceptors-services.md) - Autenticación automática y cache inteligente

### 🎨 UI/UX y Layouts
- [**Sistema de Layouts**](docs/layout-system.md) - Layouts dinámicos simple/full con switching automático
- [**Navegación y Menús**](docs/menu-navigation.md) - Sistema de menús dinámicos con APIs configurables
- [**Sistema de Diseño Coltrane**](docs/coltrane-design-system.md) - Design tokens, tipografía e iconos

### 📱 Features y Configuración
- [**Features y Páginas**](docs/features-pages.md) - Páginas funcionales y rutas protegidas
- [**Configuración de App**](docs/app-configuration.md) - Configuración dinámica desde APIs externas
- [**Monitoreo de Performance**](docs/performance-monitoring.md) - Core Web Vitals y métricas personalizadas

