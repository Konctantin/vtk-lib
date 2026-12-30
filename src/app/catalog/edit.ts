import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  inject,
  input,
  signal,
} from '@angular/core';
import { SchemaPath, form } from '@angular/forms/signals';
import { Catalog, CatalogItem } from './catalog';

export interface EditData<T extends CatalogItem> {
  catalog: Catalog<T>;
  row?: T;
}

@Directive()
export abstract class BaseCatalogEditComponent<T extends CatalogItem> {
  readonly data = inject<EditData<T>>(DIALOG_DATA);
  readonly dialog = inject(DialogRef);
  readonly config = this.data.catalog.config;
  readonly error = signal('');
  readonly form = form(signal<T>(this.data.row ?? this.config.create()), (path) => {
    this.config.schema.apply(path as SchemaPath<T> & typeof path);
    this.config.onApplyValidators?.(path, this.data.catalog, this.data.row);
  });

  async save(event: Event) {
    event.preventDefault();
    const state = this.form();
    state.markAsTouched();
    if (!state.valid() || this.data.catalog.busy()) {
      state.errorSummary()[0]?.fieldTree().focusBoundControl();
      return;
    }
    this.dialog.disableClose = true;
    try {
      await this.data.catalog.save(state.value(), this.data.row);
      this.dialog.close(true);
    } catch (err) {
      this.error.set(
        err instanceof Error && err.name === 'Error' ? err.message : 'Не удалось сохранить запись',
      );
      this.dialog.disableClose = false;
    }
  }
}

@Component({
  selector: 'vtk-catalog-edit',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let e = editor();
    <form class="card" novalidate (submit)="e.save($event)">
      <h2 class="card-header h5 p-3">
        {{ e.data.row ? 'Редактирование' : 'Новая запись' }} · {{ e.config.title }}
      </h2>
      <fieldset
        class="card-body overflow-auto"
        style="max-height: 60dvh"
        [disabled]="e.data.catalog.busy()"
      >
        <ng-content />
        @for (error of e.form().errors(); track $index) {
          @if (e.form().touched()) {
            <p role="alert" class="text-danger">{{ error.message }}</p>
          }
        }
        @if (e.error()) {
          <div role="alert" class="text-danger">{{ e.error() }}</div>
        }
      </fieldset>
      <footer class="card-footer d-flex justify-content-end gap-2 p-3">
        <button
          type="button"
          class="btn btn-outline-dark"
          [disabled]="e.data.catalog.busy()"
          (click)="e.dialog.close()"
        >
          Отмена
        </button>
        <button class="btn btn-primary" [disabled]="e.data.catalog.busy() || e.form().pending()">
          Сохранить
        </button>
      </footer>
    </form>
  `,
})
export class VtkCatalogEditComponent<T extends CatalogItem> {
  readonly editor = input.required<BaseCatalogEditComponent<T>>();
}
