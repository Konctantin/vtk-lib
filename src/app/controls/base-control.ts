import {
  ChangeDetectionStrategy,
  Component,
  computed,
  Directive,
  ElementRef,
  input,
  ModelSignal,
  output,
  viewChild,
} from '@angular/core';
import { FormValueControl, ValidationError } from '@angular/forms/signals';

let nextId = 0;

@Directive({ host: { class: 'd-block' } })
export abstract class BaseControl<T> implements FormValueControl<T> {
  abstract readonly value: ModelSignal<T>;
  readonly label = input.required<string>();
  readonly disabled = input(false);
  readonly readonly = input(false);
  readonly required = input(false);
  readonly touched = input(false);
  readonly dirty = input(false);
  readonly invalid = input(false);
  readonly pending = input(false);
  readonly errors = input<readonly ValidationError.WithOptionalFieldTree[]>([]);
  readonly touch = output<void>();
  readonly id = 'vtk-field-' + ++nextId;
  readonly statusId = this.id + '-status';
  readonly errorId = this.id + '-error';
  protected parseError(): string | undefined {
    return undefined;
  }
  readonly error = computed(() => {
    const local = this.parseError();
    if (local) return local;
    if (!this.dirty() && !this.touched()) return '';
    const error = this.errors()[0];
    if (error?.message) return error.message;
    if (error?.kind === 'required') return 'Заполните обязательное поле';
    return this.invalid() || error ? 'Проверьте значение' : '';
  });
  readonly describedBy = computed(() =>
    this.error() ? this.errorId : this.pending() ? this.statusId : null,
  );
  private readonly element = viewChild.required<ElementRef<HTMLElement>>('control');
  focus(options?: FocusOptions) {
    this.element().nativeElement.focus(options);
  }
}

@Component({
  selector: 'vtk-field',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @let field = control();
    <div [class.form-check]="checkbox()">
      <ng-content select="input[type=checkbox]" />
      <label [for]="field.id" [class]="checkbox() ? 'form-check-label' : 'form-label d-block'">{{
        field.label()
      }}</label>
      <ng-content />
    </div>
    <div role="status" [id]="field.statusId">
      @if (field.pending() && !field.error()) {
        <div class="form-text d-flex align-items-center gap-2">
          <span class="spinner-border spinner-border-sm" aria-hidden="true"></span>
          Идёт проверка…
        </div>
      }
    </div>
    @if (field.error()) {
      <div role="alert" class="invalid-feedback d-block" [id]="field.errorId">
        {{ field.error() }}
      </div>
    }
  `,
})
export class VtkFieldComponent<T> {
  readonly control = input.required<BaseControl<T>>();
  readonly checkbox = input(false);
}
