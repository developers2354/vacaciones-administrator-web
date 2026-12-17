
import { HttpClientTestingModule, HttpTestingController } from '@angular/common/http/testing';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { Subscription } from 'rxjs';
import { MenuOptionModel } from '../../../core/models/menu.model';
import { SubmenuComponent } from './submenu.component';

  // Mock del getValue para evitar dependencias externas
  jest.mock('../../../core/signals', () => ({
    getValue: jest.fn((key: string) => {
      const mockValues: { [key: string]: string } = {
        'navbarMenuApi': 'http://localhost:3000/api/navbar-menu',
        'sidebarMenuApi': 'http://localhost:3000/api/sidebar-menu'
      };
      return mockValues[key];
    })
  }));

  describe('SubmenuComponent', () => {
    let component: SubmenuComponent;
    let fixture: ComponentFixture<SubmenuComponent>;
    let httpMock: HttpTestingController;

    // Mock data para las pruebas
    const mockMenuItems: MenuOptionModel[] = [
      {
        name: 'Dashboard',
        url: '/dashboard',
        icon: 'dashboard',
        children: []
      },
      {
        name: 'Users',
        url: '/users',
        icon: 'users',
        children: []
      },
      {
        name: 'Settings',
        url: '/settings',
        icon: 'settings',
        children: []
      }
    ];

    beforeEach(async () => {
      await TestBed.configureTestingModule({
        imports: [
          SubmenuComponent,
          HttpClientTestingModule,
          RouterTestingModule
        ]
      }).compileComponents();

      fixture = TestBed.createComponent(SubmenuComponent);
      component = fixture.componentInstance;
      httpMock = TestBed.inject(HttpTestingController);
    });

    afterEach(() => {
      // Limpiar suscripciones para evitar memory leaks en tests
      if (component.menuData$) {
        component.menuData$.unsubscribe();
      }
      
      // Manejar cualquier petición HTTP pendiente antes de verificar
      const pendingRequests = httpMock.match(() => true);
      pendingRequests.forEach(req => {
        if (!req.cancelled) {
          req.flush([]);
        }
      });
      
      httpMock.verify();
    });

    describe('Inicialización del componente', () => {
      it('debe crear el componente correctamente', () => {
        expect(component).toBeTruthy();
      });

      it('debe inicializar propiedades con valores por defecto', () => {
        expect(component.menuItems).toBeUndefined();
        expect(component.menuData$).toBeDefined();
      });

      it('debe inyectar dependencias correctamente', () => {
        expect(component['http']).toBeDefined();
        expect(component['menuService']).toBeDefined();
      });
    });

    describe('Carga de datos del menú', () => {
      it('debe cargar elementos del menú exitosamente', () => {
        // Simular la respuesta HTTP
        const req = httpMock.expectOne('http://localhost:3000/api/navbar-menu');
        expect(req.request.method).toBe('GET');
        req.flush(mockMenuItems);

        fixture.detectChanges();

        expect(component.menuItems).toEqual(mockMenuItems);
        expect(component.menuItems?.length).toBe(3);
      });

      it('debe manejar respuesta vacía del servidor', () => {
        const emptyResponse: MenuOptionModel[] = [];
        
        const req = httpMock.expectOne('http://localhost:3000/api/navbar-menu');
        req.flush(emptyResponse);

        fixture.detectChanges();

        expect(component.menuItems).toEqual([]);
        expect(component.menuItems?.length).toBe(0);
      });

      it('debe realizar la petición HTTP al inicializar', () => {
        // La petición ya se realizó en el constructor del componente
        // Solo verificamos que se haya hecho la petición
        const req = httpMock.expectOne('http://localhost:3000/api/navbar-menu');
        expect(req.request.method).toBe('GET');
        req.flush(mockMenuItems);
      });
    });

    describe('Manejo de errores', () => {
      it('debe manejar errores de red correctamente', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

        const req = httpMock.expectOne('http://localhost:3000/api/navbar-menu');
        req.error(new ProgressEvent('Network error'), {
          status: 500,
          statusText: 'Internal Server Error'
        });

        expect(consoleSpy).toHaveBeenCalledWith(
          'Error loading navbar menu:',
          expect.any(Object)
        );

        consoleSpy.mockRestore();
      });

      it('debe manejar errores 404 correctamente', () => {
        const consoleSpy = jest.spyOn(console, 'error').mockImplementation();

        const req = httpMock.expectOne('http://localhost:3000/api/navbar-menu');
        req.error(new ProgressEvent('Not Found'), {
          status: 404,
          statusText: 'Not Found'
        });

        expect(consoleSpy).toHaveBeenCalled();
        consoleSpy.mockRestore();
      });

      it('debe mantener menuItems como undefined cuando hay error', () => {
        const req = httpMock.expectOne('http://localhost:3000/api/navbar-menu');
        req.error(new ProgressEvent('Network error'));

        expect(component.menuItems).toBeUndefined();
      });
    });

    describe('Método formatIcon', () => {
      it('debe formatear iconos correctamente', () => {
        const testCases = [
          { input: 'dashboard', expected: 'clt icon clt-dashboard' },
          { input: 'users', expected: 'clt icon clt-users' },
          { input: 'settings', expected: 'clt icon clt-settings' },
          { input: 'home', expected: 'clt icon clt-home' }
        ];

        testCases.forEach(({ input, expected }) => {
          expect(component.formatIcon(input)).toBe(expected);
        });
      });

      it('debe manejar strings vacíos', () => {
        expect(component.formatIcon('')).toBe('clt icon clt-');
      });

      it('debe manejar iconos con caracteres especiales', () => {
        const testCases = [
          { input: 'user-profile', expected: 'clt icon clt-user-profile' },
          { input: 'menu_item', expected: 'clt icon clt-menu_item' },
          { input: 'icon.test', expected: 'clt icon clt-icon.test' }
        ];

        testCases.forEach(({ input, expected }) => {
          expect(component.formatIcon(input)).toBe(expected);
        });
      });
    });

    describe('Ciclo de vida del componente', () => {
      it('debe llamar loadMenuData en el constructor', () => {
        // Verificar que el componente se inicializa correctamente
        // y que menuData$ está definido (lo que indica que loadMenuData fue llamado)
        expect(component.menuData$).toBeDefined();
        
        // Verificar que se hace la petición HTTP al inicializar
        const req = httpMock.expectOne('http://localhost:3000/api/navbar-menu');
        expect(req.request.method).toBe('GET');
        req.flush(mockMenuItems);
      });

      it('debe desuscribirse correctamente en ngOnDestroy', () => {
        // Simular suscripción activa
        component.menuData$ = new Subscription();
        const unsubscribeSpy = jest.spyOn(component.menuData$, 'unsubscribe');

        component.ngOnDestroy();

        expect(unsubscribeSpy).toHaveBeenCalled();
      });

      it('debe manejar ngOnDestroy cuando no hay suscripción', () => {
        component.menuData$ = undefined as any;
        
        expect(() => component.ngOnDestroy()).not.toThrow();
      });
    });

  })

