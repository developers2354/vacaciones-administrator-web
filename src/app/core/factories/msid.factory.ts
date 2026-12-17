import { EnvironmentProviders, makeEnvironmentProviders, provideEnvironmentInitializer } from '@angular/core';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { IPublicClientApplication, PublicClientApplication, InteractionType, BrowserCacheLocation, LogLevel } from '@azure/msal-browser';
import { MsalInterceptor, MSAL_INSTANCE, MsalInterceptorConfiguration, MsalGuardConfiguration, MSAL_GUARD_CONFIG, MSAL_INTERCEPTOR_CONFIG, MsalService, MsalGuard, MsalBroadcastService } from '@azure/msal-angular';
import { environment } from '../../../environments/environment';
import { initializeMsalAuthState } from '../services/msal-auth-state.service';

/**
 * Factory MSAL para configuración de Microsoft Entra ID
 */

const {
  tenantId,
  clientId,
  authorityUrl,
  redirectUri,
  postLogoutRedirectUri,
  graphUrl,
  scopes,
  cacheLocation,
  logLevel,
  enableCSP,
  allowedDomains,
  tokenRefreshBuffer,
  maxTokenAge
} = environment.authIdp.MSID;

const apiConfig = {
  scopes,
  uri: `${graphUrl}/v1.0/me`
};

/**
 * Callback para logging de MSAL
 * @param logLevel Nivel de log
 * @param message Mensaje a registrar
 */
function loggerCallback(logLevel: LogLevel, message: string) {
  //console.log(message);
}

let msalInstance: IPublicClientApplication | null = null;

/**
 * Factory para crear instancia singleton de MSAL
 * @returns Instancia de PublicClientApplication
 */
function MSALInstanceFactory(): IPublicClientApplication {
  if (msalInstance) {
    return msalInstance;
  }

  // Mapear cacheLocation string a enum
  const getCacheLocation = (location: string): BrowserCacheLocation => {
    switch (location.toLowerCase()) {
      case 'localstorage':
        return BrowserCacheLocation.LocalStorage;
      case 'sessionstorage':
      default:
        return BrowserCacheLocation.SessionStorage;
    }
  };

  // Mapear logLevel string a enum
  const getLogLevel = (level: string): LogLevel => {
    switch (level.toLowerCase()) {
      case 'error':
        return LogLevel.Error;
      case 'warning':
        return LogLevel.Warning;
      case 'info':
        return LogLevel.Info;
      case 'verbose':
        return LogLevel.Verbose;
      default:
        return LogLevel.Info;
    }
  };

  msalInstance = new PublicClientApplication({
    auth: {
      clientId,
      authority: `${authorityUrl}/${tenantId}`,
      redirectUri,
      postLogoutRedirectUri,
    },
    cache: {
      cacheLocation: getCacheLocation(cacheLocation),
    },
    system: {
      allowPlatformBroker: false,
      loggerOptions: {
        loggerCallback,
        logLevel: getLogLevel(logLevel),
        piiLoggingEnabled: !environment.production,
      },
    },
  });

  // Inicializar MSAL inmediatamente
  msalInstance.initialize().catch(error => {
    console.error('[MSALInstanceFactory] Error al inicializar MSAL:', error);
  });

  return msalInstance;
}

/**
 * Factory para configuración del interceptor MSAL
 * @returns Configuración del interceptor con recursos protegidos
 */
function MSALInterceptorConfigFactory(): MsalInterceptorConfiguration {
  const protectedResourceMap = new Map<string, Array<string>>();
  
  // Configurar MSAL Interceptor para Microsoft Graph API
  protectedResourceMap.set(`${graphUrl}/v1.0/me`, ['User.Read']);
  protectedResourceMap.set(`${graphUrl}/v1.0/users`, ['User.ReadBasic.All']);
  
  return {
    interactionType: InteractionType.Redirect,
    protectedResourceMap,
  };
}

/**
 * Factory para configuración del guard MSAL
 * @returns Configuración del guard con rutas y scopes
 */
function MSALGuardConfigFactory(): MsalGuardConfiguration {
  return {
    interactionType: InteractionType.Redirect,
    authRequest: { scopes: apiConfig.scopes },
    loginFailedRoute: '/login-failed',
  };
}

/**
 * Proveedor principal de MSAL
 * @returns Proveedores de entorno con configuración MSAL completa
 */
export function provideMsal(): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: HTTP_INTERCEPTORS, useClass: MsalInterceptor, multi: true },
    { provide: MSAL_INSTANCE, useFactory: MSALInstanceFactory },
    { provide: MSAL_GUARD_CONFIG, useFactory: MSALGuardConfigFactory },
    { provide: MSAL_INTERCEPTOR_CONFIG, useFactory: MSALInterceptorConfigFactory },
    MsalService,
    MsalGuard,
    MsalBroadcastService,
    provideEnvironmentInitializer(() => {
      initializeMsalAuthState();
    })
  ]);
}