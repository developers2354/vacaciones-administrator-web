import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RouterTestingModule } from '@angular/router/testing';

import { MenuOptionModel } from '../../../core/models/menu.model';
import { SidebarOptionComponent } from './sidebar-option.component';

describe('SidebarOptionComponent', () => {
  let component: SidebarOptionComponent;
  let fixture: ComponentFixture<SidebarOptionComponent>;

  const mockMenuItem: MenuOptionModel = {
    name: 'Test Item',
    url: '/test',
    icon: 'test-icon',
    children: [
      {
        title: 'Sub Menu',
        menu: [
          { name: 'Sub Item', url: '/sub-test', icon: 'sub-icon' }
        ]
      }
    ]
  };

  const mockSelectedItem: MenuOptionModel = {
    name: 'Selected Item',
    url: '/selected',
    icon: 'selected-icon'
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [SidebarOptionComponent, RouterTestingModule]
    }).compileComponents();

    fixture = TestBed.createComponent(SidebarOptionComponent);
    component = fixture.componentInstance;
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('should have undefined inputs by default', () => {
    expect(component.item).toBeUndefined();
    expect(component.selectedItem).toBeUndefined();
    expect(component.size).toBeUndefined();
  });

  it('should accept item input', () => {
    component.item = mockMenuItem;
    expect(component.item).toBe(mockMenuItem);
    expect(component.item.name).toBe('Test Item');
    expect(component.item.url).toBe('/test');
    expect(component.item.icon).toBe('test-icon');
  });

  it('should accept selectedItem input', () => {
    component.selectedItem = mockSelectedItem;
    expect(component.selectedItem).toBe(mockSelectedItem);
    expect(component.selectedItem.name).toBe('Selected Item');
  });

  it('should accept size input', () => {
    const testSize = 'large';
    component.size = testSize;
    expect(component.size).toBe(testSize);
  });

  it('should emit selected event when selectOption is called', () => {
    // Espiar el EventEmitter
    const emitSpy = jest.spyOn(component.selected, 'emit');
    
    // Ejecutar el método selectOption
    component.selectOption(mockMenuItem);
    
    // Verificar que se emitió el evento con el item correcto
    expect(emitSpy).toHaveBeenCalledTimes(1);
    expect(emitSpy).toHaveBeenCalledWith(mockMenuItem);
  });

  it('should emit selected event with correct MenuOptionModel type', () => {
    // Espiar el EventEmitter
    const emitSpy = jest.spyOn(component.selected, 'emit');
    
    // Crear un item de prueba
    const testItem: MenuOptionModel = {
      name: 'Another Test',
      url: '/another-test',
      icon: 'another-icon'
    };
    
    // Ejecutar el método selectOption
    component.selectOption(testItem);
    
    // Verificar que se emitió el evento con el tipo correcto
    expect(emitSpy).toHaveBeenCalledWith(testItem as MenuOptionModel);
  });

  it('should format icon correctly with formatIcon method', () => {
    const iconName = 'home';
    const expectedFormat = 'clt icon clt-home';
    
    const result = component.formatIcon(iconName);
    
    expect(result).toBe(expectedFormat);
  });

  it('should format icon with different icon names', () => {
    const testCases = [
      { input: 'settings', expected: 'clt icon clt-settings' },
      { input: 'user', expected: 'clt icon clt-user' },
      { input: 'dashboard', expected: 'clt icon clt-dashboard' },
      { input: 'menu', expected: 'clt icon clt-menu' }
    ];

    testCases.forEach(testCase => {
      const result = component.formatIcon(testCase.input);
      expect(result).toBe(testCase.expected);
    });
  });

  it('should handle empty icon name in formatIcon', () => {
    const result = component.formatIcon('');
    expect(result).toBe('clt icon clt-');
  });

  it('should handle selectOption with item containing children', () => {
    const emitSpy = jest.spyOn(component.selected, 'emit');
    
    // Usar el mockMenuItem que tiene children
    component.selectOption(mockMenuItem);
    
    expect(emitSpy).toHaveBeenCalledWith(mockMenuItem);
    expect(mockMenuItem.children).toBeDefined();
    expect(mockMenuItem.children?.length).toBe(1);
  });

  it('should handle selectOption with item without children', () => {
    const emitSpy = jest.spyOn(component.selected, 'emit');
    
    const itemWithoutChildren: MenuOptionModel = {
      name: 'Simple Item',
      url: '/simple',
      icon: 'simple-icon'
    };
    
    component.selectOption(itemWithoutChildren);
    
    expect(emitSpy).toHaveBeenCalledWith(itemWithoutChildren);
    expect(itemWithoutChildren.children).toBeUndefined();
  });
});