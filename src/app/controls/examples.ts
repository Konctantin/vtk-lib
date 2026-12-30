import { SelectExamples } from './select-examples';
import { JsonPipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { form, FormField, max, maxLength, required } from '@angular/forms/signals';
import {
  type ControlSize,
  VtkCheckboxComponent,
  VtkInputComponent,
  VtkNumericComponent,
  VtkDateComponent,
  VtkSelectComponent,
} from './index';

@Component({
  imports: [
    JsonPipe,
    SelectExamples,
    FormField,
    VtkCheckboxComponent,
    VtkInputComponent,
    VtkNumericComponent,
    VtkDateComponent,
    VtkSelectComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './examples.html',
})
export class ControlsExample {
  readonly sizes = ['sm', 'md', 'lg'] as const;
  readonly size = signal<ControlSize>('sm');
  readonly options = [
    { id: 1, name: 'Первый' },
    { id: 2, name: 'Второй' },
  ];
  readonly categories = [
    { id: 1, name: 'Транспорт' },
    { id: 2, name: 'Строительство' },
    { id: 3, name: 'Связь' },
  ];
  readonly data = signal<{
    name: string;
    categories: number[];
    type: number | null;
    description: string | number | null;
    amount: number | null;
    date: string | null;
    time: string | null;
    confirmed: boolean;
  }>({
    name: '',
    type: null,
    categories: [1, 2],
    description: null,
    amount: null,
    date: '2026-12-30T14:05:09',
    time: null,
    confirmed: false,
  });
  readonly initial = this.data();
  readonly fields = form(this.data, (p) => {
    maxLength(p.name, 30);
    max(p.amount, 100);
    required(p.name, { message: 'Укажите название' });
    required(p.confirmed, { message: 'Подтвердите выбор' });
  });
}
