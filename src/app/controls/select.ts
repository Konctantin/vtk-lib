import { CdkTextareaAutosize } from '@angular/cdk/text-field';
import { joinKeys, splitKeys } from './selection-string';
import { SelectTag } from './select-tag';
import { CdkTrapFocus } from '@angular/cdk/a11y';
import { DIALOG_DATA, Dialog, DialogRef } from '@angular/cdk/dialog';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  afterRenderEffect,
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  DestroyRef,
  inject,
  input,
  model,
  linkedSignal,
  signal,
  TemplateRef,
  ViewContainerRef,
  viewChild,
} from '@angular/core';
import { BaseControl, VtkFieldComponent } from './base-control';
import { Catalog, CatalogItem } from '../catalog/catalog';
import { VTK_TABLE } from './vtk-table/vtk-table';

type Key = CatalogItem['id'];
type Selection = Key | Key[] | null;
export interface CatalogSelection<T extends CatalogItem> {
  catalog: Catalog<T>;
  selected: (row: T) => boolean;
  toggle: (row: T) => void;
  multiple: boolean;
}

@Component({
  imports: [NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<ng-container [ngTemplateOutlet]="picker" />',
})
class PickerDialog {
  readonly picker = inject<TemplateRef<unknown>>(DIALOG_DATA);
}

@Component({
  selector: 'vtk-select',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [
    VtkFieldComponent,
    SelectTag,
    CdkTextareaAutosize,
    CdkOverlayOrigin,
    CdkConnectedOverlay,
    CdkTrapFocus,
    NgTemplateOutlet,
    NgComponentOutlet,
    VTK_TABLE,
  ],
  templateUrl: './select.html',
})
export class VtkSelectComponent<T extends CatalogItem> extends BaseControl<Selection> {
  readonly items = input.required<Catalog<T> | readonly T[]>();
  protected readonly catalog = computed(() => {
    const items = this.items();
    return items instanceof Catalog ? items : undefined;
  });
  protected readonly rows = computed(() => {
    const items = this.items();
    return items instanceof Catalog ? items.rows() : items;
  });
  readonly multiply = input(false);
  readonly selectMode = input<'dialog' | 'dropdown'>('dropdown');
  readonly valueField = input<keyof T>('id');
  readonly displayField = input('name');
  readonly tagField = input<string>();
  readonly tagTooltip = input<string>();
  readonly showClear = input(true);
  readonly maxItems = input<number>();
  readonly editable = input(false);
  readonly inputMode = input<'list' | 'text'>();
  readonly tagIconField = input<keyof T>();
  readonly storageMode = input<'array' | 'string'>('array');
  readonly separator = input(',');
  protected readonly allowText = computed(() =>
    this.inputMode() ? this.inputMode() === 'text' : this.editable(),
  );
  private readonly delimiter = computed(() => {
    const delimiter = this.separator();
    if (!delimiter || delimiter.includes('"'))
      throw new Error('Укажите непустой разделитель без двойных кавычек');
    return delimiter;
  });
  private readonly stringKeys = computed(
    () => new Map(this.options().map(({ id }) => [String(id), id])),
  );
  private serialize(keys: Key[]): Selection {
    if (!this.multiply()) return keys[0] ?? null;
    return this.storageMode() === 'string' ? joinKeys(keys, this.delimiter()) : keys;
  }
  readonly multiline = input(false);
  protected readonly locked = computed(() => this.disabled() || this.readonly());
  protected readonly limit = computed(() => Math.max(0, Math.floor(this.maxItems() ?? Infinity)));
  readonly value = model<Selection>(null);
  protected readonly dropdown = computed(() => this.selectMode() === 'dropdown');
  readonly opened = signal(false);
  readonly draft = signal<Key[]>([]);

  private readonly overlay = viewChild(CdkConnectedOverlay);
  private readonly autosize = viewChild(CdkTextareaAutosize);
  private readonly picker = viewChild.required<TemplateRef<unknown>>('picker');
  private readonly dialog = inject(Dialog);
  private readonly container = inject(ViewContainerRef);
  private ref?: DialogRef<unknown, PickerDialog>;

  constructor() {
    super();
    afterRenderEffect(() => {
      if (!this.opened() || !this.dropdown() || !this.multiply()) return;
      this.tags();
      this.overlay()?.overlayRef?.updatePosition();
    });
    // CDK caches the previous text, but changing size or the clear button also changes wrapping.
    afterRenderEffect(() => {
      const autosize = this.autosize();
      if (!autosize) return;
      this.size();
      this.showClear();
      this.locked();
      this.editText();
      autosize.resizeToFitContent(true);
    });
    effect((cleanup) => {
      const sub = this.catalog()?.changed.subscribe(({ original, value }) => {
        const previous = this.key(original);
        if (!this.keys().includes(previous)) return;
        const next = value ? this.key(value) : null;
        if (next === previous) return;
        const replace = (keys: Key[]) =>
          keys.flatMap((key) => (key !== previous ? [key] : next === null ? [] : [next]));
        this.value.set(this.serialize(replace(this.keys())));
        this.draft.update(replace);
      });
      cleanup(() => sub?.unsubscribe());
    });
    inject(DestroyRef).onDestroy(() => this.ref?.close());
  }

  private key(row: T): Key {
    const key = row[this.valueField()];
    if (typeof key === 'string' || typeof key === 'number') return key;
    throw new Error('Поле значения должно содержать строку или число');
  }

  private readonly keys = computed(() => {
    const value = this.value();
    if (this.multiply() && this.storageMode() === 'string' && typeof value === 'string') {
      const keys = this.stringKeys();
      return [...new Set(splitKeys(value, this.delimiter()).map((k) => keys.get(k) ?? k))];
    }
    return Array.isArray(value) ? value : value === null ? [] : [value];
  });

  private iconFor(row: T) {
    const field = this.tagIconField();
    const value = field === undefined ? null : row[field];
    if (typeof value !== 'string') return undefined;
    return value.split(/\s+/).find((name) => /^bi-[a-z0-9-]+$/.test(name));
  }
  protected addTag(event: Event, control: HTMLInputElement) {
    if (event instanceof KeyboardEvent && event.isComposing) return;
    event.preventDefault();
    const text = control.value.trim();
    if (!text || this.locked() || this.keys().length >= this.limit()) return;
    const key =
      this.options().find((item) => item.name === text)?.id ?? this.stringKeys().get(text) ?? text;
    if (!this.keys().includes(key)) this.commit([...this.keys(), key]);
    control.value = '';
  }
  private format(row: T, pattern: string): string {
    const read = (name: string) =>
      Object.hasOwn(row, name) ? String(row[name as keyof T] ?? '') : '';
    return pattern.includes('{')
      ? pattern.replace(/\{([^{}]+)\}/g, (_, name: string) => read(name.trim()))
      : read(pattern);
  }
  protected readonly options = computed(() =>
    this.rows().map((row) => ({
      id: this.key(row),
      name: this.format(row, this.displayField()),
      row,
    })),
  );
  private readonly byKey = computed(() => new Map(this.options().map((item) => [item.id, item])));
  protected readonly tags = computed(() =>
    this.keys().map((key) => {
      const item = this.byKey().get(key);
      const field = this.tagField() ?? this.displayField();
      return {
        key,
        icon: item ? this.iconFor(item.row) : undefined,
        text: item ? this.format(item.row, field) : String(key),
        tooltip: item
          ? this.format(item.row, this.tagTooltip() ?? this.displayField())
          : String(key),
      };
    }),
  );
  protected readonly text = computed(() =>
    this.keys()
      .map((key) => this.byKey().get(key)?.name ?? String(key))
      .join(', '),
  );
  protected readonly editText = linkedSignal(() => this.text());
  readonly caption = computed(() => this.text() || 'Выберите…');
  protected edit(text: string) {
    if (this.locked()) return;
    const match = this.options().find((item) => item.name === text);
    this.value.set(text === '' ? null : (match?.id ?? text));
    this.editText.set(text);
  }
  protected removeTag(key: Key) {
    this.commit(this.keys().filter((k) => k !== key));
    this.focus();
  }
  protected clear() {
    this.commit([]);
    this.focus();
  }
  protected readonly selectedRows = computed(() =>
    this.draft().flatMap((key) => {
      const item = this.byKey().get(key);
      return item ? [item] : [];
    }),
  );
  private readonly extra = computed(() => this.draft().filter((key) => !this.byKey().has(key)));
  protected readonly tableLimit = computed(() => Math.max(0, this.limit() - this.extra().length));
  protected updateSelection(rows: CatalogItem[]) {
    const keys = rows.map((row) => row.id);
    if (this.multiply()) {
      const keep = new Set([...keys, ...this.extra()]);
      const previous = new Set(this.draft());
      this.changeMultiple([
        ...this.draft().filter((key) => keep.has(key)),
        ...keys.filter((key) => !previous.has(key)),
      ]);
    } else this.commit(keys);
  }
  readonly selected = (row: T) => this.draft().includes(this.key(row));
  private changeMultiple(keys: Key[]) {
    if (this.locked() || keys.length > this.limit()) return;
    this.draft.set(keys);
    if (this.dropdown()) {
      this.value.set(this.serialize(keys));
      this.touch.emit();
    }
  }
  readonly toggle = (row: T) => {
    const key = this.key(row);
    if (!this.multiply()) return this.commit([key]);
    const keys = this.draft();
    this.changeMultiple(keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key]);
  };
  readonly selection = computed<CatalogSelection<T>>(() => ({
    catalog: this.catalog()!,
    selected: this.selected,
    toggle: this.toggle,
    multiple: this.multiply(),
  }));

  open() {
    if (this.opened() || this.locked()) return;
    this.draft.set(this.keys());
    this.opened.set(true);
    if (this.selectMode() === 'dialog') {
      this.ref = this.dialog.open(PickerDialog, {
        data: this.picker(),
        viewContainerRef: this.container,
        ariaLabel: this.accessibleName(),
        width: '36rem',
        maxWidth: '95vw',
      });
      this.ref.closed.subscribe(() => {
        this.ref = undefined;
        this.opened.set(false);
      });
    }
  }
  close() {
    this.ref?.close();
    this.opened.set(false);
  }
  commit(keys: Key[]) {
    if (this.multiply() && keys.length > this.limit()) return;
    if (!this.locked()) {
      this.value.set(this.serialize(keys));
      if (this.allowText()) this.editText.set(this.text());
    }
    this.close();
    this.touch.emit();
  }
}
