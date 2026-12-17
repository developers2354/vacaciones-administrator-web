import { inject, Injector, runInInjectionContext } from '@angular/core';
import { MsalBroadcastService, MsalService } from '@azure/msal-angular';
import { EventType, InteractionStatus } from '@azure/msal-browser';
import { Router } from '@angular/router';
import { filter, Subscription } from 'rxjs';
import { getUserByEmployeeId } from '../../shared/services/user-api.service';
import { appSettings, isLoadingProfile, msalProfileSignal, setLoadingProfile, setLoadingUserApi, setMsalProfile, setProfileError, setUserApiData, setUserApiError } from '../signals';
import { loadUserProfile } from './msal-profile.service';
import { clearSessionData } from './msal-auth.service';

/**
 * Servicio de estado de autenticación MSAL con gestión de eventos
 */

let _isInitialized = false;
let _injector: Injector;
let _authStateManager: MsalAuthStateManager | null = null;

/**
 * Gestor de estado de autenticación MSAL con manejo de subscriptions
 */
class MsalAuthStateManager {
  private subscriptions: Subscription[] = [];
  private authService: MsalService;
  private msalBroadcastService: MsalBroadcastService;

  constructor(injector: Injector) {
    this.authService = injector.get(MsalService);
    this.msalBroadcastService = injector.get(MsalBroadcastService);
  }

  /**
   * Inicializa los listeners de eventos MSAL
   */
  initialize(): void {
    // Esencial para procesar la respuesta de redirección de MSAL (el fragmento code en la URL)
    // handleRedirectObservable espera a initialize(); antes de eso MSAL v5 lanza uninitialized_public_client_application.
    this.authService.handleRedirectObservable().subscribe({
      next: () => checkAndSetActiveAccount(),
      error: (err) => console.error('[MsalAuthState] Error al procesar el redirect:', err)
    });

    // Subscription para LOGIN_SUCCESS
    const loginSuccessSub = this.msalBroadcastService.msalSubject$
      .pipe(
        filter((msg: any) => msg.eventType === EventType.LOGIN_SUCCESS)
      )
      .subscribe((result: any) => {
        const payload = result.payload;
        this.authService.instance.setActiveAccount(payload.account);
        checkAndSetActiveAccount();

        // Redirigir al Home si el login fue exitoso y estamos en la landing
        const router = _injector.get(Router);
        if (router.url.includes('landing')) {
          router.navigate(['/home']);
        }
      });

    // Subscription para ACTIVE_ACCOUNT_CHANGED (reemplaza ACCOUNT_ADDED/REMOVED en MSAL v5+)
    const accountChangesSub = this.msalBroadcastService.msalSubject$
      .pipe(
        filter((msg: any) => msg.eventType === EventType.ACTIVE_ACCOUNT_CHANGED)
      )
      .subscribe(() => {
        if (this.authService.instance.getAllAccounts().length === 0) {
          window.location.pathname = appSettings()?.['login'] || '/';
        } else {
          checkAndSetActiveAccount();
        }
      });

    // Subscription para InteractionStatus
    const interactionStatusSub = this.msalBroadcastService.inProgress$
      .pipe(
        filter((status: any) => status === InteractionStatus.None)
      )
      .subscribe(() => {
        checkAndSetActiveAccount();

        const authService = _injector.get(MsalService);
        const router = _injector.get(Router);
        if (authService.instance.getActiveAccount()) {
          // Si ya hay una cuenta activa y estamos en la landing, redirigir al home
          if (router.url.includes('landing')) {
            router.navigate(['/home']);
          }
        } else if (authService.instance.getAllAccounts().length === 0) {
          // Sin cuenta en MSAL (sesión vencida o caché borrada): se limpian los datos
          // guardados del empleado para no quedar en una sesión fantasma, y se manda a la landing.
          clearSessionData();
          if (!router.url.includes('landing')) {
            router.navigate(['/landing']);
          }
        }
      });

    // Almacenar todas las subscriptions
    this.subscriptions.push(loginSuccessSub, accountChangesSub, interactionStatusSub);
  }

  /**
   * Destruye todas las subscriptions para prevenir memory leaks
   */
  destroy(): void {
    this.subscriptions.forEach(sub => {
      if (sub && !sub.closed) {
        sub.unsubscribe();
      }
    });
    this.subscriptions = [];
  }
}

/**
 * Verifica y establece la cuenta activa, cargando el perfil automáticamente
 */
function checkAndSetActiveAccount(): void {
  runInInjectionContext(_injector, () => {
    const authService = inject(MsalService);
    let activeAccount = authService.instance.getActiveAccount();
    
    if (!activeAccount && authService.instance.getAllAccounts().length > 0) {
      let accounts = authService.instance.getAllAccounts();
      authService.instance.setActiveAccount(accounts[0]);
      activeAccount = accounts[0];
    }

    if (activeAccount && !msalProfileSignal() && !isLoadingProfile()) {
      setLoadingProfile(true);
      
      loadUserProfile(_injector).subscribe({
        next: (profile) => {
          setMsalProfile(profile);
          
          // Si el perfil tiene employeeId, cargar datos del API local
          if (profile.employeeId) {
            const employeeIdNumber = parseInt(profile.employeeId, 10);
            if (!isNaN(employeeIdNumber)) {
              setLoadingUserApi(true);
              
              getUserByEmployeeId(employeeIdNumber, _injector).subscribe({
                next: (userData) => setUserApiData(userData || null),
                error: (error) => {
                  console.warn('Error al cargar datos del API local:', error);
                  setUserApiError(error.message || 'Error al cargar datos del API local');
                }
              });
            }
          }
        },
        error: (error) => {
          if (error.status !== 401 && error.status !== 403) {
            setProfileError(error.message || 'Error al cargar perfil');
          } else {
            setLoadingProfile(false);
          }
        }
      });
    }
  });
}

/**
 * Inicializa los listeners de eventos MSAL y el estado de autenticación
 */
export function initializeMsalAuthState(): void {
  if (_isInitialized) return;
  _isInitialized = true;

  _injector = inject(Injector);
  
  // Crear e inicializar el manager de estado
  _authStateManager = new MsalAuthStateManager(_injector);
  _authStateManager.initialize();
}
