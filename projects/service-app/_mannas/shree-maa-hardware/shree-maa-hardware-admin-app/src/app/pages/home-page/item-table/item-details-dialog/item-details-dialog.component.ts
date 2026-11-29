import { DIALOG_DATA, Dialog, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { CdkMenuModule } from '@angular/cdk/menu';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, readonly, required } from '@angular/forms/signals';
import { openDialog } from '../../../../dialogs/dialog-config';
import { AddCategoryDialogComponent } from '../../../../dialogs/add-category-dialog';

/** What the dialog returns. `image` is a data URL (empty when none). */
export interface ItemDetails {
  id: string;
  nameEn: string;
  nameBn: string;
  category: string;
  colorCode: string;
  image: string;
}

const MAX_IMAGE_SIZE = 256;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

@Component({
  selector: 'app-item-details-dialog',
  imports: [CdkDrag, CdkDragHandle, CdkMenuModule, FormField, FormRoot],
  templateUrl: './item-details-dialog.component.html',
  styleUrl: './item-details-dialog.component.scss',
})
export class ItemDetailsDialogComponent {
  private readonly ref = inject<DialogRef<ItemDetails>>(DialogRef);
  private readonly dialog = inject(Dialog);

  private readonly data = inject<ItemDetails | null>(DIALOG_DATA, { optional: true });

  protected readonly editing = !!this.data;
  protected readonly model = signal<ItemDetails>(this.data ?? { id: '', nameEn: '', nameBn: '', category: '', colorCode: '', image: '' });
  /** Categories to pick from (kept in this dialog only for now). */
  protected readonly categories = signal<string[]>([]);
  protected readonly colorInvalid = computed(() => {
    const c = this.model().colorCode.trim();
    return c !== '' && !HEX_COLOR.test(c);
  });
  /** The native picker needs a valid #rrggbb value. */
  protected readonly pickerColor = computed(() => {
    const c = this.model().colorCode.trim();
    return HEX_COLOR.test(c) ? c : '#000000';
  });

  protected readonly f = form(
    this.model,
    (p) => {
      required(p.id, { message: 'ID is required.' });
      readonly(p.id, () => this.editing);
      required(p.nameEn, { message: 'English name is required.' });
      required(p.nameBn, { message: 'Bengali name is required.' });
    },
    {
      submission: {
        action: async () => {
          if (this.colorInvalid()) return;
          const m = this.model();
          this.ref.close({ ...m, id: m.id.trim(), nameEn: m.nameEn.trim(), nameBn: m.nameBn.trim(), category: m.category.trim(), colorCode: m.colorCode.trim() });
        },
      },
    },
  );

  protected selectCategory(category: string) {
    this.model.update((m) => ({ ...m, category }));
  }

  protected openAddCategoryDialog() {
    const ref = openDialog<string>(this.dialog, AddCategoryDialogComponent, '28rem');
    ref.closed.subscribe((name) => {
      const category = name?.trim();
      if (!category) return;
      const existing = this.categories().find((c) => c.toLowerCase() === category.toLowerCase());
      if (!existing) this.categories.update((l) => [...l, category]);
      this.selectCategory(existing ?? category);
    });
  }

  protected pickColor(event: Event) {
    const colorCode = (event.target as HTMLInputElement).value;
    this.model.update((m) => ({ ...m, colorCode }));
  }

  protected pickImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => this.shrink(String(reader.result));
    reader.readAsDataURL(file);
    input.value = '';
  }

  /** Scales the picture down (max 256 px, JPEG) so item-details.json stays small. */
  private shrink(src: string) {
    const img = new Image();
    img.onload = () => {
      const scale = Math.min(1, MAX_IMAGE_SIZE / Math.max(img.width, img.height));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(img.width * scale));
      canvas.height = Math.max(1, Math.round(img.height * scale));
      const ctx = canvas.getContext('2d');
      if (!ctx) return;
      ctx.fillStyle = '#fff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
      this.model.update((m) => ({ ...m, image: canvas.toDataURL('image/jpeg', 0.8) }));
    };
    img.src = src;
  }

  protected removeImage() {
    this.model.update((m) => ({ ...m, image: '' }));
  }

  protected cancel() {
    this.ref.close();
  }
}
