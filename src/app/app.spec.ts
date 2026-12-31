import { vi } from 'vitest';
import { vtk } from './schema/vtk-schema';
import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';

import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { App } from './app';
import { routes } from './app.routes';
import { Catalog } from './catalog/catalog';
import { ROAD_CATALOG_CONFIG, Road, roadSchema, VtkRoadEditComponent } from './roads';

describe('Справочники', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  it('нормализует строки и проверяет обязательные поля', () => {
    expect(roadSchema.parseChecked({ id: ' 01 ', name: ' Дорога ' })).toEqual({
      id: '01',
      name: 'Дорога',
    });
    expect(() => roadSchema.parseChecked({ id: '01' })).toThrow('Укажите наименование');
    expect(() => roadSchema.parseChecked({ id: '01', name: 42 })).toThrow();
  });

  it('отклоняет повреждённый ответ справочника', async () => {
    const catalog = TestBed.runInInjectionContext(
      () => new Catalog({ ...ROAD_CATALOG_CONFIG, localSeed: undefined }),
    );
    TestBed.tick();
    TestBed.inject(HttpTestingController)
      .expectOne(ROAD_CATALOG_CONFIG.apiEndpoint)
      .flush([{ id: '1', name: null }]);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(catalog.data.error()).toBeTruthy();
    expect(catalog.rows()).toEqual([]);
  });

  it('проверяет название через 500 мс и исключает исходную дорогу', async () => {
    const row = { id: '1', name: 'Дон' };
    const rows = [row, { id: '2', name: 'Урал' }];
    const catalog = { config: ROAD_CATALOG_CONFIG, busy: () => false, data: { value: () => rows } };
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: { catalog, row } },
        { provide: DialogRef, useValue: {} },
      ],
    });
    vi.useFakeTimers();
    try {
      const fixture = TestBed.createComponent(VtkRoadEditComponent);
      const fields = fixture.componentInstance.form;
      fixture.detectChanges();
      const enter = (name: string) => {
        fields.name().value.set(name);
        fixture.detectChanges();
        TestBed.tick();
      };
      fields.id().value.set('2');
      enter('  УРАЛ ');
      await vi.advanceTimersByTimeAsync(499);
      expect(fields.name().pending()).toBe(true);
      fixture.detectChanges();
      const root: HTMLElement = fixture.nativeElement;
      const name = root.querySelectorAll('input')[1];
      const status = name.closest('vtk-field')!.querySelector('[role="status"]')!;
      expect(status.textContent).toContain('Идёт проверка…');
      expect(name.getAttribute('aria-describedby')).toBe(status.id);
      await vi.advanceTimersByTimeAsync(1);
      fixture.detectChanges();
      expect(name.closest('vtk-field')!.querySelector('[role="status"]')).toBeNull();
      expect(name.getAttribute('aria-describedby')).not.toBe(status.id);
      expect(fields.name().errors()[0]?.kind).toBe('duplicateName');
      fields.id().value.set('3');
      enter('Дон');
      await vi.advanceTimersByTimeAsync(500);
      expect(fields.name().valid()).toBe(true);
      enter('Урал');
      await vi.advanceTimersByTimeAsync(300);
      enter('Волга');
      await vi.advanceTimersByTimeAsync(200);
      expect(fields.name().pending()).toBe(true);
      await vi.advanceTimersByTimeAsync(300);
      expect(fields.name().valid()).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });

  it('передаёт maxLength из схемы vtk в поле редактора', () => {
    const schema = vtk.object({ ...roadSchema.shape, name: vtk.string(12).required() });
    const catalog = { config: { ...ROAD_CATALOG_CONFIG, schema }, busy: () => false };
    TestBed.configureTestingModule({
      providers: [
        { provide: DIALOG_DATA, useValue: { catalog } },
        { provide: DialogRef, useValue: {} },
      ],
    });
    const fixture = TestBed.createComponent(VtkRoadEditComponent);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelectorAll('input')[1].maxLength).toBe(12);
  });

  it('по умолчанию открывает примеры и отмечает вкладку', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/');
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('nav [aria-current="page"]')?.textContent).toContain('Поля ввода');
    expect(root.querySelectorAll('vtk-date')).toHaveLength(2);
  });

  it('открывает список и оба варианта выбора', async () => {
    const fixture = TestBed.createComponent(App);
    await TestBed.inject(Router).navigateByUrl('/catalogs');
    await fixture.whenStable();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('h2')?.textContent).toContain('Дороги');
    expect(root.querySelectorAll('vtk-select')).toHaveLength(2);
  });

  it('проверяет данные, сохраняет изменения и удаляет запись', async () => {
    const apiEndpoint = 'test/roads';
    const catalog = TestBed.runInInjectionContext(
      () => new Catalog({ ...ROAD_CATALOG_CONFIG, apiEndpoint, localSeed: [] }),
    );
    const row = { id: '01', name: 'Дорога' };
    try {
      await expect(catalog.save({ ...row, name: '  ' })).rejects.toThrow();
      await catalog.save(row);
      await expect(catalog.save(row)).rejects.toThrow('Такой код уже существует');
      const updated = { ...row, name: 'Новое имя' };
      await catalog.save(updated, row);
      await TestBed.inject(ApplicationRef).whenStable();
      expect(catalog.rows()).toEqual([updated]);
      await catalog.remove(updated);
      await TestBed.inject(ApplicationRef).whenStable();
      expect(catalog.rows()).toEqual([]);
    } finally {
      localStorage.removeItem(apiEndpoint);
    }
  });

  it('отправляет PUT на адрес исходной записи и перечитывает список', async () => {
    const catalog = TestBed.runInInjectionContext(
      () => new Catalog<Road>({ ...ROAD_CATALOG_CONFIG, localSeed: undefined }),
    );
    const http = TestBed.inject(HttpTestingController);
    const row = { id: 'A/B', name: 'Дорога' };
    const url = catalog.config.apiEndpoint;
    TestBed.tick();
    http.expectOne(url).flush([row]);
    const updated = { ...row, id: 'C' };
    const saving = catalog.save(updated, row);
    const req = http.expectOne({ method: 'PUT', url: url + '/A%2FB' });
    expect(req.request.body).toEqual(updated);
    req.flush(null);
    await saving;
    TestBed.tick();
    http.expectOne(url).flush([updated]);
    await TestBed.inject(ApplicationRef).whenStable();
    expect(catalog.rows()).toEqual([updated]);
    http.verify();
  });
});
