import { Environment } from './environment.interface';

export const environment: Environment = {
    appId: '0a78511d-7609-43f0-ae41-e9508c8f50e6',
    production: false,
    envName: 'DEVELOPMENT',
    appConfig: '/assets/data/settings.json',
    authIdp: {
        MSID: {
            tenantId: '76d81621-b9a9-4786-bb8f-a2efa839eee2',
            clientId: '365d5e87-d398-4a85-b604-20734894a903', // Vacaciones-QA
            authorityUrl: 'https://login.microsoftonline.com',
            redirectUri: 'https://vacaciones-dev.coppel.io',
            postLogoutRedirectUri: 'https://vacaciones-dev.coppel.io',
            graphUrl: 'https://graph.microsoft.com',
            scopes: ['User.Read', 'api://365d5e87-d398-4a85-b604-20734894a903/administrator-vacations'],
            graphParams: 'id,displayName,mail,userPrincipalName,employeeId,givenName,surname',
            profileCacheTTL: 300000, // 5 minutos
            cacheLocation: 'sessionStorage',
            logLevel: 'Verbose', // Más detallado en desarrollo
            enableCSP: false, // Deshabilitado en desarrollo para facilitar debugging
            allowedDomains: ['localhost', 'coppel.com', 'microsoftonline.com', 'graph.microsoft.com'],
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
            saltText: 'secure-storage-salt-dev',
            iterations: 50000, // Menor en desarrollo para mejor performance
            ivLength: 12,
            keyPrefix: 'secure_dev__',
            keyUsages: {
                import: ['deriveKey'],
                derive: ['encrypt', 'decrypt']
            }
        }
    }
};
