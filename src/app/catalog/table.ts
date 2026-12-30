import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { VTK_TABLE } from '../controls/vtk-table/vtk-table';
import { Catalog, CatalogItem } from './catalog';

@Component({
  selector: 'vtk-catalog-table',
  imports: [VTK_TABLE],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (catalog().data.error()) {
      <div role="alert" class="alert alert-danger">
        Не удалось загрузить данные.
        <button class="btn btn-link" type="button" (click)="catalog().reload()">Повторить</button>
      </div>
    } @else if (catalog().data.isLoading()) {
      <p role="status">Загрузка…</p>
    } @else {
      <vtk-table
        [label]="catalog().config.title"
        [data]="catalog().rows()"
        maxHeight="56dvh"
        selectionMode="none"
        actionField="name"
        (activate)="activate.emit($event)"
      >
        <vtk-table-column fieldName="id" header="Код" width="minmax(76px, 1fr)" />
        <vtk-table-column fieldName="name" header="Наименование" width="minmax(150px, 3fr)" />
        <vtk-table-column fieldName="_actions" header="Действия" [width]="100" align="center">
          <ng-template let-row>
            <button
              type="button"
              class="btn btn-outline-danger btn-sm"
              (click)="remove.emit(row)"
              [attr.aria-label]="'Удалить ' + row.name"
            >
              Удалить
            </button>
          </ng-template>
        </vtk-table-column>
      </vtk-table>
    }
  `,
})
export class CatalogTable<T extends CatalogItem> {
  readonly catalog = input.required<Catalog<T>>();
  readonly activate = output<T>();
  readonly remove = output<T>();
}
