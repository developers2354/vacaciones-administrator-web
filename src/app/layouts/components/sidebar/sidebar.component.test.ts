import { BreakpointObserver } from '@angular/cdk/layout';
import { HttpClient } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { of, Subject, throwError } from 'rxjs';

import { MenuOptionModel } from '../../../core/models/menu.model';
import {
  clearSidebarSelection,
  closeSidebar,
  getValue,
  isSidebarOpen
} from '../../../core/signals';
import { SidebarComponent } from './sidebar.component';

// Mock de las señales
jest.mock('../../../core/signals', () => ({
  isSidebarOpen: jest.fn(),
  closeSidebar: jest.fn(),
  clearSidebarSelection: jest.fn(),
  getValue: jest.fn()
}));

describe('SidebarComponent', () => {
  let component: SidebarComponent;
  let fixture: ComponentFixture<SidebarComponent>;
  let mockHttpClient: jest.Mocked<HttpClient>;
  let mockBreakpointObserver: jest.Mocked<BreakpointObserver>;
  let breakpointSubject: Subject<any>;
  let mockIsSidebarOpen: jest.MockedFunction<typeof isSidebarOpen>;
  let mockCloseSidebar: jest.MockedFunction<typeof closeSidebar>;
  let mockClearSidebarSelection: jest.MockedFunction<typeof clearSidebarSelection>;
  let mockGetValue: jest.MockedFunction<typeof getValue>;

  const mockMenuData: MenuOptionModel[] = [
    {
      name: 'Home',
      url: '/home',
      icon: 'home',
      children: [
        {
          title: 'Dashboard',
          menu: [
            { name: 'Overview', url: '/dashboard/overview', icon: 'overview' }
          ]
        }
      ]
    },
    {
      name: 'Settings',
      url: '/settings',
      icon: 'settings'
    }
  ];

  beforeEach(async () => {
    breakpointSubject = new Subject();
    
    mockHttpClient = {
      get: jest.fn().mockReturnValue(of(mockMenuData))
    } as any;
    
    mockBreakpointObserver = {
      observe: jest.fn().mockReturnValue(breakpointSubject.asObservable())
    } as any;

    mockIsSidebarOpen = isSidebarOpen as jest.MockedFunction<typeof isSidebarOpen>;
    mockCloseSidebar = closeSidebar as jest.MockedFunction<typeof closeSidebar>;
    mockClearSidebarSelection = clearSidebarSelection as jest.MockedFunction<typeof clearSidebarSelection>;
    mockGetValue = getValue as jest.MockedFunction<typeof getValue>;

    // Configurar valores por defecto
    mockIsSidebarOpen.mockReturnValue(false);
    mockGetValue.mockImplementation((key: string) => {
      if (key === 'sidebarMenuApi') return '/api/sidebar-menu';
      if (key === 'navbarMenuApi') return '/api/navbar-menu';
      return undefined;
    });

    await TestBed.configureTestingModule({
      imports: [SidebarComponent, RouterTestingModule],
      providers: [
        { provide: HttpClient, useValue: mockHttpClient },
        { provide: BreakpointObserver, useValue: mockBreakpointObserver }
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should setup sidebar effect and update visibleSidebar based on isSidebarOpen signal', () => {
    // Configurar el mock para retornar true antes de crear el componente
    mockIsSidebarOpen.mockReturnValue(true);
    
    // Crear una nueva instancia del componente para activar el effect
    const newFixture = TestBed.createComponent(SidebarComponent);
    const newComponent = newFixture.componentInstance;
    newFixture.detectChanges();
    
    // Verificar que visibleSidebar se actualiza
    expect(newComponent.visibleSidebar).toBe(true);
    
    // Probar el caso cuando sidebar se cierra
    mockIsSidebarOpen.mockReturnValue(false);
    
    // Simular que había opciones seleccionadas
    newComponent.selectedOptions = { 1: mockMenuData[0] };
    
    // Crear otra instancia para probar el cambio
    const anotherFixture = TestBed.createComponent(SidebarComponent);
    const anotherComponent = anotherFixture.componentInstance;
    anotherFixture.detectChanges();
    
    // Verificar que visibleSidebar se actualiza
    expect(anotherComponent.visibleSidebar).toBe(false);
  });

  it('should setup breakpoints and observe handset changes', () => {
    // Verificar que se llama al método observe con Breakpoints.Handset
    expect(mockBreakpointObserver.observe).toHaveBeenCalled();
    
    // Simular cambio a dispositivo móvil
    breakpointSubject.next({ matches: true });
    
    // Verificar que isHandset se actualiza
    expect(component.isHandset).toBe(true);
    
    // Simular cambio a dispositivo desktop
    breakpointSubject.next({ matches: false });
    
    // Verificar que isHandset se actualiza
    expect(component.isHandset).toBe(false);
  });

  it('should select option and store it at the correct deep level', () => {
    const selectedOption = mockMenuData[0]; // Home option
    const deep = 1;
    
    // Ejecutar el método selectOption
    component.selectOption(selectedOption, deep);
    
    // Verificar que la opción se almacena en el nivel correcto
    expect(component.selectedOptions[deep]).toBe(selectedOption);
    expect(component.selectedOptions[deep].name).toBe('Home');
    expect(component.selectedOptions[deep].url).toBe('/home');
    
    // Probar con otro nivel
    const anotherOption = mockMenuData[1]; // Settings option
    const anotherDeep = 2;
    
    component.selectOption(anotherOption, anotherDeep);
    
    // Verificar que ambas opciones están almacenadas
    expect(component.selectedOptions[deep]).toBe(selectedOption);
    expect(component.selectedOptions[anotherDeep]).toBe(anotherOption);
  });

  it('should reset sidebar and clear all selections', () => {
    // Configurar estado inicial con opciones seleccionadas
    component.selectedOptions = {
      1: mockMenuData[0],
      2: mockMenuData[1]
    };
    
    // Ejecutar resetSidebar
    component.resetSidebar();
    
    // Verificar que se llamaron las funciones de cierre y limpieza
    expect(mockCloseSidebar).toHaveBeenCalledTimes(1);
    expect(mockClearSidebarSelection).toHaveBeenCalledTimes(1);
    
    // Verificar que selectedOptions se resetea
    expect(component.selectedOptions).toEqual({});
  });

  it('should load menu data successfully and set menuItems', () => {
    // Verificar que se llama al servicio HTTP para obtener los datos del menú
    expect(mockHttpClient.get).toHaveBeenCalled();
    
    // Verificar que menuItems se establece con los datos mock
    expect(component.menuItems).toEqual(mockMenuData);
    expect(component.menuItems?.length).toBe(2);
    expect(component.menuItems?.[0].name).toBe('Home');
    expect(component.menuItems?.[1].name).toBe('Settings');
  });

  it('should handle menu data loading error', () => {
    // Espiar console.error
    const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
    
    // Configurar el mock para retornar un error
    const errorMessage = 'Network error';
    mockHttpClient.get.mockReturnValue(throwError(() => new Error(errorMessage)));
    
    // Crear una nueva instancia del componente para activar la carga de datos
    const errorFixture = TestBed.createComponent(SidebarComponent);
    const errorComponent = errorFixture.componentInstance;
    
    // Verificar que se registra el error en consola
    expect(consoleSpy).toHaveBeenCalledWith('Error loading menu data:', expect.any(Error));
    
    // Limpiar el spy
    consoleSpy.mockRestore();
  });

  it('should unsubscribe from observables on destroy', () => {
    // Espiar el método unsubscribe
    const menuDataSpy = jest.spyOn(component.menuData$, 'unsubscribe');
    const breakpointSpy = jest.spyOn(component['isHandsetSubscription'], 'unsubscribe');
    
    // Ejecutar ngOnDestroy
    component.ngOnDestroy();
    
    // Verificar que se llaman los métodos unsubscribe
    expect(menuDataSpy).toHaveBeenCalledTimes(1);
    expect(breakpointSpy).toHaveBeenCalledTimes(1);
  });

  it('should handle ngOnDestroy when isHandsetSubscription is undefined', () => {
    // Crear un componente donde isHandsetSubscription no esté definido
    const testFixture = TestBed.createComponent(SidebarComponent);
    const testComponent = testFixture.componentInstance;
    
    // Simular que isHandsetSubscription es undefined
    testComponent['isHandsetSubscription'] = undefined as any;
    
    // Espiar el método unsubscribe del menuData$
    const menuDataSpy = jest.spyOn(testComponent.menuData$, 'unsubscribe');
    
    // Ejecutar ngOnDestroy - no debería fallar
    expect(() => testComponent.ngOnDestroy()).not.toThrow();
    
    // Verificar que menuData$ se desuscribe
    expect(menuDataSpy).toHaveBeenCalledTimes(1);
  });
});