import { Component, EventEmitter, Input, Output } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DialogModule } from 'primeng/dialog';

/**
 * Popup reutilizable con formato estándar "Marca Coppel":
 * - Encabezado navy con subrayado amarillo y botón cerrar blanco
 *   (estilos base de .p-dialog en styles/primeng-overrides.scss)
 * - Cuerpo con proyección de contenido y alto según su contenido
 * - Footer con Cancelar (contorno) y Guardar (azul rey, o rojo si saveVariant="danger")
 * - Ancho unificado (95%, máx. 1100px por defecto)
 */
@Component({
    selector: 'app-popup',
    standalone: true,
    imports: [CommonModule, DialogModule],
    templateUrl: './popup.component.html',
    styleUrl: './popup.component.scss'
})
export class PopupComponent {
    @Input() title = '';
    @Input() visible = false;
    @Input() saveLabel = 'Guardar';
    @Input() cancelLabel = 'Cancelar';
    @Input() showFooter = true;
    @Input() showSaveButton = true;
    @Input() saveDisabled = false;
    @Input() width = '95%';
    @Input() maxWidth = '1100px';
    @Input() styleClass = '';

    /** Estilo del botón principal: azul rey, o rojo para acciones destructivas (Quitar, Rechazar). */
    @Input() saveVariant: 'primary' | 'danger' = 'primary';

    /**
     * Z-index base del diálogo. Se expone para los casos en que el popup se
     * abre dentro de otro diálogo y necesita quedar por encima de él.
     */
    @Input() baseZIndex = 0;

    /**
     * Elemento al que se ancla el diálogo. Se usa 'body' cuando el popup vive
     * dentro de un contenedor con scroll o con transform, que de otro modo
     * recortaría o desplazaría la ventana.
     */
    @Input() appendTo: any = undefined;

    @Output() visibleChange = new EventEmitter<boolean>();
    @Output() save = new EventEmitter<void>();
    @Output() cancel = new EventEmitter<void>();
    @Output() close = new EventEmitter<void>();

    onClose(): void {
        this.visible = false;
        this.visibleChange.emit(false);
        this.close.emit();
    }

    onSave(): void {
        this.save.emit();
    }

    onCancel(): void {
        this.cancel.emit();
        this.onClose();
    }
}
