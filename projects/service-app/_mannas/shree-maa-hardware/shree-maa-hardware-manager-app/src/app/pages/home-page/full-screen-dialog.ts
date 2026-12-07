import { ComponentType } from '@angular/cdk/portal';
import { Dialog, DialogRef } from '@angular/cdk/dialog';

/** Open full-screen dialogs, bottom first. Each has its own history entry. */
const openDialogs: Pick<DialogRef, 'close'>[] = [];
/** history.back() calls made for dialogs closed with ← / Escape: their popstate must not close another one. */
let ownBacks = 0;
let listening = false;

/** Back pops the top dialog's history entry: close only that dialog, the ones under it stay open. */
function onPopState(): void {
  if (ownBacks > 0) {
    ownBacks--;
    return;
  }
  openDialogs.pop()?.close();
}

/**
 * Opens `component` full screen (phone/tablet), on top of any full-screen dialog already open. Adds a history
 * entry first: Back pops it and closes only this dialog. Closing with ← / Escape removes the entry again.
 * Not the CDK's closeOnNavigation: that closes every open dialog on any Back.
 * The component's host gets the `full-screen-dialog-page` class (styles.scss) for the header / body layout.
 */
export function openFullScreenDialog<C, D = unknown>(
  dialog: Dialog,
  component: ComponentType<C>,
  ariaLabelledBy: string,
  data?: D,
): DialogRef<unknown, C> {
  if (!listening) {
    window.addEventListener('popstate', onPopState);
    listening = true;
  }
  history.pushState(history.state, '');

  const ref = dialog.open<unknown, D, C>(component, {
    data,
    panelClass: 'full-screen-dialog',
    width: '100vw',
    height: '100dvh',
    maxWidth: '100vw',
    maxHeight: '100dvh',
    ariaLabelledBy,
    autoFocus: 'dialog',
    closeOnNavigation: false,
  });
  openDialogs.push(ref);

  ref.closed.subscribe(() => {
    const i = openDialogs.indexOf(ref);
    // Still listed: closed with ← / Escape, so its entry is still in the history; drop it.
    // Not listed: closed by Back (onPopState took it off), the entry is already gone.
    if (i >= 0) {
      openDialogs.splice(i, 1);
      ownBacks++;
      history.back();
    }
  });
  return ref;
}
