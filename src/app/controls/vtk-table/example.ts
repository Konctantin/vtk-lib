import { vtk } from '../../schema/vtk-schema';
import { FormField } from '@angular/forms/signals';
import { VtkInputComponent } from '../input';
import { VtkNumericComponent } from '../numeric';
import { VtkCheckboxComponent } from '../checkbox';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VTK_TABLE } from './vtk-table';

@Component({
  imports: [VTK_TABLE, FormField, VtkInputComponent, VtkNumericComponent, VtkCheckboxComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: ` <main class="container py-4">
    <h1>Таблица</h1>
    <p class="text-body-secondary">
      Нажмите на заголовок для сортировки. Потяните границу колонки, чтобы изменить ширину.
    </p>
    <section class="card card-body">
      <div class="d-flex align-items-center justify-content-between mb-3">
        <h2 class="h5 mb-0">Подразделения</h2>
        <span class="text-body-secondary" role="status"
          >Выбрано {{ selected().length }} из {{ rows.length }}</span
        >
      </div>
      <vtk-table label="Подразделения" [data]="rows" [(selected)]="selected">
        <vtk-table-column fieldName="id" header="Код" [width]="94" />
        <vtk-table-column-group header="Наименование">
          <vtk-table-column fieldName="name_short" header="Короткое" width="minmax(140px,1fr)" />
          <vtk-table-column fieldName="name" header="Полное" width="minmax(240px,2fr)" />
        </vtk-table-column-group>
      </vtk-table>
    </section>
    <section class="card card-body mt-4">
      <h2 class="h5">Редактирование в таблице</h2>
      <p class="text-body-secondary">
        Изменения сразу попадают в модель. Наименование обязательно, количество от 0 до 100.
      </p>
      <label class="form-check mb-3">
        <input
          #borders
          type="checkbox"
          class="form-check-input"
          [checked]="borderlessEditors()"
          (change)="borderlessEditors.set(borders.checked)"
        />
        Скрывать рамки полей без фокуса
      </label>
      <vtk-table
        #table
        [borderlessEditors]="borderlessEditors()"
        label="Редактирование подразделений"
        [(data)]="departments"
        [schema]="departmentSchema"
        selectionMode="none"
        maxHeight="360px"
      >
        <vtk-table-column fieldName="id" header="Код" [width]="80" />
        <vtk-table-column fieldName="name" header="Наименование" width="minmax(220px, 2fr)">
          <vtk-input
            *vtkCell="let row of table; let item = item"
            [ariaLabel]="'Наименование, код ' + item.id"
            [formField]="row.name"
          />
        </vtk-table-column>
        <vtk-table-column fieldName="count" header="Количество" width="minmax(170px, 1fr)">
          <vtk-numeric *vtkCell="let row of table" [decimals]="0" [formField]="row.count" />
        </vtk-table-column>
        <vtk-table-column fieldName="active" header="Активно" [width]="118">
          <vtk-checkbox *vtkCell="let row of table" [formField]="row.active" />
        </vtk-table-column>
      </vtk-table>
      <div class="mt-3 d-flex align-items-center gap-2">
        <button
          type="button"
          class="btn btn-outline-dark"
          (click)="table.rowForm()?.().reset(initial)"
        >
          Сбросить
        </button>
        @if (table.rowForm()?.().invalid()) {
          <span class="text-danger" role="status">Исправьте ошибки в таблице</span>
        }
      </div>
    </section>
  </main>`,
})
export class TableExample {
  readonly borderlessEditors = signal(true);
  readonly rows = Array.from({ length: 1000 }, (_, i) => {
    const id = i + 1;
    const [code, title] = [
      ['ПЧ', 'Дистанция пути'],
      ['ТЧ', 'Локомотивное депо'],
      ['ШЧ', 'Дистанция сигнализации и связи'],
    ][i % 3];
    return { id, name_short: code + '-' + id, name: title + ' № ' + id };
  });
  readonly departmentSchema = vtk.object({
    id: vtk.number().required(),
    name: vtk.string(60).required('Укажите наименование'),
    count: vtk.number().min(0, 'Минимум 0').max(100, 'Максимум 100'),
    active: vtk.bool(),
  });
  readonly initial = this.rows
    .slice(0, 100)
    .map(({ id, name }) => ({ id, name, count: id, active: id % 2 === 1 }));
  readonly departments = signal<readonly vtk.infer<typeof this.departmentSchema>[]>(this.initial);
  readonly selected = signal<typeof this.rows>([]);
}
