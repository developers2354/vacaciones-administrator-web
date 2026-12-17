# Guía de Inicialización y Configuración: Plantilla Angular

Este documento describe los pasos esenciales para configurar el entorno de desarrollo, la gestión de dependencias y la estrategia de configuración dinámica mediante un **Fake API**.

## 1. Información General y Lineamientos de Arquitectura

Esta sección define el alcance tecnológico de la plantilla, las estrategias de autenticación y la filosofía de diseño adoptada a partir de las versiones recientes de Angular.

### 1. Alcance Tecnológico y Autenticación

Es fundamental distinguir el propósito de nuestras herramientas y cómo gestionamos la seguridad en los desarrollos internos.

#### Enfoque: Desarrollo Interno vs. Externo
*   **Angular:** Es el estándar definido para **Sistemas Internos** y herramientas corporativas administrativas.
*   **Modern.js (React):** Se reserva exclusivamente para desarrollos orientados a **Clientes Externos**, donde se prioriza el SEO y el rendimiento de cara al consumidor final.

#### Implementación de Autenticación (MSAL)
La plantilla incluye una integración de ejemplo con **MSAL (Microsoft Authentication Library)**.

> ⚠️ **Aviso Importante para los Equipos de Desarrollo:**
> La integración de MSAL incluida es **estrictamente un ejemplo de referencia**.
> *   No representa la implementación final de seguridad para todos los casos.
> *   La lógica de negocio, roles, permisos y manejo de tokens es responsabilidad del equipo de desarrollo, quienes deben adaptarla según los requerimientos específicos de su proyecto.

### 2. Nueva Arquitectura de Plantillas (Angular v19+)

A partir de la versión 19 de Angular, hemos rediseñado nuestras plantillas base con un enfoque minimalista y eficiente.

#### Filosofía de Diseño
El objetivo principal es ofrecer una base de código más limpia ("Clean Template") que elimine el ruido innecesario y facilite el mantenimiento a largo plazo.

#### Ventajas Operativas
1.  **Migraciones Ágiles:** La estructura simplificada reduce drásticamente la fricción al actualizar entre versiones mayores del framework.
2.  **Tiempo Estimado de Actualización:** Hemos optimizado la plantilla para que una migración de versión tome aproximadamente **1 día hábil** (dedicando la mayor parte de este tiempo a pruebas de regresión y validación, más que a resolver conflictos de código).
3.  **Tooling Integrado:** Se entrega con herramientas de calidad de código (Linting/Formateo) y configuraciones base listas para usar, asegurando que todos los proyectos nazcan con las mejores prácticas desde el día uno.

## 2. Instalación de Dependencias

Para garantizar la correcta instalación de las librerías necesarias, es indispensable configurar el acceso al repositorio privado de la empresa.

### Requisito: Archivo `.npmrc`

Es necesario crear o tener un archivo `.npmrc` en la raíz del proyecto. Este archivo debe contener la configuración que apunta al **Nexus corporativo**.

> **Nota #1:** Sin este archivo, la instalación de paquetes fallará al intentar buscar librerías privadas en el registro público de npm.

Para garantizar el correcto funcionamiento y la instalación de las dependencias de este proyecto, es **indispensable** configurar el acceso al repositorio Nexus privado de Coppel antes de iniciar.

El proyecto utiliza un registro privado para gestionar paquetes internos y cacheados. Si intentas instalar las dependencias sin esta configuración, es muy probable que la instalación falle o no se encuentren ciertos paquetes.

Antes de ejecutar el comando `npm install`, debes crear un archivo de configuración para npm en la raíz del proyecto.

1.  Crea un archivo llamado `.npmrc` en la carpeta raíz del proyecto (al mismo nivel que `package.json`).
2.  Agrega el siguiente contenido al archivo:

```ini
registry=https://nexus.coppel.com/repository/npm
//nexus.coppel.com/:_auth=<TU_AUTH_BASE64>
```

**Nota #2:** El nexus de la empresa puede presentar intermitencia y problemas que salen de nuestro alcance en Arquitectura, si falla en la primera instancia por favor reintentar tiempo después

