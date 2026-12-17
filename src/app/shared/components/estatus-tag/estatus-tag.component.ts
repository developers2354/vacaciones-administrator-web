import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { estatusVisual } from '../../../core/utils/estatus.util';

/** Etiqueta de estatus de solicitud: ícono + texto + color (no depende solo del color). */
@Component({
  selector: 'app-estatus-tag',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <span class="estatus estatus--{{ visual().variante }}">
      <svg viewBox="0 0 16 16" width="14" height="14" aria-hidden="true" fill="none" stroke="currentColor"
        stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">
        @switch (visual().icono) {
          @case ('reloj') { <circle cx="8" cy="8" r="6" /><path d="M8 4.75V8l2.25 1.5" /> }
          @case ('check') { <path d="m3.5 8.5 3 3 6-7" /> }
          @case ('cruz') { <path d="m4.5 4.5 7 7m0-7-7 7" /> }
          @case ('flechas') { <path d="M3 6h9l-2.5-2.5M13 10H4l2.5 2.5" /> }
          @default { <path d="M4 8h8" /> }
        }
      </svg>
      {{ visual().etiqueta }}
    </span>
  `,
  styleUrl: './estatus-tag.component.scss'
})
export class EstatusTagComponent {
  readonly estatus = input<string | null | undefined>();
  protected readonly visual = computed(() => estatusVisual(this.estatus()));
}
