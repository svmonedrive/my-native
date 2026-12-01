import { InjectionToken, Provider } from '@angular/core';

/** What the confirmation dialog asks. */
export interface ConfirmOptions {
  readonly title: string;
  readonly message: string;
  /** Label of the confirm button. Default: "Confirm". */
  readonly confirmText?: string;
  /** Label of the cancel button. Default: "Cancel". */
  readonly cancelText?: string;
  /** Destructive action (delete, discard): the confirm button is red. */
  readonly danger?: boolean;
}

/** Data the dialog component receives: the options plus the ids it must put on its title and message. */
export interface ConfirmDialogData extends ConfirmOptions {
  readonly titleId: string;
  readonly messageId: string;
}

/** App-wide defaults for every confirmation dialog. */
export interface ConfirmDialogConfig {
  /** Extra overlay panel class(es), e.g. the app's own dialog panel class (resize, drag cursor). */
  readonly panelClass?: string | string[];
  /** Default: 26rem (never wider than 95vw). */
  readonly width?: string;
}

export const CONFIRM_DIALOG_CONFIG = new InjectionToken<ConfirmDialogConfig>('CONFIRM_DIALOG_CONFIG');

/** `providers: [provideConfirmDialog({ panelClass: 'app-dialog-panel' })]` in app.config.ts. */
export function provideConfirmDialog(config: ConfirmDialogConfig): Provider {
  return { provide: CONFIRM_DIALOG_CONFIG, useValue: config };
}
