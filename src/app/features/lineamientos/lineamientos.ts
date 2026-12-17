import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { VacacionesAdminService } from '../../core/services/vacacionesadmin.service';
import { GuidelinesMetadata } from '../../core/models/portal.model';
import { hasPortalPermission } from '../../core/signals/portal-access.signal';
import { ToastService } from '../../layouts/components/general/toast.service';
import { getPortalErrorMessage } from '../../core/utils/user-error-message.util';
import { LoadingSpinnerComponent } from '../../shared/components/loading-spinner/loading-spinner.component';

const MAX_BYTES = 20 * 1024 * 1024;

/**
 * Lineamientos de vacaciones (RF12-14). Todos los colaboradores consultan y descargan
 * el PDF vigente; quien tiene GUIDELINES_WRITE puede subir una nueva versión.
 * La versión cargada viaja en If-Match para no pisar una actualización de otra persona.
 */
@Component({
  selector: 'app-lineamientos',
  standalone: true,
  imports: [CommonModule, LoadingSpinnerComponent],
  templateUrl: './lineamientos.html',
  styleUrl: './lineamientos.scss'
})
export class LineamientosPage implements OnInit {
  private adminService = inject(VacacionesAdminService);
  private toastService = inject(ToastService);

  public metadata = signal<GuidelinesMetadata | null>(null);
  public loading = signal(false);
  public opening = signal(false);
  public uploading = signal(false);
  public selectedFile = signal<File | null>(null);
  public fileError = signal<string | null>(null);
  public dragOver = signal(false);

  public readonly canUpload = computed(() => hasPortalPermission('GUIDELINES_WRITE'));

  ngOnInit(): void {
    this.cargar();
  }

  public cargar(): void {
    this.loading.set(true);
    this.adminService.getGuidelinesMetadata().subscribe({
      next: meta => {
        this.metadata.set(meta);
        this.loading.set(false);
      },
      error: err => {
        this.loading.set(false);
        this.toastService.show(getPortalErrorMessage(err), 'error');
      }
    });
  }

  /** Abre el PDF en una pestaña nueva (view=true) o lo descarga. */
  public abrir(download: boolean): void {
    if (this.opening()) return;
    this.opening.set(true);
    this.adminService.getGuidelinesPdf().subscribe({
      next: blob => {
        this.opening.set(false);
        const url = URL.createObjectURL(new Blob([blob], { type: 'application/pdf' }));
        if (download) {
          const link = document.createElement('a');
          link.href = url;
          link.download = this.metadata()?.nombreArchivo || 'Lineamientos.pdf';
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        } else {
          // noopener: la pestaña nueva no recibe referencia a esta (window.opener = null).
          window.open(url, '_blank', 'noopener,noreferrer');
        }
        setTimeout(() => URL.revokeObjectURL(url), 60000);
      },
      error: err => {
        this.opening.set(false);
        this.toastService.show(getPortalErrorMessage(err), 'error');
      }
    });
  }

  public onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    this.validarArchivo(input.files?.[0] ?? null);
  }

  /** Arrastrar y soltar sobre la zona de carga: reutiliza el input nativo y la misma validación. */
  public onDragOver(event: DragEvent): void {
    event.preventDefault();
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy';
    this.dragOver.set(true);
  }

  public onDrop(event: DragEvent, input: HTMLInputElement): void {
    event.preventDefault();
    this.dragOver.set(false);
    const files = event.dataTransfer?.files;
    if (!files?.length) return;
    input.files = files;
    this.validarArchivo(files[0]);
  }

  public quitarArchivo(input: HTMLInputElement): void {
    input.value = '';
    this.selectedFile.set(null);
    this.fileError.set(null);
    input.focus();
  }

  private validarArchivo(file: File | null): void {
    this.fileError.set(null);
    this.selectedFile.set(null);
    if (!file) return;

    const isPdf = file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
    if (!isPdf) {
      this.fileError.set('Solo se permiten archivos PDF.');
    } else if (file.size === 0) {
      this.fileError.set('El archivo está vacío.');
    } else if (file.size > MAX_BYTES) {
      this.fileError.set('El archivo no puede pesar más de 20 MB.');
    } else {
      this.selectedFile.set(file);
    }
  }

  public subir(input: HTMLInputElement): void {
    const file = this.selectedFile();
    if (!file || this.uploading()) return;
    const meta = this.metadata();
    const version = meta?.existe ? Number(meta.version ?? 0) : null;

    this.uploading.set(true);
    this.adminService.putGuidelines(file, version).subscribe({
      next: nuevo => {
        this.uploading.set(false);
        this.metadata.set(nuevo ?? meta);
        this.selectedFile.set(null);
        input.value = '';
        this.toastService.show('Lineamientos actualizados.', 'success');
        if (!nuevo) this.cargar();
      },
      error: err => {
        this.uploading.set(false);
        if (err?.status === 412) {
          this.toastService.show('Alguien más actualizó el documento. Se cargó la versión más reciente; vuelve a intentarlo.', 'warning');
          this.cargar();
          return;
        }
        this.toastService.show(getPortalErrorMessage(err), 'error');
      }
    });
  }

  public formatSize(bytes?: number): string {
    if (!bytes) return '';
    if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }

  public formatDate(value?: string): string {
    if (!value) return '';
    const date = new Date(value);
    if (isNaN(date.getTime())) return String(value);
    return date.toLocaleString('es-MX', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  }
}
