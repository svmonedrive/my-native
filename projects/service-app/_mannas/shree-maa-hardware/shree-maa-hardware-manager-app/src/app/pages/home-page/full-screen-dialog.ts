import { ComponentType } from '@angular/cdk/portal';
import { Dialog, DialogRef } from '@angular/cdk/dialog';

/** Marks a full-screen dialog's extra history entry, so Back closes the dialog instead of leaving the page. */
const HISTORY_FLAG = 'fullScreenDialog';

/**
 * Opens `component` full screen (phone/tablet). Adds a history entry first: Back pops it, the CDK dialog closes
 * on that navigation (closeOnNavigation, default on). Closing with ← / Escape removes the entry again.
 * The component's host gets the `full-screen-dialog-page` class (styles.scss) for the header / body layout.
 */
export function openFullScreenDialog<C, D = unknown>(
  dialog: Dialog,
  component: ComponentType<C>,
  ariaLabelledBy: string,
  data?: D,
): DialogRef<unknown, C> {
  history.pushState({ ...history.state, [HISTORY_FLAG]: true }, '');

  const ref = dialog.open<unknown, D, C>(component, {
    data,
    panelClass: 'full-screen-dialog',
    width: '100vw',
    height: '100dvh',
    maxWidth: '100vw',
    maxHeight: '100dvh',
    ariaLabelledBy,
    autoFocus: 'dialog',
  });

  ref.closed.subscribe(() => {
    // Closed with ← / Escape: our entry is still on top, drop it. Closed by Back: it is already gone.
    if (history.state?.[HISTORY_FLAG]) history.back();
  });
  return ref;
}
