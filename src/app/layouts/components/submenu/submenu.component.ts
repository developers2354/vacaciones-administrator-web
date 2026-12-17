import { Component, OnDestroy, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Subscription } from 'rxjs';

import { CommonModule } from '@angular/common';
import { TabsModule } from 'primeng/tabs';
import { RouterLink } from '@angular/router';
import { createMenuService } from '../../../core/services/menu.service';
import { MenuOptionModel } from '../../../core/models/menu.model';

@Component({
  selector: 'app-submenu',
  standalone: true,
  imports: [CommonModule, RouterLink, TabsModule],
  templateUrl: './submenu.component.html'
})
export class SubmenuComponent implements OnDestroy {
  public menuItems: Array<MenuOptionModel> | undefined;
  public menuData$!: Subscription;

  private http = inject(HttpClient);
  private menuService = createMenuService(this.http);

  public formatIcon = (icon: string) => 'clt icon clt-' + icon;

  constructor() {
    this.loadMenuData();
  }

  ngOnDestroy(): void {
    this.menuData$?.unsubscribe();
  }

  private loadMenuData(): void {
    this.menuData$ = this.menuService.fetchNavbarMenu().subscribe({
      next: (response: MenuOptionModel[]) => {
        this.menuItems = response;
      },
      error: (error: Error) => {
        console.error('Error loading navbar menu:', error);
      }
    });
  }
}
