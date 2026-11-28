import { DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, required } from '@angular/forms/signals';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

/** Today as "28-Nov-2026". */
export function todayLotName(): string {
  const d = new Date();
  return `${String(d.getDate()).padStart(2, '0')}-${MONTHS[d.getMonth()]}-${d.getFullYear()}`;
}

/** What the dialog returns: the file name plus the cost figures stored in the lot's `info`. */
export interface NewLot {
  name: string;
  giCost: number;
  transportCost: number;
  unloadCost: number;
  gstCost: number;
  additionalCost: number;
  totalCost: number;
}

const COST_FIELDS = [
  { key: 'giCost', label: 'GI cost' },
  { key: 'transportCost', label: 'Transport cost' },
  { key: 'unloadCost', label: 'Unload cost' },
  { key: 'gstCost', label: 'GST cost' },
  { key: 'additionalCost', label: 'Additional cost' },
] as const;

@Component({
  selector: 'app-lot-file-dialog',
  imports: [CdkDrag, CdkDragHandle, FormField, FormRoot],
  templateUrl: './lot-file-dialog.component.html',
  styleUrl: './lot-file-dialog.component.scss',
})
export class LotFileDialogComponent {
  private readonly ref = inject<DialogRef<NewLot>>(DialogRef);

  protected readonly costFields = COST_FIELDS;
  protected readonly model = signal({ name: todayLotName(), giCost: 0, transportCost: 0, unloadCost: 0, gstCost: 0, additionalCost: 0 });
  protected readonly totalCost = computed(() => {
    const m = this.model();
    return COST_FIELDS.reduce((sum, c) => sum + (Number(m[c.key]) || 0), 0);
  });
  protected readonly f = form(
    this.model,
    (p) => {
      required(p.name, { message: 'File name is required.' });
      for (const c of COST_FIELDS) min(p[c.key], 0, { message: `${c.label} cannot be negative.` });
    },
    {
      submission: {
        action: async () => {
          const m = this.model();
          this.ref.close({
            name: m.name.trim(),
            giCost: Number(m.giCost) || 0,
            transportCost: Number(m.transportCost) || 0,
            unloadCost: Number(m.unloadCost) || 0,
            gstCost: Number(m.gstCost) || 0,
            additionalCost: Number(m.additionalCost) || 0,
            totalCost: this.totalCost(),
          });
        },
      },
    },
  );

  protected cancel() {
    this.ref.close();
  }
}
