# Sistema de Diseño Coltrane

## 🎯 Objetivo

Sistema de diseño oficial de Grupo Coppel que proporciona **design tokens**, **tipografía**, **iconografía** e integración con **PrimeNG** para interfaces consistentes.

## 🏗️ Arquitectura

```mermaid
graph TB
    A[Design Tokens] --> B[Typography]
    A --> C[Icons]
    A --> D[PrimeNG Integration]
```

## 🎨 Design Tokens

### Colores
```scss
// Interactive
--color-primary: #1C42E8;
--color-primary-hover: #081754;
--color-primary-press: #05297A;
--color-secondary: #F3F3F3;

// Brand Coppel
--color-brand-coppel: #F0D224;
--color-brand-bancoppel: #05297A;
--color-brand-sales: #C8180D;

// Estados
--color-text-error: #C8180D;
--color-text-warning: #CF4600;
--color-text-success: #2E8A41;
--color-text-info: #0062A5;

// Background
--color-background-body: #FFFFFF;
--color-background-dark: #4A4A4A;
--color-background-neutral: #BDBDBD;
```

### Espaciado
```scss
--spacing-1: 4px;   --spacing-6: 24px;
--spacing-2: 8px;   --spacing-7: 32px;
--spacing-3: 12px;  --spacing-8: 40px;
--spacing-4: 16px;  --spacing-9: 48px;
--spacing-5: 20px;  --spacing-10: 56px;
```

### Border Radius
```scss
--rounded-none: 0px;
--rounded-sm: 8px;
--rounded-md: 16px;
--rounded-full: 999px;
```

## 🔤 Tipografía

### Fuentes Locales
```scss
// Playfair Display - Títulos
@font-face {
  font-family: 'Playfair Display';
  src: url('../../../../public/fonts/PlayfairDisplay-Medium.ttf');
}

// Poppins - Texto
@font-face {
  font-family: 'Poppins';
  src: url('../../../../public/fonts/Poppins-Regular.ttf');
}
```

### Tamaños de Texto
```scss
--font-size-display: 48px;     // 36px mobile
--font-size-h1: 36px;          // 28px mobile
--font-size-h2: 28px;          // 24px mobile
--font-size-h3: 24px;          // 20px mobile
--font-size-subheader: 20px;   // 18px mobile
--font-size-body: 16px;
--font-size-small: 14px;
--font-size-caption: 12px;
--font-size-caption-mini: 11px;
```

### Clases de Tipografía
```html
<!-- Títulos -->
<h1 class="cl-display">Display</h1>
<h1 class="cl-header-1">Header 1</h1>
<h2 class="cl-header-2">Header 2</h2>
<h3 class="cl-header-3">Header 3</h3>

<!-- Subtítulos -->
<p class="cl-subheader-1">Subheader 1</p>
<p class="cl-subheader-2">Subheader 2</p>

<!-- Texto -->
<p class="cl-body">Body text</p>
<p class="cl-small">Small text</p>
<p class="cl-caption">Caption text</p>
```

## 🎨 Características Únicas

### CSS Custom Properties
- Tokens centralizados en :root
- Soporte para temas dinámicos
- Fácil personalización por marca

### Iconos Coltrane
- Catálogo completo disponible en `/coltrane-icons`
- Sintaxis: `<i class="clt clt-{nombre}"></i>`
- Formateo automático con utilities

### PrimeNG Integration
- PrimeNG 19.1.3 integrado
- Estilos personalizados con tokens Coltrane
- Componentes disponibles en `/coltrane-prime`

### Responsive Design
- Tamaños adaptativos automáticos
- Media queries integradas
- Font display optimization

### Responsive Design
- Tamaños de fuente adaptativos
- Breakpoints móviles automáticos
- Media queries integradas

