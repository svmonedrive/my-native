import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { ComponentType } from '@angular/cdk/portal';

/**
 * Opens a dialog with the standard options for this app. Dialogs are draggable by their header
 * only (cdkDrag on `.head` in each dialog template) and resizable (`.app-dialog-panel` in styles.scss).
 *
 * The overlay centers the panel, so resizing a centered panel would also shift it. On the first
 * pointer press the panel is pinned to its current top-left corner so resizing only grows it to
 * the bottom-right. Nothing is remembered: every new dialog opens centered.
 */
export function openDialog<R = unknown, C = unknown>(
  dialog: Dialog,
  component: ComponentType<C>,
  width: string,
  data?: unknown,
): DialogRef<R, C> {
  const ref = dialog.open<R, unknown, C>(component, {
    panelClass: 'app-dialog-panel',
    width,
    minWidth: '20rem',
    maxWidth: '95vw',
    maxHeight: '95vh',
    data,
  });

  // Pin on the first pointer press, when the panel is fully laid out, so it still opens centered.
  const pane = ref.overlayRef.overlayElement;
  pane.addEventListener(
    'pointerdown',
    () => {
      const wrapper = pane.parentElement;
      if (!wrapper) return;
      const { left, top } = pane.getBoundingClientRect();
      pane.style.marginLeft = `${left}px`;
      pane.style.marginTop = `${top}px`;
      wrapper.classList.add('app-dialog-anchored');
    },
    { capture: true, once: true },
  );

  return ref;
}
