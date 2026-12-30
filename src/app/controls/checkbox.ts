import { ChangeDetectionStrategy, Component, model } from '@angular/core';
import { BaseControl, VtkFieldComponent } from './base-control';

@Component({
  selector: 'vtk-checkbox',
  imports: [VtkFieldComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <vtk-field [control]="this" [checkbox]="true">
      <input
        #control
        type="checkbox"
        class="form-check-input mt-0 flex-shrink-0"
        [id]="id"
        [attr.aria-label]="accessibleName() || null"
        [checked]="value()"
        (change)="value.set(control.checked)"
        (blur)="touch.emit()"
        [disabled]="disabled() || readonly()"
        [required]="required()"
        [class.is-invalid]="!!error()"
        [attr.aria-invalid]="!!error()"
        [attr.aria-describedby]="describedBy()"
      />
    </vtk-field>
  `,
})
export class VtkCheckboxComponent extends BaseControl<boolean> {
  readonly value = model(false);
}
