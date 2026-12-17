import { Environment } from './environment.interface';

export const environment: Environment = {
    appId: '0a78511d-7609-43f0-ae41-e9508c8f50e6',
    production: true,
    envName: 'PRODUCTION',
    appConfig: '/assets/data/settings.json',
    authIdp: {
        MSID: {
            tenantId: '76d81621-b9a9-4786-bb8f-a2efa839eee2',
            clientId: '365d5e87-d398-4a85-b604-20734894a903',
            authorityUrl: 'https://login.microsoftonline.com',
            redirectUri: 'https://vacaciones-prod.coppel.com',
            postLogoutRedirectUri: 'https://vacaciones-prod.coppel.com',
            graphUrl: 'https://graph.microsoft.com',
            scopes: ['User.Read', 'api://365d5e87-d398-4a85-b604-20734894a903/administrator-vacations'],
            graphParams: 'displayName,givenName,surname,employeeId,mail,jobTitle,department,companyName,businessPhones,mobilePhone,officeLocation,preferredLanguage,userPrincipalName,id',
            profileCacheTTL: 300000, // 5 minutos
            cacheLocation: 'sessionStorage',
            logLevel: 'Error',
            enableCSP: true,
            allowedDomains: ['coppel.com', 'microsoftonline.com', 'graph.microsoft.com'],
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
            saltText: 'secure-storage-salt-prod',
            iterations: 100000,
            ivLength: 12,
            keyPrefix: 'secure__',
            keyUsages: {
                import: ['deriveKey'],
                derive: ['encrypt', 'decrypt']
            }
        }
    }
};
