import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { AppSettings } from '../../../core/models/app-settings.model';
import { appSettings, toggleSidebar } from '../../../core/signals';
import { NavbarComponent } from './navbar.component';

// Mock de las señales
jest.mock('../../../core/signals', () => ({
  appSettings: jest.fn(),
  toggleSidebar: jest.fn()
}));

describe('NavbarComponent', () => {
  let component: NavbarComponent;
  let fixture: ComponentFixture<NavbarComponent>;
  let mockAppSettings: jest.MockedFunction<typeof appSettings>;
  let mockToggleSidebar: jest.MockedFunction<typeof toggleSidebar>;

  beforeEach(async () => {
    mockAppSettings = appSettings as jest.MockedFunction<typeof appSettings>;
    mockToggleSidebar = toggleSidebar as jest.MockedFunction<typeof toggleSidebar>;

    // Configurar valores por defecto para appSettings
    const mockSettings: AppSettings = {
      haveMenu: true,
      navbarMenuApi: '/api/navbar-menu',
      sidebarMenuApi: '/api/sidebar-menu',
      webApiBaseUrl: 'http://localhost:3000',
      navbarStyle: 'test-navbar-style',
      companyName: 'Test Company',
      appName: 'Test App',
      appLogo: '/test-logo.png',
      footerTitle: 'Test Footer'
    };
    mockAppSettings.mockReturnValue(mockSettings);

    await TestBed.configureTestingModule({
      imports: [NavbarComponent, RouterTestingModule],
    }).compileComponents();

    fixture = TestBed.createComponent(NavbarComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should return correct company name from appSettings', () => {
    expect(component['companyName']).toBe('Test Company');
  });

  it('should return correct app logo from appSettings', () => {
    expect(component['appLogo']).toBe('/test-logo.png');
  });

  it('should toggle search and reset other expanded states', () => {
    // Configurar estado inicial
    component.expandedNotifications = true;
    component.expandedProfile = true;
    component.expandedSearch = false;

    // Ejecutar método
    component.toggleSearch();

    // Verificar resultados
    expect(component.expandedSearch).toBe(true);
    expect(component.expandedNotifications).toBe(false);
    expect(component.expandedProfile).toBe(false);
  });

  it('should toggle notifications and reset other expanded states', () => {
    // Configurar estado inicial
    component.expandedSearch = true;
    component.expandedProfile = true;
    component.expandedNotifications = false;

    // Ejecutar método
    component.toggleNotifications();

    // Verificar resultados
    expect(component.expandedNotifications).toBe(true);
    expect(component.expandedSearch).toBe(false);
    expect(component.expandedProfile).toBe(false);
  });

  it('should call toggleSidebar when openMenu is called', () => {
    // Ejecutar método
    component.openMenu();

    // Verificar que se llamó toggleSidebar
    expect(mockToggleSidebar).toHaveBeenCalledTimes(1);
  });

  it('should toggle profile and reset other expanded states', () => {
    // Configurar estado inicial
    component.expandedSearch = true;
    component.expandedNotifications = true;
    component.expandedProfile = false;

    // Ejecutar método
    component.toggleProfile();

    // Verificar resultados
    expect(component.expandedProfile).toBe(true);
    expect(component.expandedSearch).toBe(false);
    expect(component.expandedNotifications).toBe(false);
  });

  it('should format icon correctly', () => {
    const iconName = 'home';
    const result = component.formatIcon(iconName);
    expect(result).toBe('clt icon clt-home');
  });

  it('should return correct navbar style from appSettings', () => {
    expect(component['navbarStyle']).toBe('test-navbar-style');
  });

  it('should reset all expanded states', () => {
    // Configurar estado inicial
    component.expandedSearch = true;
    component.expandedNotifications = true;
    component.expandedProfile = true;

    // Ejecutar método
    component.reset();

    // Verificar resultados
    expect(component.expandedSearch).toBe(false);
    expect(component.expandedNotifications).toBe(false);
    expect(component.expandedProfile).toBe(false);
  });

  it('should return empty string when appSettings returns null or undefined', () => {
    // Configurar appSettings para retornar null
    mockAppSettings.mockReturnValue(null);

    // Verificar que los getters retornan cadenas vacías
    expect(component['companyName']).toBe('');
    expect(component['appLogo']).toBe('');
    expect(component['navbarStyle']).toBe('');
  });

  it('should return empty string when appSettings properties are falsy', () => {
    // Configurar appSettings con propiedades falsy
    const mockSettingsWithFalsyValues: AppSettings = {
      haveMenu: true,
      navbarMenuApi: '/api/navbar-menu',
      sidebarMenuApi: '/api/sidebar-menu',
      webApiBaseUrl: 'http://localhost:3000',
      navbarStyle: '',
      companyName: null as any,
      appName: 'Test App',
      appLogo: undefined as any,
      footerTitle: 'Test Footer'
    };
    mockAppSettings.mockReturnValue(mockSettingsWithFalsyValues);

    // Verificar que los getters retornan cadenas vacías para valores falsy
    expect(component['companyName']).toBe('');
    expect(component['appLogo']).toBe('');
    expect(component['navbarStyle']).toBe('');
  });
});