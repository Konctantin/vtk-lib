import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  Directive,
  inject,
  input,
  signal,
} from '@angular/core';
import { z } from 'zod';
import {
  SchemaPath,
  form,
  MAX,
  MAX_NUMBER,
  metadata,
  MAX_LENGTH,
  validateStandardSchema,
} from '@angular/forms/signals';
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
    validateStandardSchema(path as SchemaPath<T> & typeof path, this.config.schema);
    // Standard Schema validates values but does not expose field limits to FormField.
    const schema = this.config.schema;
    if (schema instanceof z.ZodObject) {
      for (const [key, definition] of Object.entries(schema.shape)) {
        let field = definition;
        while (field instanceof z.ZodNullable || field instanceof z.ZodOptional)
          field = field.unwrap();
        const child = path[key as keyof typeof path];
        if (field instanceof z.ZodString && field.maxLength !== null) {
          const limit = field.maxLength;
          metadata(child as SchemaPath<string>, MAX_LENGTH, () => limit);
        }
        if (field instanceof z.ZodNumber && field.maxValue !== null) {
          const limit = field.maxValue;
          const numeric = child as SchemaPath<number>;
          metadata(numeric, MAX_NUMBER, () => limit);
          metadata(numeric, MAX, () => MAX_NUMBER);
        }
      }
    }
    this.config.onApplyValidators?.(path);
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