**Nota #3:** Antes de reportar algún problema con el Nexus favor de **ASEGURARSE QUE SI ESTAN APUNTANDO AL NEXUS DE LA EMPRESA** el cual debe empezar con https://nexus.coppel.com

## 3. Ejecución del Entorno Local: Fake API

Para levantar la plantilla de Angular en tu máquina local, se requiere la ejecución de un servicio auxiliar denominado **Fake API**.

### ¿Qué es el Fake API?

Es un servidor Node.js ligero que simula el comportamiento de un backend real durante el desarrollo local. Su función principal es exponer los archivos de configuración (p. ej. `settings.json`, menús) que la aplicación Angular consume al arrancar vía `http://localhost:3200`.

> ⚠️ **Importante:** Si el Fake API no está corriendo cuando levantes la app, la señal `isAppConfigLoaded` permanecerá en `false` y la ruta `/landing` mostrará las instrucciones de configuración en lugar del contenido normal. La aplicación **no crashea** — simplemente opera sin configuración del servidor.

### Pasos para levantar el Fake API

**1. Descarga el ejecutable**

Descarga el paquete del Fake API desde el siguiente enlace:

📥 [Descargar Fake API](https://drive.google.com/file/d/1_DCYV6FEAa_DK9rh2q1XsSDYOS4Jarmg/view?usp=drive_link)

**2. Coloca el ejecutable en la raíz del proyecto**

Mueve la carpeta descargada a la raíz del proyecto Angular, al mismo nivel que `package.json`:

```
coppelframework-webclient-angularspa/
├── fake-api/          ← aquí
├── src/
├── package.json
└── ...
```

**3. Instala las dependencias del Fake API**

Entra a la carpeta del Fake API e instala sus dependencias:

```bash
cd fake-api
npm install
```

**4. Levanta el Fake API**

Desde la carpeta del Fake API, ejecuta:

```bash
npm run start
```

El servicio quedará escuchando en `http://localhost:3200`. Puedes verificarlo abriendo esa URL en tu navegador — deberías ver una respuesta JSON.

**5. Levanta la aplicación Angular**

Con el Fake API corriendo, abre **otra terminal** en la raíz del proyecto y ejecuta:

```bash
npm run start
```

**6. Verifica que todo funcione**

Abre `http://localhost:4200` en tu navegador. Si la configuración se cargó correctamente, el mensaje de advertencia en `/landing` desaparecerá y la aplicación iniciará normalmente con el menú y la configuración del servidor.

## 4. Estrategia de Configuración en Tiempo de Ejecución (Runtime Configuration)

Desde el equipo de Arquitectura, implementamos un patrón de configuración externa en lugar de mantener la configuración "quemada" (*hardcoded*) dentro del código fuente.

### El Problema
En el desarrollo tradicional, configuraciones como títulos, visibilidad de menús o URLs de servicios suelen estar dentro de los archivos de entorno (`environment.ts`). Esto implica que, ante cualquier cambio menor (ej. corregir el nombre de la aplicación), se requiere:
1. Modificar el código.
2. Generar un nuevo **Build**.
3. Realizar un **Redespliegue** completo del Frontend.

### La Solución
Al consumir la configuración desde un servicio externo (simulado por el Fake API en local y proveído por el Backend en producción):
*   **Agilidad:** Los cambios de configuración se aplican modificando únicamente la respuesta del servicio o el archivo JSON en el servidor.
*   **Eficiencia:** No es necesario recompilar ni redesplegar el Frontend para ajustes visuales o de parámetros simples.

## 5. Flexibilidad de Implementación

Entendemos que no todos los proyectos requieren este nivel de dinamismo. Por ello, esta arquitectura es una **recomendación**, no una obligación estricta.

Los equipos de desarrollo tienen la libertad de decidir sobre esta implementación:

*   **Opción A (Recomendada):** Mantener la lógica del Fake API para facilitar cambios en producción sin redeploys.
*   **Opción B (Simplificada):** Si el proyecto lo amerita, el equipo puede:
    1. Eliminar la lógica de consumo del API de configuración.
    2. Mover los archivos de configuración (como `settings.json`) al interior del proyecto.
    3. Utilizar las variables de entorno estándar de Angular.