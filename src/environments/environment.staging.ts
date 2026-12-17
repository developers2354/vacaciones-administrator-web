import { Environment } from './environment.interface';

export const environment: Environment = {
    appId: '0a78511d-7609-43f0-ae41-e9508c8f50e6',
    production: false,
    envName: 'STAGING',
    appConfig: 'https://staging-api.coppel.com/settings',
    authIdp: {
        MSID: {
            tenantId: '76d81621-b9a9-4786-bb8f-a2efa839eee2',
            clientId: '11a7a763-48d7-4e32-819e-55fd5b7be8c1',
            authorityUrl: 'https://login.microsoftonline.com',
            redirectUri: 'https://vacaciones-qa.coppel.io',
            postLogoutRedirectUri: 'https://vacaciones-qa.coppel.io',
            graphUrl: 'https://graph.microsoft.com',
            scopes: ['User.Read', 'api://365d5e87-d398-4a85-b604-20734894a903/administrator-vacations'],
            graphParams: 'displayName,givenName,surname,employeeId,mail,jobTitle,department,companyName,businessPhones,mobilePhone,officeLocation,preferredLanguage,userPrincipalName,id',
            profileCacheTTL: 300000, // 5 minutos
            cacheLocation: 'sessionStorage',
            logLevel: 'Warning', // Nivel intermedio en staging
            enableCSP: true, // Habilitado en staging para probar configuración de producción
            allowedDomains: ['staging.coppel.com', 'coppel.com', 'microsoftonline.com', 'graph.microsoft.com'],
            tokenRefreshBuffer: 300000, // 5 minutos
            maxTokenAge: 3600000 // 1 hora
        }
    },
    ApiRouts: {
        apiUri: "/api/v1",
        primaVacacionalUri: "/vacaciones-swagger",
    },
    security: {
        crypto: {
            saltText: 'secure-storage-salt-staging',
            iterations: 75000, // Intermedio entre dev y prod
            ivLength: 12,
            keyPrefix: 'secure_stg__',
            keyUsages: {
                import: ['deriveKey'],
                derive: ['encrypt', 'decrypt']
            }
        }
    }
};
