// toast.component.ts
import { Component } from '@angular/core';
import { AsyncPipe, NgForOf, NgClass } from '@angular/common';
import { ToastService } from './toast.service';

@Component({
  selector: 'app-toast',
  standalone: true,
  imports: [NgForOf, AsyncPipe, NgClass],
  styleUrl: './toast.component.scss',
  template: `
  <div class="toast-container">
    <div *ngFor="let toast of toastService.toasts$ | async"
         class="toast show"
         [ngClass]="{
           'bg-success': toast.type === 'success',
           'bg-danger': toast.type === 'error',
           'bg-info': toast.type === 'info',
           'bg-warning': toast.type === 'warning'
         }"
         role="alert">
      <div class="toast-body">
        {{ toast.message }}
      </div>
      <button type="button" class="btn-close"
              (click)="toastService.dismiss(toast.id)"
              aria-label="Close">×</button>
    </div>
  </div>
  `
})
export class ToastComponent {
  constructor(public toastService: ToastService) {}
}
