import { computed, signal } from '@angular/core';
import { MsalProfile } from '../../models/msal-profile.model';
import { UserApi } from '../../../shared/models/user-api.model';

/**
 * Signal puramente reactivo para el perfil de usuario con múltiples fuentes
 * ✅ Sin lógica de negocio
 * ✅ Sin side effects
 * ✅ Sin dependencias circulares
 * ✅ Fácil de testear
 * ✅ Maneja datos de MSAL y API local por separado
 */

// Estado privado (internal state)
const _msalProfile = signal<MsalProfile | null>(null);
const _userApiData = signal<UserApi | null>(null);
const _isLoadingProfile = signal<boolean>(false);
const _isLoadingUserApi = signal<boolean>(false);
const _profileError = signal<string | null>(null);
const _userApiError = signal<string | null>(null);

// ✅ Selectores puros (solo lectura del estado)
export const msalProfileSignal = computed(() => _msalProfile());
export const userApiDataSignal = computed(() => _userApiData());
export const isUserAuthenticated = computed(() => !!_msalProfile());
export const isLoadingProfile = computed(() => _isLoadingProfile());
export const isLoadingUserApi = computed(() => _isLoadingUserApi());
export const profileError = computed(() => _profileError());
export const userApiError = computed(() => _userApiError());

// ✅ Selectores derivados útiles
export const userDisplayName = computed(() => {
  const profile = _msalProfile();
  return profile?.displayName || profile?.userPrincipalName || 'Usuario';
});

export const userInitials = computed(() => {
  const profile = _msalProfile();
  if (!profile?.displayName) return 'U';
  
  const names = profile.displayName.split(' ');
  return names.length > 1
    ? `${names[0][0]}${names[1][0]}`.toUpperCase()
    : names[0][0].toUpperCase();
});

export const profileStatus = computed(() => {
  if (_isLoadingProfile()) return 'loading';
  if (_profileError()) return 'error';
  if (_msalProfile()) return 'loaded';
  return 'empty';
});

export const userApiStatus = computed(() => {
  if (_isLoadingUserApi()) return 'loading';
  if (_userApiError()) return 'error';
  if (_userApiData()) return 'loaded';
  return 'empty';
});

// ✅ Selector combinado para verificar si ambas fuentes están cargando
export const isLoadingAnyProfile = computed(() => _isLoadingProfile() || _isLoadingUserApi());

// ✅ Selector para obtener información completa del usuario
export const completeUserProfile = computed(() => ({
  msal: _msalProfile(),
  userApi: _userApiData(),
  isLoadingMsal: _isLoadingProfile(),
  isLoadingUserApi: _isLoadingUserApi(),
  msalError: _profileError(),
  userApiError: _userApiError()
}));

// ✅ Acciones puras para MSAL Profile (solo mutación de estado)
export function setMsalProfile(profile: MsalProfile | null): void {
  _msalProfile.set(profile);
  _isLoadingProfile.set(false);
  _profileError.set(null);
}

export function setLoadingProfile(loading: boolean): void {
  _isLoadingProfile.set(loading);
  if (loading) {
    _profileError.set(null);
  }
}

export function setProfileError(error: string | null): void {
  _profileError.set(error);
  _isLoadingProfile.set(false);
}

export function clearMsalProfile(): void {
  _msalProfile.set(null);
  _isLoadingProfile.set(false);
  _profileError.set(null);
}

// ✅ Acciones puras para User API Data (solo mutación de estado)
export function setUserApiData(userData: UserApi | null): void {
  _userApiData.set(userData);
  _isLoadingUserApi.set(false);
  _userApiError.set(null);
}

export function setLoadingUserApi(loading: boolean): void {
  _isLoadingUserApi.set(loading);
  if (loading) {
    _userApiError.set(null);
  }
}

export function setUserApiError(error: string | null): void {
  _userApiError.set(error);
  _isLoadingUserApi.set(false);
}

export function clearUserApiData(): void {
  _userApiData.set(null);
  _isLoadingUserApi.set(false);
  _userApiError.set(null);
}
