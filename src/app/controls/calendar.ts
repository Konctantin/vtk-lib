import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  computed,
  inject,
  signal,
  viewChildren,
} from '@angular/core';
import { formatDateMask } from './date-mask';

@Component({
  selector: 'vtk-calendar',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="card card-body overflow-auto" style="max-height:92dvh">
      <div class="d-flex align-items-center justify-content-between mb-2">
        <button
          type="button"
          class="btn btn-outline-dark"
          aria-label="Предыдущий месяц"
          (click)="shift(-1)"
        >
          ‹
        </button>
        <h2 class="h6 m-0" aria-live="polite">{{ monthTitle() }}</h2>
        <button
          type="button"
          class="btn btn-outline-dark"
          aria-label="Следующий месяц"
          (click)="shift(1)"
        >
          ›
        </button>
      </div>
      <div class="d-grid gap-1 text-center" style="grid-template-columns: repeat(7,minmax(0,1fr))">
        @for (day of weekdays; track day) {
          <span class="small" aria-hidden="true">{{ day }}</span>
        }
        @for (day of days(); track $index) {
          @if (day) {
            <button
              type="button"
              #cell
              class="btn px-0"
              [class.btn-primary]="day.selected"
              [class.btn-outline-dark]="!day.selected"
              [attr.aria-label]="day.label"
              [attr.aria-pressed]="day.selected"
              [attr.tabindex]="day.number === cursor().getDate() ? 0 : -1"
              (click)="dialog.close(day.date)"
            >
              {{ day.number }}
            </button>
          } @else {
            <span></span>
          }
        }
      </div>
      <div class="d-flex justify-content-between mt-3">
        <button type="button" class="btn btn-link" (click)="today()">Сегодня</button>
        <button type="button" class="btn btn-outline-dark" (click)="dialog.close()">Отмена</button>
      </div>
    </section>
  `,
})
export class VtkCalendarComponent {
  readonly dialog = inject<DialogRef<Date>>(DialogRef);
  private readonly initial = inject<Date | null>(DIALOG_DATA);
  readonly cursor = signal(this.initial ?? new Date());
  readonly weekdays = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
  readonly monthTitle = computed(() =>
    this.cursor().toLocaleDateString('ru-RU', { month: 'long', year: 'numeric' }),
  );
  readonly days = computed(() => {
    const date = this.cursor();
    const first = new Date(date);
    first.setDate(1);
    const skip = (first.getDay() + 6) % 7;
    const last = new Date(first);
    last.setMonth(first.getMonth() + 1, 0);
    return Array.from({ length: skip + last.getDate() }, (_, index) => {
      if (index < skip) return null;
      const day = new Date(first);
      day.setDate(index - skip + 1);
      const label = formatDateMask(day, 'dd.MM.yyyy');
      return {
        date: day,
        number: day.getDate(),
        label: day.toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' }),
        selected: !!this.initial && label === formatDateMask(this.initial, 'dd.MM.yyyy'),
      };
    });
  });
  private readonly cells = viewChildren<ElementRef<HTMLButtonElement>>('cell');
  constructor() {
    this.dialog.keydownEvents.subscribe((event) => {
      if (!this.cells().some((cell) => cell.nativeElement === event.target)) return;
      const delta: Record<string, number> = {
        ArrowLeft: -1,
        ArrowRight: 1,
        ArrowUp: -7,
        ArrowDown: 7,
      };
      if (event.key === 'PageUp' || event.key === 'PageDown')
        this.shift(event.key === 'PageUp' ? -1 : 1);
      else if (delta[event.key]) {
        const day = new Date(this.cursor());
        day.setDate(day.getDate() + delta[event.key]);
        this.cursor.set(day);
      } else return;
      event.preventDefault();
      requestAnimationFrame(() => this.cells()[this.cursor().getDate() - 1]?.nativeElement.focus());
    });
  }
  shift(months: number) {
    const next = new Date(this.cursor());
    next.setMonth(next.getMonth() + months + 1, 0);
    next.setDate(Math.min(next.getDate(), this.cursor().getDate()));
    this.cursor.set(next);
  }
  today() {
    this.dialog.close(new Date());
  }
}
