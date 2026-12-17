/**
 * Modelo de perfil de usuario de Microsoft Graph
 */
export interface MsalProfile {
  '@odata.context'?: string;
  id: string;
  displayName: string;
  mail: string;
  userPrincipalName: string;
  givenName?: string;
  surname?: string;
  jobTitle?: string;
  businessPhones?: string[];
  mobilePhone?: string | null;
  officeLocation?: string | null;
  preferredLanguage?: string | null;
  employeeId?: string;
  department?: string;
  companyName?: string;
  [key: string]: any;
}