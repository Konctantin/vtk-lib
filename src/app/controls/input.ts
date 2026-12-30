import { ChangeDetectionStrategy, Component, input, model } from '@angular/core';
import { BaseControl, VtkFieldComponent } from './base-control';

@Component({
  selector: 'vtk-input',
  imports: [VtkFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vtk-field [control]="this">
      <input
        #control
        class="form-control"
        [id]="id"
        [attr.aria-label]="accessibleName() || null"
        [value]="value()"
        [attr.maxlength]="maxLength() ?? null"
        (input)="enter(control)"
        (blur)="touch.emit()"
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
export class VtkInputComponent extends BaseControl<string> {
  readonly value = model('');
  readonly maxLength = input<number>();

  protected enter(control: HTMLInputElement) {
    const limit = this.maxLength();
    // Native maxlength handles typing, selection replacement and paste.
    // Some input methods can still dispatch an oversized value.
    if (limit !== undefined && control.value.length > limit) {
      control.value = control.value.slice(0, limit).replace(/[\uD800-\uDBFF]$/, '');
    }
    this.value.set(control.value);
  }
}
