import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';

import { ShopSettingsGetDirective, ShopSettingsGetPayload } from '../../../directives';
import { BusinessFdDialogData } from './business-fd';
import { BusinessFdReportComponent } from './business-fd-report';

/**
 * Business vs bank FD, opened from the dashboard: reads the shop capital (settings/shop.json, fresh) and hands it,
 * with the timelines the dashboard already loaded, to the report.
 */
@Component({
  selector: 'app-business-fd-dialog',
  imports: [CdkDrag, CdkDragHandle, ShopSettingsGetDirective, BusinessFdReportComponent],
  templateUrl: './business-fd-dialog.component.html',
  host: { class: 'dialog-card large report' },
})
export class BusinessFdDialogComponent {
  private readonly ref = inject(DialogRef);

  protected readonly data = inject<BusinessFdDialogData>(DIALOG_DATA);
  protected readonly settingsRequest = signal<ShopSettingsGetPayload>({});

  protected retry() {
    this.settingsRequest.set({});
  }

  protected close() {
    this.ref.close();
  }
}
