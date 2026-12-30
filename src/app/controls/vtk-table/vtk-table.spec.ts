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
    const headers = Array.from(root.querySelectorAll('[role=columnheader]'));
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
  it('подсвечивает буквальный поиск и сохраняет нули', () => {
    const pipe = new FilterHighlightPipe();
    expect(pipe.transform(0, '')).toEqual(['0']);
    expect(pipe.transform('a.b', '.')).toEqual(['a', '.', 'b']);
  });
});
