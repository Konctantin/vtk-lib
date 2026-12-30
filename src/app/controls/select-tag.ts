import { CdkConnectedOverlay, CdkOverlayOrigin } from '@angular/cdk/overlay';
import { ChangeDetectionStrategy, Component, input, output, signal } from '@angular/core';

@Component({
  selector: 'vtk-select-tag',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [CdkConnectedOverlay, CdkOverlayOrigin],
  host: {
    class:
      'd-inline-flex flex-shrink-0 align-items-center gap-1 rounded bg-primary-subtle text-primary-emphasis ps-2 pe-1',
    '(mouseenter)': 'visible.set(true)',
    '(mouseleave)': 'visible.set(false)',
    '(focusin)': 'visible.set(true)',
    '(focusout)': 'visible.set(false)',
    '(keydown.escape)': 'visible.set(false)',
  },
  styles: ':host{max-width:100%; min-width:0}',
  template: `
    @if (icon()) {
      <i class="bi flex-shrink-0" [class]="icon()" aria-hidden="true"></i>
    }
    <span
      [class.text-truncate]="!multiline()"
      [class.text-break]="multiline()"
      [style.white-space]="multiline() ? 'pre-wrap' : null"
      cdkOverlayOrigin
      #origin="cdkOverlayOrigin"
      >{{ text() }}</span
    >
    <button
      type="button"
      class="btn p-0 border-0 text-reset"
      style="width:24px;min-height:24px"
      [attr.aria-label]="'Удалить ' + text()"
      [attr.aria-description]="tooltip()"
      [disabled]="disabled()"
      (click)="remove.emit()"
    >
      <i class="bi bi-x-lg small" aria-hidden="true"></i>
    </button>
    <ng-template
      cdkConnectedOverlay
      [cdkConnectedOverlayOrigin]="origin"
      [cdkConnectedOverlayOpen]="visible() && !!tooltip()"
      [cdkConnectedOverlayPush]="true"
      [cdkConnectedOverlayViewportMargin]="8"
      (detach)="visible.set(false)"
    >
      <div
        role="tooltip"
        class="bg-body text-body border shadow-sm rounded px-2 py-1 small text-break"
        style="max-width:min(24rem,90vw)"
      >
        {{ tooltip() }}
      </div>
    </ng-template>
  `,
})
export class SelectTag {
  readonly text = input.required<string>();
  readonly icon = input<string>();
  readonly multiline = input(false);
  readonly tooltip = input.required<string>();
  readonly disabled = input(false);
  readonly remove = output<void>();
  protected readonly visible = signal(false);
}
