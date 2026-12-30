import { CdkVirtualScrollViewport } from '@angular/cdk/scrolling';
import { vtk } from '../../schema/vtk-schema';
import { signal } from '@angular/core';
import { RowScroll } from './row-scroll';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { TableExample } from './example';
import { VtkTableComponent } from './vtk-table';
import { FilterHighlightPipe } from '../filter-highlight.pipe';

describe('vtk-table', () => {
  function setup() {
    const fixture = TestBed.createComponent(TableExample);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const table = fixture.debugElement
      .query(By.directive(VtkTableComponent))
      .injector.get(VtkTableComponent);
    return { fixture, table, root };
  }
  it('строит общую шапку с корректными объединениями', () => {
    const { root } = setup();
    const headers = Array.from(
      root.querySelector('vtk-table')!.querySelectorAll('[role=columnheader]'),
    );
    expect(
      headers.find((el) => el.textContent?.includes('Код'))?.getAttribute('aria-rowspan'),
    ).toBe('2');
    expect(
      headers.find((el) => el.textContent?.includes('Наименование'))?.getAttribute('aria-colspan'),
    ).toBe('2');
    expect(headers.slice(-2).map((el) => el.querySelector('button')?.title)).toEqual([
      'Короткое',
      'Полное',
    ]);
  });
  it('сортирует без изменения исходных записей и выбирает отфильтрованные строки', () => {
    const { root, fixture, table } = setup();
    const sort = root.querySelector<HTMLButtonElement>('button[title="Код"]')!;
    sort.click();
    sort.click();
    expect(table.processedData()[0]).toEqual(fixture.componentInstance.rows.at(-1));
    expect(fixture.componentInstance.rows[0].id).toBe(1);
    table.filterText.set('пч-100');
    fixture.detectChanges();
    expect(table.processedData()).toHaveLength(2);
    const all = root.querySelector<HTMLInputElement>('input[type=checkbox]')!;
    all.click();
    table.filterText.set('');
    fixture.detectChanges();
    expect(fixture.componentInstance.selected().map((row) => row.id)).toEqual([1000, 100]);
    expect(all.indeterminate).toBe(true);
  });
  it('принимает массив колонок и обрабатывает клавиши только в таблице', () => {
    const fixture = TestBed.createComponent(VtkTableComponent);
    fixture.componentRef.setInput('columns', [{ fieldName: 'id', header: 'Код' }]);
    fixture.componentRef.setInput('data', [{ id: 1 }, { id: 2 }]);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    const body = root.querySelector('cdk-virtual-scroll-viewport')!;
    // jsdom does not implement scrolling for CDK viewports.
    body.scrollTo = () => {};
    const key = (target: Element, key: string) =>
      target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    key(root.querySelector('input')!, ' ');
    expect(fixture.componentInstance.selected()).toEqual([]);
    key(body, 'ArrowDown');
    key(body, ' ');
    expect(fixture.componentInstance.selected()).toEqual([{ id: 2 }]);
  });
  it('получает колонки и числовую сортировку из схемы vtk', () => {
    const fixture = TestBed.createComponent(VtkTableComponent);
    fixture.componentRef.setInput('schema', vtk.object({ id: vtk.number(), amount: vtk.number() }));
    fixture.componentRef.setInput('data', [
      { id: 1, amount: -1 },
      { id: 2, amount: -9 },
    ]);
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    root.querySelector<HTMLButtonElement>('button[title="amount"]')!.click();
    expect(fixture.componentInstance.processedData()[0]).toEqual({ id: 2, amount: -9 });
  });

  it('редактирует исходную запись после сортировки и проверяет её по схеме', async () => {
    const { fixture, root } = setup();
    const grid = root.querySelectorAll('vtk-table')[1];
    const sort = grid.querySelector<HTMLButtonElement>('button[title="Код"]')!;
    sort.click();
    sort.click();
    fixture.detectChanges();
    await fixture.whenStable();
    const viewport = fixture.debugElement
      .queryAll(By.directive(CdkVirtualScrollViewport))[1]
      .injector.get(CdkVirtualScrollViewport);
    viewport.setRenderedRange({ start: 0, end: 3 });
    await fixture.whenStable();
    fixture.detectChanges();
    const input = grid.querySelector<HTMLInputElement>('vtk-input input')!;
    expect(
      grid.querySelector('vtk-field label, vtk-field [role=status], vtk-field [role=alert]'),
    ).toBeNull();
    expect(input.getAttribute('aria-label')).toBe('Наименование, код 100');
    expect(grid.querySelector('vtk-numeric input')?.getAttribute('aria-label')).toBe('Количество');
    expect(input.closest('.vtk-borderless-editors')).not.toBeNull();
    fixture.componentInstance.borderlessEditors.set(false);
    fixture.detectChanges();
    expect(input.closest('.vtk-borderless-editors')).toBeNull();
    expect(input.maxLength).toBe(60);
    expect(input.value).toBe(fixture.componentInstance.initial[99].name);
    input.value = '';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const error = input.closest('vtk-field')!.querySelector('[role=alert]')!;
    expect(error.textContent).toContain('Укажите наименование');
    expect(input.getAttribute('aria-describedby')).toBe(error.id);
    input.value = 'Новая запись';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    const rows = fixture.componentInstance.departments();
    expect(rows[99].name).toBe('Новая запись');
    expect(rows[0]).toEqual(fixture.componentInstance.initial[0]);
    expect(grid.querySelector('vtk-field [role=alert]')).toBeNull();
    expect(input.hasAttribute('aria-describedby')).toBe(false);
  });

  it('учитывает высоту только нужной строки после сортировки и фильтрации', () => {
    const ids = signal([1, 2, 3]);
    const scroll = new RowScroll(signal(40), ids);
    expect(scroll.offset(3)).toBe(120);
    scroll.measure([{ index: 1, height: 62 }]);
    expect(scroll.offset(1)).toBe(40);
    expect(scroll.offset(2)).toBe(102);
    expect(scroll.offset(3)).toBe(142);
    ids.set([3, 1]);
    expect(scroll.offset(2)).toBe(80);
    ids.set([2, 1, 3]);
    expect(scroll.offset(1)).toBe(62);
    scroll.measure([{ index: 0, height: 40 }]);
    expect(scroll.offset(3)).toBe(120);
  });

  it('подсвечивает буквальный поиск и сохраняет нули', () => {
    const pipe = new FilterHighlightPipe();
    expect(pipe.transform(0, '')).toEqual(['0']);
    expect(pipe.transform('a.b', '.')).toEqual(['a', '.', 'b']);
  });
});
