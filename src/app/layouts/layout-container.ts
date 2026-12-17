import { Component } from '@angular/core';

import { currentLayoutSignal } from '../core/services/layout.service';
import { CustomLayout } from './custom-layout/custom-layout';
import { FullLayout } from './full-layout/full-layout';

@Component({
  selector: 'app-layout-container',
  standalone: true,
  imports: [CustomLayout, FullLayout],
  template: `
    @switch (currentLayout()) {
      @case ('simple') {
        <app-custom-layout />
      }
      @case ('full') {
        <app-full-layout />
      }
      @default {
        <app-full-layout />
      }
    }
  `
})
export class LayoutContainer {
  protected currentLayout = currentLayoutSignal;
}

