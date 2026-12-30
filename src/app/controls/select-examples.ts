import { ChangeDetectionStrategy, Component, input, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { form, FormField } from '@angular/forms/signals';
import { VtkSelectComponent } from './select';
import type { ControlSize } from './base-control';

const services = [
  { id: 'rail', name: 'Железная дорога', icon: 'bi-train-front' },
  { id: 'bus', name: 'Автобус', icon: 'bi-bus-front' },
  { id: 'air', name: 'Авиация', icon: 'bi-airplane' },
  { id: 'water', name: 'Водный транспорт', icon: 'bi-water' },
  { id: 'bike', name: 'Велосипед', icon: 'bi-bicycle' },
  { id: 'car', name: 'Автомобиль', icon: 'bi-car-front' },
  { id: 'walk', name: 'Пешком', icon: 'bi-person-walking' },
  { id: 'metro', name: 'Метро', icon: 'bi-train-subway' },
];

@Component({
  selector: 'vtk-select-examples',
  imports: [VtkSelectComponent, FormField, JsonPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './select-examples.html',
})
export class SelectExamples {
  readonly size = input.required<ControlSize>();
  readonly services = services;
  readonly stations = Array.from({ length: 5000 }, (_, index) => {
    const region = ['Северный', 'Южный', 'Уральский', 'Восточный', 'Центральный'][index % 5];
    return {
      id: index + 1,
      name: 'Станция № ' + (index + 1),
      region,
      icon: index % 2 ? 'bi-geo-alt' : 'bi-train-front',
    };
  });
  readonly data = signal({
    routes: 'rail;bus;air;water;bike',
    stations: [1, 202, 3500],
    destination: 5000 as number | null,
    notes: 'rail|Экспресс',
    comment: 'Доставка до станции назначения с пересадкой на междугородний автобус.' as
      string | null,
    service: 'metro' as string | null,
  });
  readonly fields = form(this.data);
  readonly initial = this.data();
}
