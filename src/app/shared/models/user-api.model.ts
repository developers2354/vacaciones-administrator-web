/**
 * Modelo de usuario del API local
 */
export interface UserApi {
  numeroempleado: number;
  apellidopaterno: string;
  apellidomaterno: string;
  nombre: string;
  genero: number;
  edad: number;
}

/**
 * Modelo combinado de perfil MSAL y datos del API local
 */
export interface CombinedUserProfile {
  msalProfile: import('../../core/models/msal-profile.model').MsalProfile;
  userApiData?: UserApi;
}