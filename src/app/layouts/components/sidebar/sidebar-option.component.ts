import { Component, EventEmitter, Input, Output } from '@angular/core';
import { RouterLink } from '@angular/router';

import { MenuOptionModel } from '../../../core/models/menu.model';

@Component({
  selector: 'app-sidebar-option',
  imports: [RouterLink],
  templateUrl: './sidebar-option.component.html'
})
export class SidebarOptionComponent {

  @Input() item: MenuOptionModel | undefined;
  @Input() selectedItem: MenuOptionModel | undefined;
  @Input() size: string | undefined;

  @Output() selected = new EventEmitter<MenuOptionModel>();
  /** Opciones con `action` (no navegan): el sidebar decide qué hacer. */
  @Output() action = new EventEmitter<MenuOptionModel>();

  public runAction(item: MenuOptionModel) {
    this.action.emit(item);
  }

  public selectOption(item: MenuOptionModel) {
    this.selected.emit(item as MenuOptionModel);
  }

  public formatIcon = (icon: string) => icon.startsWith('pi ') ? icon : 'clt icon clt-' + icon;

}
