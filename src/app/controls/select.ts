import { CdkTrapFocus } from '@angular/cdk/a11y';
import { DIALOG_DATA, Dialog, DialogRef } from '@angular/cdk/dialog';
import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { NgComponentOutlet, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  DestroyRef,
  inject,
  input,
  model,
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
    CdkOverlayOrigin,
    CdkConnectedOverlay,
    CdkTrapFocus,
    NgTemplateOutlet,
    NgComponentOutlet,
    VTK_TABLE,
  ],
  template: `
    <vtk-field [control]="this">
      <button
        type="button"
        class="form-select text-start text-truncate"
        cdkOverlayOrigin
        #origin="cdkOverlayOrigin"
        #control
        [id]="id"
        [attr.aria-describedby]="describedBy()"
        [disabled]="disabled() || readonly()"
        [attr.aria-expanded]="opened()"
        aria-haspopup="dialog"
        [attr.aria-label]="label() + ', ' + caption()"
        [attr.aria-invalid]="!!error()"
        [class.is-invalid]="!!error()"
        (click)="open()"
        (blur)="touch.emit()"
      >
        {{ caption() }}
      </button> </vtk-field
    ><ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="opened() && selectMode() === 'dropdown'"
      [cdkConnectedOverlayHasBackdrop]="true"
      cdkConnectedOverlayBackdropClass="cdk-overlay-transparent-backdrop"
      [cdkConnectedOverlayPush]="true"
      [cdkConnectedOverlayViewportMargin]="8"
      (backdropClick)="close()"
      (detach)="close()"
    >
      <div
        role="dialog"
        [attr.aria-label]="label()"
        cdkTrapFocus
        [cdkTrapFocusAutoCapture]="true"
        style="width:min(26rem, 94vw)"
      >
        <ng-container [ngTemplateOutlet]="picker" />
      </div>
    </ng-template>
    <ng-template #picker>
      <section class="card shadow overflow-auto" style="max-height:90dvh">
        <h2 class="card-header h5 p-3">{{ label() }}</h2>
        <div class="card-body">
          @if (catalog()?.config.selectComponent; as custom) {
            <ng-container *ngComponentOutlet="custom; inputs: { selection: selection() }" />
          } @else if (catalog()?.data.error()) {
            <div role="alert" class="alert alert-danger">
              Не удалось загрузить данные.
              <button type="button" class="btn btn-link" (click)="catalog()?.reload()">
                Повторить
              </button>
            </div>
          } @else if (catalog()?.data.isLoading()) {
            <p role="status">Загрузка…</p>
          } @else {
            <vtk-table
              [label]="label()"
              [data]="rows()"
              [valueField]="keyField()"
              [actionField]="textField()"
              [selectionMode]="multiply() ? 'multiple' : 'single'"
              maxHeight="38dvh"
              [selected]="selectedRows()"
              (selectedChange)="updateSelection($event)"
            >
              @if (keyField() !== textField()) {
                <vtk-table-column [fieldName]="keyField()" header="Код" width="minmax(74px,1fr)" />
              }
              <vtk-table-column
                [fieldName]="textField()"
                header="Наименование"
                width="minmax(140px,3fr)"
              />
            </vtk-table>
          }
        </div>
        <footer class="card-footer d-flex flex-wrap gap-2 p-2">
          <button type="button" class="btn btn-outline-dark me-auto" (click)="commit([])">
            Очистить
          </button>
          <button type="button" class="btn btn-outline-dark" (click)="close()">Отмена</button>
          @if (multiply()) {
            <button type="button" class="btn btn-primary" (click)="commit(draft())">
              Выбрать ({{ draft().length }})
            </button>
          }
        </footer>
      </section>
    </ng-template>
  `,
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
  readonly displayField = input<keyof T>('name');
  readonly value = model<Selection>(null);
  readonly opened = signal(false);
  readonly draft = signal<Key[]>([]);

  private readonly picker = viewChild.required<TemplateRef<unknown>>('picker');
  private readonly dialog = inject(Dialog);
  private readonly container = inject(ViewContainerRef);
  private ref?: DialogRef<unknown, PickerDialog>;

  constructor() {
    super();
    effect((cleanup) => {
      const sub = this.catalog()?.changed.subscribe(({ original, value }) => {
        const previous = this.key(original);
        if (!this.keys().includes(previous)) return;
        const next = value ? this.key(value) : null;
        if (next === previous) return;
        const replace = (keys: Key[]) =>
          keys.flatMap((key) => (key !== previous ? [key] : next === null ? [] : [next]));
        this.value.set(this.multiply() ? replace(this.keys()) : next);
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
    return Array.isArray(value) ? value : value === null ? [] : [value];
  });

  readonly caption = computed(() => {
    if (!this.keys().length) return 'Выберите…';
    const rows = this.byKey();
    return this.keys()
      .map((key) => rows.get(key)?.[this.displayField()] ?? key)
      .join(', ');
  });

  protected readonly keyField = computed(() => String(this.valueField()));
  protected readonly textField = computed(() => String(this.displayField()));
  private readonly byKey = computed(() => new Map(this.rows().map((row) => [this.key(row), row])));
  protected readonly selectedRows = computed(() =>
    this.draft().flatMap((key) => {
      const row = this.byKey().get(key);
      return row ? [row] : [];
    }),
  );
  protected updateSelection(rows: T[]) {
    const keys = rows.map((row) => this.key(row));
    if (this.multiply()) this.draft.set(keys);
    else this.commit(keys);
  }

  readonly selected = (row: T) => this.draft().includes(this.key(row));
  readonly toggle = (row: T) => {
    const key = this.key(row);
    if (!this.multiply()) this.commit([key]);
    else
      this.draft.update((keys) =>
        keys.includes(key) ? keys.filter((k) => k !== key) : [...keys, key],
      );
  };
  readonly selection = computed<CatalogSelection<T>>(() => ({
    catalog: this.catalog()!,
    selected: this.selected,
    toggle: this.toggle,
    multiple: this.multiply(),
  }));

  open() {
    if (this.opened()) return;
    this.draft.set(this.keys());
    this.opened.set(true);
    if (this.selectMode() === 'dialog') {
      this.ref = this.dialog.open(PickerDialog, {
        data: this.picker(),
        viewContainerRef: this.container,
        ariaLabel: this.label(),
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
    if (!this.disabled() && !this.readonly())
      this.value.set(this.multiply() ? keys : (keys[0] ?? null));
    this.close();
    this.touch.emit();
  }
}
