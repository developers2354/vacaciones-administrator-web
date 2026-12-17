import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-key-value-display',
  standalone: true,
  imports: [],
  templateUrl: './key-value-display.component.html',
  styleUrl: './key-value-display.component.scss'
})
export class KeyValueDisplayComponent {
  @Input() label = '';
  @Input() value = '';
}
