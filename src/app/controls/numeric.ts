import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { ParseResult, transformedValue } from '@angular/forms/signals';
import { BaseControl, VtkFieldComponent } from './base-control';

@Component({
  selector: 'vtk-numeric',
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
        [attr.inputmode]="decimals() === 0 ? 'numeric' : 'decimal'"
        (input)="enter(control)"
        (blur)="finish()"
        [disabled]="disabled()"
        [readOnly]="readonly()"
        [required]="required()"
        [class.is-invalid]="!!error()"
        [attr.aria-invalid]="!!error()"
        [attr.aria-describedby]="describedBy()"
      />
    </vtk-field>
  `,
})
export class VtkNumericComponent extends BaseControl<number | null> {
  readonly value = model<number | null>(null);
  readonly decimals = input(2);
  readonly minValue = input<number>();
  readonly maxValue = input<number>();
  readonly max = input<number>();

  protected enter(control: HTMLInputElement) {
    const limit = Math.min(this.max() ?? Infinity, this.maxValue() ?? Infinity);
    const text = control.value;
    if (text && Number(text.replace(',', '.')) > limit) {
      control.value = this.raw();
      return;
    }
    this.raw.set(text);
  }
  protected readonly raw = transformedValue<number | null, string>(this.value, {
    parse: (text) => this.parse(text),
    format: (value) => this.format(value),
  });
  protected override parseError() {
    return this.raw.parseErrors()[0]?.message;
  }
  private format(value: number | null) {
    return value === null ? '' : value.toFixed(this.precision()).replace('.', ',');
  }
  private precision() {
    return Math.min(100, Math.max(0, Math.trunc(this.decimals())));
  }
  private parse(text: string): ParseResult<number | null> {
    const normalized = text.trim().replace(',', '.');
    if (!normalized) return { value: null };
    const value = Number(normalized);
    if (!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)$/.test(normalized) || !Number.isFinite(value))
      return { error: { kind: 'parse', message: 'Введите число' } };
    if (
      (normalized.split('.')[1]?.length ?? 0) > this.precision() ||
      (this.precision() === 0 && normalized.includes('.'))
    )
      return {
        error: {
          kind: 'precision',
          message: this.precision()
            ? 'Знаков после запятой не более ' + this.precision()
            : 'Введите целое число',
        },
      };
    const min = this.minValue(),
      max = this.maxValue();
    if (min !== undefined && value < min)
      return { error: { kind: 'min', message: 'Минимальное значение — ' + min } };
    if (max !== undefined && value > max)
      return { error: { kind: 'max', message: 'Максимальное значение — ' + max } };
    return { value };
  }
  protected finish() {
    if (!this.parseError()) this.raw.set(this.format(this.value()));
    this.touch.emit();
  }
}
