import { Dialog } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../../dialogs/dialog-config';
import { TokenDialogComponent } from '../../../dialogs/token-dialog';
import { StockService } from '../../../stock/stock.service';

@Component({
  imports: [DatePipe],
  selector: 'app-header-toolbar',
  templateUrl: './header-toolbar.component.html',
  styleUrl: './header-toolbar.component.scss',
})
export class HeaderToolbarComponent {
  protected readonly stock = inject(StockService);

  private readonly dialog = inject(Dialog);

  protected openTokenDialog() {
    const ref = openDialog<boolean>(this.dialog, TokenDialogComponent, '28rem');
    ref.closed.subscribe((saved) => {
      if (saved) this.stock.load();
    });
  }
}
