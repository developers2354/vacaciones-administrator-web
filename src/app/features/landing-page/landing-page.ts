import { Component, inject, Injector } from '@angular/core';
import { loginRedirect, logout } from '../../core/services';
import { isAppConfigLoaded } from '../../core/signals/app-settings';

@Component({
  selector: 'app-landing-page',
  imports: [],
  templateUrl: './landing-page.html',
  styleUrl: './landing-page.scss'
})
export class LandingPage {
  private readonly injector = inject(Injector);

  protected readonly isAppConfigLoaded = isAppConfigLoaded;

  protected login() {
    loginRedirect(this.injector);
  }
  
  protected logout() {
    logout(this.injector);
  }

}
