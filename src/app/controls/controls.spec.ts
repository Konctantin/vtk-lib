import { VtkInputComponent } from './input';
import { VtkSelectComponent } from './select';
import { TestBed } from '@angular/core/testing';
import { formatDateMask, parseDateMask, DEFAULT_STORAGE_MASK } from './date-mask';
import { ControlsExample } from './examples';
describe('Поля ввода', () => {
  function setup() {
    const fixture = TestBed.createComponent(ControlsExample);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    const root: HTMLElement = fixture.nativeElement;
    const enter = (selector: string, text: string) => {
      const input = root.querySelector<HTMLInputElement>(selector + ' input')!;
      input.value = text;
      input.dispatchEvent(new Event('input'));
      fixture.detectChanges();
      return input;
    };
    return { component, root, enter, fixture };
  }
  it('создаёт подпись и статус только при наличии содержимого', () => {
    const fixture = TestBed.createComponent(VtkInputComponent);
    const root: HTMLElement = fixture.nativeElement;
    fixture.componentRef.setInput('label', '   ');
    fixture.componentRef.setInput('ariaLabel', 'Название');
    fixture.detectChanges();
    expect(root.querySelector('label, [role=status], [role=alert]')).toBeNull();
    expect(root.querySelector('input')?.getAttribute('aria-label')).toBe('Название');
    fixture.componentRef.setInput('label', 'Название');
    fixture.componentRef.setInput('pending', true);
    fixture.detectChanges();
    expect(root.querySelector('label')?.textContent).toContain('Название');
    expect(root.querySelector('[role=status]')?.textContent).toContain('Идёт проверка');
    fixture.componentRef.setInput('pending', false);
    fixture.componentRef.setInput('label', '');
    fixture.detectChanges();
    expect(root.querySelector('label, [role=status], [role=alert]')).toBeNull();
  });

  it('применяет размер, класс подписи и необязательную иконку', () => {
    const { root, fixture, component } = setup();
    const field = root.querySelector('vtk-input')!;
    expect(field.querySelector('.input-group-sm')).toBeTruthy();
    expect(field.querySelector('label.fw-semibold')).toBeTruthy();
    expect(field.querySelector('.input-group-text .bi-pencil.text-primary')).toBeTruthy();
    expect(root.querySelector('vtk-select[selectMode="dialog"] .input-group-text')).toBeNull();
    component.size.set('md');
    fixture.detectChanges();
    expect(field.querySelector('.input-group-sm, .input-group-lg')).toBeNull();
    component.size.set('lg');
    fixture.detectChanges();
    expect(field.querySelector('.input-group-lg')).toBeTruthy();
  });
  it('выводит ошибку при вводе и связывает её с полем', () => {
    const { enter, root } = setup();
    enter('vtk-input', 'Название');
    const input = enter('vtk-input', '');
    const error = root.querySelector('vtk-input [role=alert]');
    expect(error?.textContent).toContain('Укажите название');
    expect(input.getAttribute('aria-describedby')).toBe(error?.id);
    enter('vtk-input', 'Новое');
    expect(root.querySelector('vtk-input [role=alert]')).toBeNull();
  });
  it('ограничивает ввод и вставку по правилам формы', () => {
    const { enter, component } = setup();
    const name = enter('vtk-input', 'я'.repeat(40));
    expect(name.maxLength).toBe(30);
    expect(name.value).toBe('я'.repeat(30));
    expect(component.data().name).toBe(name.value);
    enter('vtk-numeric', '99,5');
    expect(enter('vtk-numeric', '100,01').value).toBe('99,5');
    expect(component.data().amount).toBe(99.5);
  });

  it('обновляет логическое значение по нажатию на текст', () => {
    const { root, component, fixture } = setup();
    const label = root.querySelector('vtk-checkbox label') as HTMLLabelElement;
    label.click();
    fixture.detectChanges();
    expect(component.data().confirmed).toBe(true);
    label.click();
    fixture.detectChanges();
    expect(component.data().confirmed).toBe(false);
    expect(root.querySelector('vtk-checkbox [role=alert]')?.textContent).toContain(
      'Подтвердите выбор',
    );
  });
  it('поддерживает дроби, ограничивает точность и диапазон', () => {
    const { enter, component } = setup();
    for (const [text, expected] of [
      ['-10', -10],
      ['1,25', 1.25],
      ['2.5', 2.5],
      ['100', 100],
    ] as const) {
      enter('vtk-numeric', text);
      expect(component.data().amount).toBe(expected);
      expect(component.fields.amount().valid()).toBe(true);
    }
    for (const text of ['-11', '0,123', 'e']) {
      enter('vtk-numeric', text);
      expect(component.fields.amount().invalid()).toBe(true);
      expect(component.data().amount).toBe(100);
    }
    enter('vtk-numeric', '');
    expect(component.data().amount).toBeNull();
    expect(component.fields.amount().valid()).toBe(true);
  });
  it('проверяет дни месяца и сохраняет исходное время', () => {
    const { enter, component, root } = setup();
    expect(root.querySelector<HTMLInputElement>('vtk-date input')?.value).toBe('30.12.2026');
    enter('vtk-date', 'abc');
    expect(component.fields.date().invalid()).toBe(true);
    expect(component.data().date).toBe('2026-12-30T14:05:09');
    enter('vtk-date', '29022025');
    expect(component.fields.date().invalid()).toBe(true);
    const input = enter('vtk-date', '29022024');
    expect(input.value).toBe('29.02.2024');
    expect(component.fields.date().valid()).toBe(true);
    expect(component.data().date).toBe('2024-02-29T14:05:09');
    enter('vtk-date', '');
    expect(component.data().date).toBeNull();
  });
  it('переводит локальное время в UTC и читает смещение', () => {
    const { component, enter } = setup();
    enter('vtk-date[label="Местное время"]', '30122026140509');
    expect(component.data().time).toBe(
      new Date(2026, 11, 30, 14, 5, 9).toISOString().replace('.000Z', 'Z'),
    );
    const day = parseDateMask('2026-12-30T00:30:00+03:00', DEFAULT_STORAGE_MASK, undefined, true);
    expect(day?.toISOString()).toBe('2026-12-29T21:30:00.000Z');
    expect(formatDateMask(day!, 'dd/MM/yyyy HH:mm', true)).toBe('29/12/2026 21:30');
  });
  it('форматирует теги, удаляет один элемент и очищает остальные', () => {
    const { fixture, component, root } = setup();
    const tag = root.querySelector('vtk-select-tag')!;
    expect(tag.textContent).toContain('Транспорт');
    const remove = tag.querySelector('button')!;
    expect(remove.getAttribute('aria-description')).toBe('1 - Транспорт');
    remove.click();
    fixture.detectChanges();
    expect(component.data().categories).toEqual([2]);
    root.querySelector<HTMLButtonElement>('[aria-label="Очистить: Категории"]')!.click();
    fixture.detectChanges();
    expect(component.data().categories).toEqual([]);
    expect(root.querySelector('vtk-select[label="Категории"] vtk-select-tag')).toBeNull();
  });

  it('сохраняет свободный текст и заменяет его ключом при выборе', () => {
    const { fixture, component, root } = setup();
    const editor = root.querySelector('textarea')!;
    editor.value = 'Своя строка\nПродолжение';
    editor.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(component.data().description).toBe(editor.value);
    component.fields.description().value.set(2);
    fixture.detectChanges();
    expect(editor.value).toBe('Второй');
  });

  it('учитывает шаблоны, скрытие очистки и лимит при выборе', () => {
    const fixture = TestBed.createComponent(VtkSelectComponent);
    const rows = [
      { id: 1, name: 'Дон' },
      { id: 2, name: 'Нева' },
    ];
    for (const [name, value] of Object.entries({
      label: 'Реки',
      items: rows,
      tagField: '{id} - {name}',
      tagTooltip: 'name',
      multiply: true,
      maxItems: 1,
      showClear: false,
    })) {
      fixture.componentRef.setInput(name, value);
    }
    fixture.detectChanges();
    const select = fixture.componentInstance;
    select.toggle(rows[0]);
    select.toggle(rows[1]);
    select.commit(select.draft());
    fixture.detectChanges();
    expect(select.value()).toEqual([1]);
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('vtk-select-tag')?.textContent).toContain('1 - Дон');
    expect(root.querySelector('[aria-label^="Очистить"]')).toBeNull();
  });

  it('показывает иконки из данных и сохраняет выбранные числовые ключи строкой', () => {
    const fixture = TestBed.createComponent(VtkSelectComponent);
    const rows = [
      { id: 1, name: 'Дон', icon: 'bi-car-front' },
      { id: 2, name: 'Нева', icon: 'bi-water' },
    ];
    for (const [field, value] of Object.entries({
      label: 'Маршрут',
      items: rows,
      storageMode: 'string',
      separator: ';',
      multiply: true,
      value: '1;2',
      tagIconField: 'icon',
      inputMode: 'list',
    })) {
      fixture.componentRef.setInput(field, value);
    }
    fixture.detectChanges();
    const root: HTMLElement = fixture.nativeElement;
    expect(root.querySelector('input')).toBeNull();
    expect(root.querySelector('.bi-water')).toBeTruthy();
    root.querySelector<HTMLButtonElement>('vtk-select-tag button')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('2');
    root.querySelector<HTMLButtonElement>('[aria-label="Очистить: Маршрут"]')!.click();
    expect(fixture.componentInstance.value()).toBe('');
  });

  it('добавляет свои теги и сохраняет разделитель внутри значения', () => {
    const { fixture, root } = setup();
    const input = root.querySelector<HTMLInputElement>('input[placeholder="Тег + Enter"]')!;
    input.value = 'А|Б';
    input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter' }));
    fixture.detectChanges();
    const tags = input.parentElement!.querySelectorAll('vtk-select-tag');
    expect(tags).toHaveLength(3);
    expect(tags[2].textContent).toContain('А|Б');
  });

  it('сразу применяет выбор в списке и ожидает подтверждения в диалоге', () => {
    const fixture = TestBed.createComponent(VtkSelectComponent);
    const rows = [
      { id: 1, name: 'Волга' },
      { id: 2, name: 'Дон' },
    ];
    fixture.componentRef.setInput('label', 'Реки');
    fixture.componentRef.setInput('items', rows);
    fixture.componentRef.setInput('multiply', true);
    fixture.detectChanges();
    const select = fixture.componentInstance;
    select.toggle(rows[0]);
    expect(select.value()).toEqual([1]);
    select.toggle(rows[1]);
    expect(select.value()).toEqual([1, 2]);
    fixture.componentRef.setInput('selectMode', 'dialog');
    fixture.detectChanges();
    select.toggle(rows[0]);
    expect(select.value()).toEqual([1, 2]);
    select.commit(select.draft());
    expect(select.value()).toEqual([2]);
  });

  it('находит подпись по значению в обычном списке', () => {
    const { component, fixture, root } = setup();
    component.fields.type().value.set(2);
    fixture.detectChanges();
    expect(root.querySelector('vtk-select button')?.textContent).toContain('Второй');
  });
});
