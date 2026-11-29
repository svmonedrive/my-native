import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';

/**
 * Opens a dialog with the standard options for this app. Same approach as cui-scribe: the dialog is
 * dragged by its header (cdkDrag on the dialog root, cdkDragRootElement=".app-dialog-panel" in each
 * template) and resized with plain CSS (`resize: both` on `.app-dialog-panel` in styles.scss).
 * No JavaScript repositioning: every new dialog opens centered.
 */
export function openDialog<R = unknown, C = unknown>(
  dialog: Dialog,
  component: ComponentType<C>,
  width: string,
  data?: unknown,
): DialogRef<R, C> {
  return dialog.open<R, unknown, C>(component, {
    panelClass: 'app-dialog-panel',
    width,
    minWidth: '20rem',
    maxWidth: '95vw',
    maxHeight: '95vh',
    autoFocus: 'input, select, textarea',
    data,
  });
}
