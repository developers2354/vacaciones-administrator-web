import { HttpClient } from '@angular/common/http';
import { inject, Injector, runInInjectionContext } from '@angular/core';
import { catchError, finalize, forkJoin, Observable, of, shareReplay, switchMap } from 'rxjs';
import { environment } from '../../../environments/environment';
import { CombinedUserProfile } from '../../shared/models/user-api.model';
import { getUserByEmployeeId } from '../../shared/services/user-api.service';
import { MsalProfile } from '../models/msal-profile.model';
import { getAccessToken } from './msal-token.service';

/**
 * Servicio de perfil MSAL con protección contra race conditions
 */

const { graphUrl, scopes, graphParams, profileCacheTTL } = environment.authIdp.MSID;
const PROFILE_SCOPES = scopes;
const GRAPH_PARAMS = graphParams;
const PROFILE_ENDPOINT = `${graphUrl}/v1.0/me?$select=${GRAPH_PARAMS}`;

// Cache para prevenir race conditions
let _profileLoadingObservable: Observable<MsalProfile> | null = null;
let _lastProfileLoad: number = 0;
const PROFILE_CACHE_TTL = profileCacheTTL;

/**
 * Carga el perfil del usuario desde Microsoft Graph con protección contra race conditions
 * @param injector Injector de Angular para el contexto de inyección
 * @returns Observable que emite el perfil del usuario
 */
export function loadUserProfile(injector: Injector): Observable<MsalProfile> {
  return runInInjectionContext(injector, () => {
    const http = inject(HttpClient);
    const now = Date.now();
  
    // Si ya hay una carga en progreso, retornar la misma Observable
    if (_profileLoadingObservable) {
      //console.log('[MsalProfileService] Carga de perfil ya en progreso, reutilizando Observable');
      return _profileLoadingObservable;
    }
    
    // Si el cache es válido, hacer nueva petición solo si es necesario
    if (now - _lastProfileLoad < PROFILE_CACHE_TTL) {
      //console.log('[MsalProfileService] Cache de perfil aún válido, pero haciendo nueva petición');
    }
    
    _profileLoadingObservable = getAccessToken(injector, PROFILE_SCOPES).pipe(
      switchMap(token =>
        http.get<MsalProfile>(PROFILE_ENDPOINT, {
          headers: { 'Authorization': `Bearer ${token}` }
        })
      ),
      shareReplay(1),
      finalize(() => {
        _profileLoadingObservable = null;
        _lastProfileLoad = Date.now();
        //console.log('[MsalProfileService] Carga de perfil completada');
      })
    );
    
    return _profileLoadingObservable;
  });
}


/**
 * Carga el perfil completo del usuario combinando datos de MSAL y API local
 * @param injector Injector de Angular para el contexto de inyección
 * @returns Observable que emite el perfil combinado del usuario
 */
export function loadCombinedUserProfile(injector: Injector): Observable<CombinedUserProfile> {
  return loadUserProfile(injector).pipe(
    switchMap(msalProfile => {
      // Si el perfil MSAL tiene employeeId, buscar datos en API local
      if (msalProfile.employeeId) {
        return runInInjectionContext(injector, () => {
          return forkJoin({
            msalProfile: of(msalProfile),
            userApiData: getUserByEmployeeId(msalProfile.employeeId!).pipe(
              catchError(error => {
                //console.warn(`[MsalProfileService] Error al obtener datos del API local:`, error);
                return of(undefined);
              })
            )
          });
        });
      } else {
        // Si no hay employeeId, solo retornar el perfil MSAL
        //console.warn(`[MsalProfileService] No se encontró employeeId en el perfil MSAL`);
        return of({
          msalProfile,
          userApiData: undefined
        });
      }
    })
  );
}