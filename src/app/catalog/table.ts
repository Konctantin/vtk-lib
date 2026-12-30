import {
  CdkFixedSizeVirtualScroll,
  CdkVirtualForOf,
  CdkVirtualScrollViewport,
} from '@angular/cdk/scrolling';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { Catalog, CatalogItem } from './catalog';

@Component({
  selector: 'vtk-catalog-table',
  imports: [CdkFixedSizeVirtualScroll, CdkVirtualScrollViewport, CdkVirtualForOf],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <input
      class="form-control mb-3"
      type="search"
      aria-label="Поиск по коду или наименованию"
      placeholder="Поиск по коду или наименованию"
      #search
      (input)="filter(search.value)"
    />
    @if (catalog()?.data.error()) {
      <div role="alert" class="alert alert-danger">
        Не удалось загрузить данные.
        <button class="btn btn-link" type="button" (click)="catalog()?.reload()">Повторить</button>
      </div>
    } @else if (catalog()?.data.isLoading()) {
      <p role="status">Загрузка…</p>
    } @else if (!rows().length) {
      <p role="status">{{ query() ? 'Ничего не найдено' : 'Нет записей' }}</p>
    } @else {
      <div
        role="table"
        [attr.aria-label]="catalog()?.config.title ?? label()"
        [attr.aria-rowcount]="rows().length + 1"
      >
        <div
          role="row"
          class="d-flex gap-2 px-2 py-2 text-body-secondary small border-bottom bg-body-tertiary"
        >
          <span role="columnheader" class="w-25">Код</span>
          <span role="columnheader" class="flex-grow-1">Наименование</span>
          @if (!selection()) {
            <span class="visually-hidden" role="columnheader">Действия</span>
          }
        </div>
        <cdk-virtual-scroll-viewport
          [itemSize]="48"
          [style.height]="height()"
          tabindex="0"
          role="rowgroup"
          aria-label="Записи"
        >
          <div
            *cdkVirtualFor="let row of rows(); index as i; trackBy: track"
            role="row"
            [attr.aria-rowindex]="i + 2"
            style="height:48px"
            class="d-flex align-items-center gap-2 px-2 border-bottom"
          >
            <span role="cell" class="w-25 flex-shrink-0 text-truncate" [title]="row.id">{{
              row.id
            }}</span>
            <div role="cell" class="flex-grow-1 overflow-hidden">
              <button
                type="button"
                class="btn text-start text-truncate w-100 px-1"
                [class.btn-primary]="selected()?.(row)"
                [class.btn-link]="!selected()?.(row)"
                [attr.aria-pressed]="selected()?.(row) ?? null"
                [title]="row.name"
                (click)="activate.emit(row)"
              >
                {{ row.name }}
              </button>
            </div>
            @if (!selection()) {
              <div role="cell">
                <button
                  type="button"
                  class="btn btn-outline-danger btn-sm"
                  (click)="remove.emit(row)"
                  [attr.aria-label]="'Удалить ' + row.name"
                >
                  Удалить
                </button>
              </div>
            }
          </div>
        </cdk-virtual-scroll-viewport>
      </div>
    }
  `,
})
export class CatalogTable<T extends CatalogItem> {
  readonly catalog = input<Catalog<T>>();
  readonly items = input<readonly T[]>([]);
  readonly label = input('Записи');
  readonly selected = input<(row: T) => boolean>();
  readonly selection = computed(() => !!this.selected());
  readonly activate = output<T>();
  readonly remove = output<T>();
  readonly query = signal('');
  readonly rows = computed(() => {
    const q = this.query().trim().toLowerCase();
    const rows = this.catalog()?.rows() ?? this.items();
    return q
      ? rows.filter(
          (row) => String(row.id).toLowerCase().includes(q) || row.name.toLowerCase().includes(q),
        )
      : rows;
  });
  readonly height = computed(
    () => 'min(' + 48 * this.rows().length + 'px, ' + (this.selection() ? '38' : '56') + 'dvh)',
  );
  private readonly viewport = viewChild(CdkVirtualScrollViewport);
  readonly track = (_: number, row: T) => row.id;

  filter(value: string) {
    this.query.set(value);
    this.viewport()?.scrollToIndex(0);
  }
}
