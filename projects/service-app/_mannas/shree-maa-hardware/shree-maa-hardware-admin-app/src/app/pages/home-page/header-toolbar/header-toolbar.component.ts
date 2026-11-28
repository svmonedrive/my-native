import { Dialog } from '@angular/cdk/dialog';
import { DatePipe } from '@angular/common';
import { Component, inject } from '@angular/core';

import { openDialog } from '../../../dialogs/dialog-config';
import { LotFileDialogComponent } from '../../../dialogs/lot-file-dialog';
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

  protected selectLot(event: Event) {
    const select = event.target as HTMLSelectElement;
    if (this.stock.dirty() && !confirm('Discard unsaved changes and switch lot?')) {
      select.value = this.stock.selectedLot();
      return;
    }
    this.stock.selectLot(select.value);
  }

  protected openLotDialog() {
    const ref = openDialog<string>(this.dialog, LotFileDialogComponent, '28rem');
    ref.closed.subscribe((name) => {
      if (name) this.stock.createLotFile(name);
    });
  }

  protected openTokenDialog() {
    const ref = openDialog<boolean>(this.dialog, TokenDialogComponent, '28rem');
    ref.closed.subscribe((saved) => {
      if (saved) this.stock.load();
    });
  }
}
