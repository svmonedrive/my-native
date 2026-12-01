import { Dialog } from '@angular/cdk/dialog';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { CONFIRM_DIALOG_CONFIG, ConfirmDialogData, ConfirmOptions } from './confirm-dialog';
import { ConfirmDialogComponent } from './confirm-dialog.component';

let nextId = 0;

/**
 * Replacement for `window.confirm()` before an action that cannot be undone:
 *
 * ```ts
 * if (await this.confirmDialog.confirm({
 *   title: 'Delete item', message: 'This cannot be undone.', confirmText: 'Delete', danger: true,
 * })) { ...delete... }
 * ```
 * Resolves `true` only when the user presses the confirm button.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmDialogService {
  private readonly dialog = inject(Dialog);
  private readonly config = inject(CONFIRM_DIALOG_CONFIG, { optional: true }) ?? {};

  async confirm(options: ConfirmOptions): Promise<boolean> {
    const id = `lib-confirm-${nextId++}`;
    const data: ConfirmDialogData = { ...options, titleId: `${id}-title`, messageId: `${id}-message` };
    const extra = this.config.panelClass ?? [];

    const ref = this.dialog.open<boolean, ConfirmDialogData, ConfirmDialogComponent>(ConfirmDialogComponent, {
      data,
      panelClass: ['lib-confirm-dialog-panel', ...(Array.isArray(extra) ? extra : [extra])],
      width: this.config.width ?? '26rem',
      maxWidth: '95vw',
      role: 'alertdialog',
      ariaLabelledBy: data.titleId,
      ariaDescribedBy: data.messageId,
      // Start on Cancel: Enter right after opening must not run the action.
      autoFocus: '[data-confirm-autofocus]',
    });
    return (await firstValueFrom(ref.closed)) === true;
  }
}
