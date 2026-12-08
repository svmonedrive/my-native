import { Dialog, DialogRef } from '@angular/cdk/dialog';
import { Component, Injector, inject, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { GithubTokenService } from '../../services/github-token';

/**
 * GitHub token dialog (⋮ menu → Token), like the admin app's: ✕ / Cancel close it, "Save token" keeps the typed
 * token on this device, "Remove token" (only when one is saved) deletes it. Closes with true when the token
 * changed (saved or removed), so the item list can be loaded again with it.
 */
@Component({
  selector: 'app-token-dialog',
  host: { class: 'small-dialog' },
  imports: [FormField],
  templateUrl: './token-dialog.component.html',
  styleUrl: './token-dialog.component.scss',
})
export class TokenDialogComponent {
  private readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly github = inject(GithubTokenService);

  protected readonly tokenForm = form(signal({ token: '' }));

  protected save() {
    const token = this.tokenForm.token().value().trim();
    if (!token) return;
    this.github.setToken(token);
    this.ref.close(true);
  }

  protected remove() {
    this.github.setToken('');
    this.ref.close(true);
  }

  protected cancel() {
    this.ref.close(false);
  }
}

/**
 * Opens the token dialog, centred, the token box focused. Takes the caller's injector, not the Dialog service, so
 * the caller can load this file lazily without the CDK dialog code in its own bundle.
 */
export function openTokenDialog(injector: Injector): DialogRef<boolean, TokenDialogComponent> {
  return injector.get(Dialog).open<boolean, unknown, TokenDialogComponent>(TokenDialogComponent, {
    width: '26rem',
    maxWidth: '95vw',
    ariaLabelledBy: 'token-dialog-title',
    autoFocus: 'input',
  });
}
