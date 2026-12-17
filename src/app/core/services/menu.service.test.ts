import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { HttpClient } from '@angular/common/http';
import { createMenuService } from './menu.service';
import { MenuOptionModel } from '../models/menu.model';

// Mock del getValue para controlar las URLs de API
jest.mock('../signals', () => ({
  getValue: jest.fn()
}));

describe('MenuService', () => {
  let httpClient: HttpClient;
  let httpMock: HttpTestingController;
  let mockGetValue: jest.MockedFunction<any>;

  beforeEach(() => {
    TestBed.configureTestingModule({
      imports: [HttpClientTestingModule]
    });

    httpClient = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    
    // Obtener referencia al mock
    mockGetValue = require('../signals').getValue as jest.MockedFunction<any>;
  });

  afterEach(() => {
    httpMock.verify();
    jest.clearAllMocks();
  });

  describe('fetchSidebarMenu', () => {
    beforeEach(() => {
      // Configurar URLs válidas para estos tests
      mockGetValue.mockImplementation((key: string) => {
        const mockValues: { [key: string]: string } = {
          'navbarMenuApi': 'http://localhost:3000/api/navbar-menu',
          'sidebarMenuApi': 'http://localhost:3000/api/sidebar-menu'
        };
        return mockValues[key];
      });
    });

    it('debe cargar elementos del menú lateral exitosamente', () => {
      const menuService = createMenuService(httpClient);
      const sidebarMenuItems: MenuOptionModel[] = [
        {
          name: 'Sidebar Item 1',
          url: '/sidebar1',
          icon: 'sidebar1',
          children: []
        },
        {
          name: 'Sidebar Item 2',
          url: '/sidebar2',
          icon: 'sidebar2',
          children: []
        }
      ];

      menuService.fetchSidebarMenu().subscribe({
        next: (items) => {
          expect(items).toEqual(sidebarMenuItems);
        }
      });

      const req = httpMock.expectOne('http://localhost:3000/api/sidebar-menu');
      expect(req.request.method).toBe('GET');
      req.flush(sidebarMenuItems);
    });

    it('debe manejar parámetros de consulta en fetchSidebarMenu', () => {
      const menuService = createMenuService(httpClient);
      const queryParams = { filter: 'active', sort: 'name' };
      
      menuService.fetchSidebarMenu(queryParams).subscribe();

      const req = httpMock.expectOne(req => 
        req.url === 'http://localhost:3000/api/sidebar-menu' &&
        req.params.get('filter') === 'active' &&
        req.params.get('sort') === 'name'
      );
      expect(req.request.method).toBe('GET');
      req.flush([]);
    });

    it('debe manejar errores en fetchSidebarMenu', () => {
      const menuService = createMenuService(httpClient);
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

      menuService.fetchSidebarMenu().subscribe({
        error: (error) => {
          expect(error).toBeDefined();
        }
      });

      const req = httpMock.expectOne('http://localhost:3000/api/sidebar-menu');
      req.error(new ProgressEvent('Network error'), {
        status: 500,
        statusText: 'Internal Server Error'
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error fetching sidebar menu:',
        expect.any(Object)
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Validación de URLs de API', () => {
    it('debe registrar error cuando navbarMenuApi no está definida', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockGetValue.mockImplementation((key: string) => {
        if (key === 'navbarMenuApi') return undefined;
        if (key === 'sidebarMenuApi') return 'http://localhost:3000/api/sidebar-menu';
        return undefined;
      });

      createMenuService(httpClient);

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error: No se ha definido la URL de API Menu de navegación en la configuración'
      );

      consoleSpy.mockRestore();
    });

    it('debe registrar error cuando sidebarMenuApi no está definida', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockGetValue.mockImplementation((key: string) => {
        if (key === 'navbarMenuApi') return 'http://localhost:3000/api/navbar-menu';
        if (key === 'sidebarMenuApi') return undefined;
        return undefined;
      });

      createMenuService(httpClient);

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error: No se ha definido la URL de API Menu lateral en la configuración'
      );

      consoleSpy.mockRestore();
    });
  });

  describe('Error handling cuando API URL es undefined', () => {
    it('debe manejar error cuando navbarMenuApi es undefined en fetchNavbarMenu', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockGetValue.mockImplementation((key: string) => {
        if (key === 'navbarMenuApi') return undefined;
        if (key === 'sidebarMenuApi') return 'http://localhost:3000/api/sidebar-menu';
        return undefined;
      });

      const menuService = createMenuService(httpClient);

      menuService.fetchNavbarMenu().subscribe({
        error: (error: any) => {
          expect(error.message).toBe('Error: No se ha definido la URL de API Menu navbar en la configuración');
        }
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error: No se ha definido la URL de API Menu navbar en la configuración'
      );

      consoleSpy.mockRestore();
    });

    it('debe manejar error cuando sidebarMenuApi es undefined en fetchSidebarMenu', () => {
      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      
      mockGetValue.mockImplementation((key: string) => {
        if (key === 'navbarMenuApi') return 'http://localhost:3000/api/navbar-menu';
        if (key === 'sidebarMenuApi') return undefined;
        return undefined;
      });

      const menuService = createMenuService(httpClient);

      menuService.fetchSidebarMenu().subscribe({
        error: (error: any) => {
          expect(error.message).toBe('Error: No se ha definido la URL de API Menu sidebar en la configuración');
        }
      });

      expect(consoleSpy).toHaveBeenCalledWith(
        'Error: No se ha definido la URL de API Menu sidebar en la configuración'
      );

      consoleSpy.mockRestore();
    });
  });
});