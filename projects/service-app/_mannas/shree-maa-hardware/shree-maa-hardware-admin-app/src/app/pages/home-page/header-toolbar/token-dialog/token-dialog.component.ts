import { DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, inject, signal } from '@angular/core';

import { StockService } from '../../../../stock/stock.service';

@Component({
  selector: 'app-token-dialog',
  imports: [CdkDrag, CdkDragHandle],
  templateUrl: './token-dialog.component.html',
  styleUrl: './token-dialog.component.scss',
})
export class TokenDialogComponent {
  private readonly ref = inject<DialogRef<boolean>>(DialogRef);
  protected readonly stock = inject(StockService);

  protected readonly value = signal('');

  protected setValue(event: Event) {
    this.value.set((event.target as HTMLInputElement).value);
  }

  protected save() {
    this.stock.setToken(this.value());
    this.ref.close(true);
  }

  protected remove() {
    this.stock.setToken('');
    this.ref.close(false);
  }

  protected cancel() {
    this.ref.close();
  }
}
