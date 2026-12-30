import { DIALOG_DATA, Dialog, DialogRef } from '@angular/cdk/dialog';
import { NgComponentOutlet } from '@angular/common';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  ElementRef,
  viewChild,
  inject,
  input,
  signal,
} from '@angular/core';
import { Catalog, CatalogItem } from './catalog';
import { EditData } from './edit';
import { CatalogTable } from './table';

@Component({
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <section class="card card-body">
    <h2 class="h5">Удалить запись?</h2>
    <p class="text-break">{{ data.row.name }} ({{ data.row.id }})</p>
    @if (error()) {
      <p class="text-danger" role="alert">Не удалось удалить запись</p>
    }
    <div class="d-flex justify-content-end gap-2">
      <button
        class="btn btn-outline-dark"
        [disabled]="data.catalog.busy()"
        (click)="dialog.close()"
      >
        Отмена
      </button>
      <button class="btn btn-danger" [disabled]="data.catalog.busy()" (click)="remove()">
        Удалить
      </button>
    </div>
  </section>`,
})
class DeleteDialog<T extends CatalogItem> {
  readonly data = inject<Required<EditData<T>>>(DIALOG_DATA);
  readonly dialog = inject(DialogRef);
  readonly error = signal(false);
  async remove() {
    this.dialog.disableClose = true;
    try {
      await this.data.catalog.remove(this.data.row);
      this.dialog.close(true);
    } catch {
      this.dialog.disableClose = false;
      this.error.set(true);
    }
  }
}

@Directive()
export abstract class BaseCatalogListComponent<T extends CatalogItem> {
  readonly catalog = input.required<Catalog<T>>();
  private readonly dialog = inject(Dialog);
  private readonly addButton = viewChild<ElementRef<HTMLButtonElement>>('addButton');
  private readonly restoreFocus = (changed: unknown) => {
    if (changed) this.addButton()?.nativeElement.focus();
  };

  edit(row?: T) {
    const catalog = this.catalog();
    this.dialog
      .open(catalog.config.editComponent, {
        data: { catalog, row } satisfies EditData<T>,
        width: '34rem',
        maxWidth: '95vw',
        ariaLabel: row ? 'Редактирование записи' : 'Новая запись',
      })
      .closed.subscribe(this.restoreFocus);
  }

  remove(row: T) {
    this.dialog
      .open(DeleteDialog, {
        data: { catalog: this.catalog(), row },
        width: '26rem',
        maxWidth: '95vw',
        ariaLabel: 'Удаление записи',
      })
      .closed.subscribe(this.restoreFocus);
  }
}

@Component({
  selector: 'vtk-catalog-list',
  imports: [CatalogTable, NgComponentOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (catalog().config.listComponent; as custom) {
      <ng-container *ngComponentOutlet="custom; inputs: { catalog: catalog() }" />
    } @else {
      <section class="card">
        <div class="card-header bg-body p-3 d-flex justify-content-between align-items-center">
          <h2 class="h4 mb-0">{{ catalog().config.title }}</h2>
          <button #addButton type="button" class="btn btn-primary" (click)="edit()">
            Добавить
          </button>
        </div>
        <div class="card-body">
          <vtk-catalog-table
            [catalog]="catalog()"
            (activate)="edit($event)"
            (remove)="remove($event)"
          />
        </div>
      </section>
    }
  `,
})
export class VtkCatalogListComponent<T extends CatalogItem> extends BaseCatalogListComponent<T> {}
