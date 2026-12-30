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

export type ControlSize = 'sm' | 'md' | 'lg';

let nextId = 0;

@Directive({ host: { class: 'd-block' } })
export abstract class BaseControl<T> implements FormValueControl<T> {
  abstract readonly value: ModelSignal<T>;
  readonly label = input.required<string>();
  readonly size = input<ControlSize>('sm');
  readonly labelClass = input('');
  readonly icon = input('');
  readonly iconClass = input('');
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
    <div [class.small]="field.size() === 'sm'" [class.fs-5]="field.size() === 'lg'">
      @if (!checkbox()) {
        <label class="form-label d-block" [for]="field.id" [class]="field.labelClass()">{{
          field.label()
        }}</label>
      }
      <div
        [class]="checkbox() ? 'd-flex align-items-center gap-2' : 'input-group'"
        [class.input-group-sm]="!checkbox() && field.size() === 'sm'"
        [class.input-group-lg]="!checkbox() && field.size() === 'lg'"
      >
        @if (field.icon(); as icon) {
          <span [class.input-group-text]="!checkbox()" aria-hidden="true">
            <i class="bi" [class]="icon + ' ' + field.iconClass()"></i>
          </span>
        }
        <ng-content />
        @if (checkbox()) {
          <label class="form-check-label" [for]="field.id" [class]="field.labelClass()">{{
            field.label()
          }}</label>
        }
      </div>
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
