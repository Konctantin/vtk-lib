import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { VTK_TABLE } from './vtk-table';

@Component({
  imports: [VTK_TABLE],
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
  </main>`,
})
export class TableExample {
  readonly rows = Array.from({ length: 1000 }, (_, i) => {
    const id = i + 1;
    const [code, title] = [
      ['ПЧ', 'Дистанция пути'],
      ['ТЧ', 'Локомотивное депо'],
      ['ШЧ', 'Дистанция сигнализации и связи'],
    ][i % 3];
    return { id, name_short: code + '-' + id, name: title + ' № ' + id };
  });
  readonly selected = signal<typeof this.rows>([]);
}
