/**
 * Modelo de opción de menú principal
 */
export interface MenuOptionModel {
    name: string,
    url: string,
    icon: string,
    /**
     * Ruta de una imagen para usar como icono en lugar del glyph de la fuente.
     * Cuando viene definida tiene prioridad sobre `icon`. Sirve para opciones
     * cuyo glyph no esta disponible en todas las versiones de la fuente de iconos.
     */
    iconImage?: string,
    /**
     * Si viene definida, la opción no navega: emite esta acción al sidebar
     * (p. ej. 'download-guidelines' descarga el PDF de Lineamientos, RF12).
     */
    action?: string,
    children?: Array<SubMenuOptionModel>
}

/**
 * Modelo de submenú anidado
 */
interface SubMenuOptionModel {
    title: any;
    menu?: Array<MenuOptionModel>
}