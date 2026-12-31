import { DIALOG_DATA } from '@angular/cdk/dialog';
import { ChangeDetectionStrategy, Component, inject, Injectable, signal } from '@angular/core';
import { rxResource } from '@angular/core/rxjs-interop';
import { map, timer } from 'rxjs';
import { form, FormField, required, validateAsync } from '@angular/forms/signals';
import { vtk, vtkMaxLength, vtkRequired } from './schema/vtk-schema';
import { Catalog, CatalogConfig } from './catalog/catalog';
import { BaseCatalogEditComponent, EditData, VtkCatalogEditComponent } from './catalog/edit';
import { VtkInputComponent } from './controls/input';
import { VtkCatalogListComponent } from './catalog/list';
import { VtkSelectComponent } from './controls/select';

export const roadSchema = vtk.object({
  id: vtk.string().trim().required('Укажите код'),
  name: vtk.string().trim().required('Укажите наименование'),
});
export type Road = vtk.infer<typeof roadSchema>;

@Component({
  selector: 'vtk-road-edit',
  imports: [VtkCatalogEditComponent, VtkInputComponent, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vtk-catalog-edit [editor]="this">
      <vtk-input class="mb-3" label="Код" [formField]="form.id" />
      <vtk-input label="Наименование" [formField]="form.name" />
    </vtk-catalog-edit>
  `,
})
export class VtkRoadEditComponent extends BaseCatalogEditComponent<Road> {}

function normalizeName(name: string) {
  return name.trim().toLocaleLowerCase('ru-RU');
}

export const ROAD_CATALOG_CONFIG: CatalogConfig<Road> = {
  title: 'Дороги',
  apiEndpoint: 'api/catalogs/road',
  schema: roadSchema,
  create: () => ({ id: '', name: '' }),
  editComponent: VtkRoadEditComponent,
  onApplyValidators: (form) => {
    const { catalog, row } = inject<EditData<Road>>(DIALOG_DATA);
    // valueOf(form) отражает правки, а для исключения записи нужен код до редактирования.
    const originalId = row?.id;
    vtkMaxLength(form.id, 10);
    vtkRequired(form.name);
    required(form.id);
    validateAsync(form.name, {
      params: ({ valueOf }) => normalizeName(valueOf(form).name),
      factory: (params) =>
        rxResource({
          params,
          // Имитация ответа API. При смене значения rxResource отменяет предыдущую проверку.
          stream: ({ params: name }) =>
            timer(500).pipe(
              map(() => {
                const rows = catalog.data.value();
                if (!rows) throw new Error('Справочник ещё не загружен');
                return rows.some(
                  (row) => row.id !== originalId && normalizeName(row.name) === name,
                );
              }),
            ),
        }),
      onSuccess: (taken) =>
        taken
          ? { kind: 'duplicateName', message: 'Дорога с таким наименованием уже существует' }
          : null,
      onError: () => ({
        kind: 'nameCheck',
        message: 'Не удалось проверить уникальность наименования',
      }),
    });
  },
  localSeed: [
    { id: 'М-1', name: 'Беларусь' },
    { id: 'М-2', name: 'Крым' },
    { id: 'М-3', name: 'Украина' },
    { id: 'М-4', name: 'Дон' },
    { id: 'М-5', name: 'Урал' },
    { id: 'М-7', name: 'Волга' },
    { id: 'М-8', name: 'Холмогоры' },
    { id: 'М-10', name: 'Россия' },
    { id: 'М-11', name: 'Нева' },
    { id: 'М-12', name: 'Восток' },
  ],
};

@Injectable({ providedIn: 'root' })
export class Catalogs {
  readonly roads = new Catalog(ROAD_CATALOG_CONFIG);
}

@Component({
  imports: [VtkCatalogListComponent, VtkSelectComponent, FormField],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="row g-4">
      <div class="col-lg-8"><vtk-catalog-list [catalog]="catalogs.roads" /></div>
      <div class="col-lg-4">
        <section class="card card-body gap-3">
          <h2 class="h5 mb-0">Выбор из справочника</h2>
          <vtk-select
            label="Дорога"
            [formField]="form.road_id"
            [items]="catalogs.roads"
            selectMode="dialog"
            [multiply]="false"
            valueField="id"
            displayField="name"
          />
          <vtk-select
            label="Несколько дорог"
            [formField]="form.road_ids"
            [items]="catalogs.roads"
            selectMode="dropdown"
            [multiply]="true"
          />
        </section>
      </div>
    </div>
  `,
})
export class RoadsPage {
  readonly catalogs = inject(Catalogs);
  readonly form = form(
    signal<{ road_id: string | null; road_ids: string[] }>({ road_id: null, road_ids: [] }),
  );
}
