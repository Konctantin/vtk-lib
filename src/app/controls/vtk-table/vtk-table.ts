import { applyEach, form, SchemaPath, PathKind, SchemaPathRules } from '@angular/forms/signals';
import { vtk } from '../../schema/vtk-schema';
import {
  afterNextRender,
  afterRenderEffect,
  viewChildren,
  booleanAttribute,
  Injector,
  untracked,
  DestroyRef,
  inject,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChildren,
  ElementRef,
  input,
  model,
  output,
  signal,
  viewChild,
  linkedSignal,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { CdkDrag, CdkDragEnd } from '@angular/cdk/drag-drop';
import {
  VIRTUAL_SCROLL_STRATEGY,
  CdkVirtualForOf,
  CdkVirtualScrollViewport,
} from '@angular/cdk/scrolling';
import { RowScroll } from './row-scroll';
import { FilterHighlightPipe } from '../filter-highlight.pipe';
import {
  COLUMN,
  VtkCell,
  layoutColumns,
  VtkTableColumn,
  VtkTableColumnComponent,
  VtkTableColumnGroupComponent,
} from './columns';

export type { VtkTableColumn } from './columns';
export type TableSortState = { columnName: string; direction: 'asc' | 'desc' | null };
const collator = new Intl.Collator('ru', { numeric: true, sensitivity: 'base' });

@Component({
  selector: 'vtk-table',
  viewProviders: [
    { provide: VIRTUAL_SCROLL_STRATEGY, useFactory: () => inject(VtkTableComponent).scroll },
  ],
  templateUrl: './vtk-table.html',
  styleUrl: './vtk-table.scss',
  imports: [
    NgTemplateOutlet,
    CdkDrag,
    CdkVirtualForOf,
    CdkVirtualScrollViewport,
    FilterHighlightPipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class VtkTableComponent<T extends object> {
  readonly data = model.required<readonly T[]>();
  readonly schema = input<vtk.RowSchema<NoInfer<T>>>();
  readonly borderlessEditors = input(false, { transform: booleanAttribute });
  readonly rowHeight = input<number>();
  private readonly injector = inject(Injector);
  readonly rowForm = computed(() => {
    const schema = this.schema();
    if (!schema) return undefined;
    return untracked(() =>
      form(
        this.data,
        (path) => {
          applyEach(path, (item) =>
            schema.apply(item as SchemaPath<T, SchemaPathRules.Supported, PathKind.Item>),
          );
        },
        { injector: this.injector },
      ),
    );
  });
  // Sorting and filtering never change the index of a field in the source form.
  private readonly indices = computed(() => new Map(this.data().map((row, index) => [row, index])));
  protected context(row: T, editor = false) {
    if (!editor) return { $implicit: row };
    const fields = this.rowForm();
    if (!fields) throw new Error('Для vtkCell укажите [schema] у vtk-table');
    const index = this.indices().get(row)!;
    return { $implicit: fields[index], item: row, index };
  }
  readonly columns = input<readonly VtkTableColumn[]>([]);
  readonly valueField = input('id');
  readonly label = input('Таблица');
  readonly maxHeight = input('50dvh');
  readonly selectionMode = input<'none' | 'single' | 'multiple'>('multiple');
  readonly selected = model<T[]>([]);
  readonly maxSelected = input<number>(Infinity);
  protected readonly full = computed(
    () => this.multi() && this.selected().length >= this.maxSelected(),
  );
  protected blocked(row: T) {
    return this.full() && !this.chosen(row);
  }
  readonly activate = output<T>();
  readonly actionField = input<string>();
  readonly compactSearch = input(false);
  readonly filterText = signal('');
  private readonly definitions = contentChildren(COLUMN);
  protected readonly layout = computed(() => {
    const nodes = this.definitions().map((d) => d.definition());
    const schema = this.schema();
    const columns = this.columns();
    const fallback = columns.length
      ? columns
      : Object.keys(schema?.shape ?? {}).map((fieldName) => ({ fieldName, header: fieldName }));
    const layout = layoutColumns(nodes.length ? nodes : fallback);
    for (const col of layout.columns) {
      const field = schema?.shape[col.fieldName as keyof T];
      if (col.editor && !field)
        throw new Error('Поле отсутствует в схеме vtk-table: ' + col.fieldName);
    }
    return layout;
  });
  protected readonly multi = computed(() => this.selectionMode() === 'multiple');
  protected readonly autoRows = computed(
    () => this.rowHeight() == null && this.layout().columns.some((c) => c.editor),
  );
  protected readonly itemSize = computed(() =>
    Math.max(1, this.rowHeight() ?? (this.autoRows() ? 40 : 48)),
  );
  private readonly bodyRows = viewChildren<ElementRef<HTMLElement>>('bodyRow');
  protected readonly fieldTypes = computed(() => {
    const schema = this.schema();
    return new Map(
      this.layout().columns.map((col) => [
        col.fieldName,
        vtk.fieldType(schema?.shape[col.fieldName as keyof T]),
      ]),
    );
  });
  protected readonly sort = signal<TableSortState>({ columnName: '', direction: null });
  protected readonly query = computed(() => this.filterText().trim().toLowerCase());
  protected readonly viewport = viewChild(CdkVirtualScrollViewport);
  protected readonly header = viewChild.required<ElementRef<HTMLElement>>('header');
  private readonly widths = signal<Record<string, number>>({});
  protected readonly tracks = computed(() => {
    const tracks = this.layout().columns.map((c) => {
      const width = this.widths()[c.fieldName] ?? c.width;
      return typeof width === 'number' ? width + 'px' : width || 'minmax(100px,1fr)';
    });
    if (this.multi()) tracks.unshift('44px');
    return tracks.join(' ');
  });
  protected cell(row: T, field: string): unknown {
    return row[field as keyof T];
  }
  protected display(row: T, field: string): unknown {
    const value = this.cell(row, field);
    if (this.fieldTypes().get(field) === 'boolean' && typeof value === 'boolean')
      return value ? 'Да' : 'Нет';
    return value;
  }
  readonly track = (_: number, row: T) => this.cell(row, this.valueField()) ?? row;
  readonly processedData = computed(() => {
    const query = this.query(),
      { columnName, direction } = this.sort();
    const columns = this.layout().columns;
    const rows = query
      ? this.data().filter((row) =>
          columns.some((c) =>
            String(this.display(row, c.fieldName) ?? '')
              .toLowerCase()
              .includes(query),
          ),
        )
      : this.data();
    if (!direction) return rows;
    const numeric = this.fieldTypes().get(columnName) === 'number';
    return [...rows].sort((a, b) => {
      const left = this.cell(a, columnName),
        right = this.cell(b, columnName);
      if (left == null || right == null) return Number(left == null) - Number(right == null);
      if (numeric && typeof left === 'number' && typeof right === 'number')
        return (left - right) * (direction === 'asc' ? 1 : -1);
      return collator.compare(String(left), String(right)) * (direction === 'asc' ? 1 : -1);
    });
  });
  protected readonly focused = linkedSignal<number>(() => (this.processedData().length ? 0 : -1));
  private readonly keys = computed(() => new Set(this.selected().map((row) => this.track(0, row))));
  protected chosen(row: T) {
    return this.keys().has(this.track(0, row));
  }
  protected readonly count = computed(() =>
    this.multi() ? this.processedData().reduce((n, r) => n + Number(this.chosen(r)), 0) : 0,
  );
  private readonly rowKeys = computed(() =>
    this.autoRows() ? this.processedData().map((row, i) => this.track(i, row)) : null,
  );
  readonly scroll = new RowScroll(this.itemSize, this.rowKeys);
  protected readonly height = computed(
    () => 'min(' + this.scroll.offset(this.processedData().length) + 'px,' + this.maxHeight() + ')',
  );

  protected filter(text: string) {
    this.filterText.set(text);
    this.viewport()?.scrollToIndex(0);
  }
  protected toggleSort(columnName: string) {
    const previous = this.sort();
    const direction = previous.columnName === columnName ? previous.direction : null;
    this.sort.set({
      columnName,
      direction: direction === 'asc' ? 'desc' : direction === 'desc' ? null : 'asc',
    });
    this.viewport()?.scrollToIndex(0);
  }
  protected toggleAll(checked: boolean) {
    const rows = this.processedData();
    const ids = new Set(rows.map((row) => this.track(0, row)));
    this.selected.update((current) =>
      checked
        ? [
            ...current,
            ...rows
              .filter((row) => !this.chosen(row))
              .slice(0, Math.max(0, this.maxSelected() - current.length)),
          ]
        : current.filter((row) => !ids.has(this.track(0, row))),
    );
  }
  protected choose(row: T) {
    if (this.blocked(row)) return;
    if (this.multi()) {
      const key = this.track(0, row);
      this.selected.update((items) =>
        this.chosen(row) ? items.filter((item) => this.track(0, item) !== key) : [...items, row],
      );
    } else if (this.selectionMode() === 'single') this.selected.set([row]);
    this.activate.emit(row);
  }
  protected readonly firstVisibleSelection = computed(() =>
    this.keys().size ? this.processedData().findIndex((row) => this.chosen(row)) : -1,
  );
  scrollToFirstSelected() {
    const index = this.firstVisibleSelection();
    if (index >= 0) this.move(index, true);
  }
  protected navigate(event: KeyboardEvent) {
    if (event.target !== event.currentTarget) return;
    const index = this.focused();
    if (index < 0) return;
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      this.move(
        Math.max(
          0,
          Math.min(this.processedData().length - 1, index + (event.key === 'ArrowDown' ? 1 : -1)),
        ),
      );
    } else if (event.key === ' ' || event.key === 'Enter') this.choose(this.processedData()[index]);
    else return;
    event.preventDefault();
  }
  private move(index: number, jump = false) {
    this.focused.set(index);
    const viewport = this.viewport();
    if (!viewport) return;
    const offset = viewport.measureScrollOffset();
    const top = this.scroll.offset(index);
    const bottom = this.scroll.offset(index + 1);
    if (jump || top < offset) viewport.scrollToIndex(index);
    else if (bottom > offset + viewport.getViewportSize())
      viewport.scrollToOffset(bottom - viewport.getViewportSize());
  }
  constructor() {
    afterRenderEffect(() => this.scroll.onDataLengthChanged());
    afterRenderEffect((cleanup) => {
      if (!this.autoRows() || typeof ResizeObserver === 'undefined') return;
      const observer = new ResizeObserver((entries) => {
        this.scroll.measure(
          entries.map((entry) => ({
            index: Number(entry.target.getAttribute('data-row-index')),
            height: entry.borderBoxSize[0].blockSize,
          })),
        );
      });
      for (const row of this.bodyRows()) observer.observe(row.nativeElement, { box: 'border-box' });
      cleanup(() => observer.disconnect());
    });
    const destroy = inject(DestroyRef);
    afterNextRender(() => {
      const viewport = this.viewport();
      if (!viewport || typeof ResizeObserver === 'undefined') return;
      const body = viewport.elementRef.nativeElement;
      const observer = new ResizeObserver(() => {
        this.syncScroll(body);
        viewport.checkViewportSize();
      });
      observer.observe(body);
      destroy.onDestroy(() => observer.disconnect());
    });
  }
  protected syncScroll(body: HTMLElement) {
    const head = this.header().nativeElement;
    if (head.clientWidth !== body.clientWidth) head.style.width = body.clientWidth + 'px';
    head.scrollLeft = body.scrollLeft;
  }
  protected resize(field: string, cell: HTMLElement, delta: number) {
    const width = Math.max(64, cell.offsetWidth + delta);
    this.widths.update((current) => ({ ...current, [field]: width }));
  }
  protected endResize(event: CdkDragEnd, field: string, cell: HTMLElement) {
    event.source.reset();
    this.resize(field, cell, event.distance.x);
  }
}

export const VTK_TABLE = [
  VtkCell,
  VtkTableComponent,
  VtkTableColumnComponent,
  VtkTableColumnGroupComponent,
] as const;
