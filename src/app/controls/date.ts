import { Dialog } from '@angular/cdk/dialog';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  inject,
  input,
  model,
  DestroyRef,
} from '@angular/core';
import { transformedValue } from '@angular/forms/signals';
import { BaseControl, VtkFieldComponent } from './base-control';
import { VtkCalendarComponent } from './calendar';
import { DEFAULT_STORAGE_MASK, formatDateMask, maskDigits, parseDateMask } from './date-mask';

@Component({
  selector: 'vtk-date',
  imports: [VtkFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vtk-field [control]="this">
      <input
        #control
        class="form-control"
        [id]="id"
        [attr.aria-label]="accessibleName() || null"
        [value]="raw()"
        inputmode="numeric"
        [placeholder]="displayMask()"
        (input)="enter(control)"
        (blur)="touch.emit()"
        [disabled]="disabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [class.is-invalid]="!!error()"
        [attr.aria-invalid]="!!error()"
        [attr.aria-describedby]="describedBy()"
      />
      <button
        type="button"
        class="btn btn-outline-dark"
        aria-haspopup="dialog"
        [disabled]="disabled() || readonly()"
        [attr.aria-label]="'Открыть календарь, ' + accessibleName()"
        (click)="open()"
      >
        <i class="bi bi-calendar3 d-sm-none" aria-hidden="true"></i>
        <span class="d-none d-sm-inline">Календарь</span>
      </button>
    </vtk-field>
  `,
})
export class VtkDateComponent extends BaseControl<string | null> {
  readonly value = model<string | null>(null);
  readonly displayMask = input('dd.MM.yyyy');
  readonly storageMask = input(DEFAULT_STORAGE_MASK);
  readonly useTimezone = input(false);
  private readonly dialog = inject(Dialog);
  private readonly destroyRef = inject(DestroyRef);
  private read(value: string | null) {
    return value ? parseDateMask(value, this.storageMask(), undefined, this.useTimezone()) : null;
  }
  private readonly date = computed(() => this.read(this.value()));
  protected readonly raw = transformedValue<string | null, string>(this.value, {
    format: (value) => {
      const date = this.read(value);
      return date ? formatDateMask(date, this.displayMask()) : (value ?? '');
    },
    parse: (text) => {
      if (!text) return { value: null };
      const date = parseDateMask(text, this.displayMask(), this.date() ?? undefined);
      if (!date)
        return {
          error: {
            kind: 'date',
            message: 'Введите корректную дату в формате ' + this.displayMask(),
          },
        };
      return {
        value:
          formatDateMask(date, this.storageMask(), this.useTimezone()) +
          (this.useTimezone() ? 'Z' : ''),
      };
    },
  });
  protected override parseError() {
    return this.raw.parseErrors()[0]?.message;
  }
  protected enter(control: HTMLInputElement) {
    const original = control.value;
    const position = control.selectionStart ?? original.length;
    const masked = maskDigits(original, this.displayMask());
    if (masked !== original) {
      const caret = maskDigits(original.slice(0, position), this.displayMask()).length;
      control.value = masked;
      control.setSelectionRange(caret, caret);
    }
    this.raw.set(masked);
  }
  protected open() {
    const ref = this.dialog.open<Date, Date | null, VtkCalendarComponent>(VtkCalendarComponent, {
      data: this.date(),
      width: '23rem',
      maxWidth: '96vw',
      ariaLabel: this.accessibleName(),
      autoFocus: 'button[tabindex="0"]',
    });
    const unregister = this.destroyRef.onDestroy(() => ref.close());
    ref.closed.subscribe((day) => {
      unregister();
      if (day && !this.readonly() && !this.disabled()) {
        const time = this.date();
        day.setHours(time?.getHours() ?? 0, time?.getMinutes() ?? 0, time?.getSeconds() ?? 0, 0);
        this.raw.set(formatDateMask(day, this.displayMask()));
        this.touch.emit();
      }
    });
  }
}
