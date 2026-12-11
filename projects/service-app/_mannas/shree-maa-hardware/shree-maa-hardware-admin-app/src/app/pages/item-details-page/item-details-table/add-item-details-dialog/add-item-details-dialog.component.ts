import { DIALOG_DATA, DialogRef } from '@angular/cdk/dialog';
import { CdkDrag, CdkDragHandle } from '@angular/cdk/drag-drop';
import { Component, computed, inject, signal } from '@angular/core';
import { FormField, FormRoot, form, min, readonly, required } from '@angular/forms/signals';

import { STOCK_UNITS, StockUnit } from '../../../../stock/stock-item';
import { imageSrc } from './item-details.service';

/**
 * What the dialog returns. `image` is the stored picture path, a data URL when a new picture was picked
 * (ItemDetailsService uploads it as a file), or empty.
 */
export interface ItemDetails {
  /** Kgs by default (also for an item saved before units existed). */
  unit: StockUnit;
  id: string;
  nameEn: string;
  nameBn: string;
  wholesalePrice: number;
  retailPrice: number;
  /** Other names of the item, without the leading #. */
  tags: string[];
  colorCode: string;
  image: string;
}

/** "#Lohar  rod " -> "Lohar rod": no leading #, single spaces. */
const cleanTag = (text: string) => text.trim().replace(/^#+/, '').replace(/\s+/g, ' ').trim();

const MAX_IMAGE_SIZE = 256;
const HEX_COLOR = /^#[0-9a-fA-F]{6}$/;

@Component({
  selector: 'app-add-item-details-dialog',
  imports: [CdkDrag, CdkDragHandle, FormField, FormRoot],
  templateUrl: './add-item-details-dialog.component.html',
  styleUrl: './add-item-details-dialog.component.scss',
  // On the document: right after opening, focus is on the dialog container, which is outside this component.
  host: { class: 'dialog-card large', '(document:paste)': 'pasteImage($event)' },
})
export class AddItemDetailsDialogComponent {
  private readonly ref = inject<DialogRef<ItemDetails>>(DialogRef);

  private readonly data = inject<ItemDetails | null>(DIALOG_DATA, { optional: true });

  protected readonly editing = !!this.data;
  protected readonly units = STOCK_UNITS;
  protected readonly model = signal<ItemDetails>(
    this.data ?? { unit: 'kg', id: '', nameEn: '', nameBn: '', wholesalePrice: 0, retailPrice: 0, tags: [], colorCode: '', image: '' },
  );
  /** Text typed in the tag box, not yet added as a tag. */
  protected readonly tagDraft = signal('');
  protected readonly preview = computed(() => imageSrc(this.model().image));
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
      required(p.wholesalePrice, { message: 'Wholesale price is required.' });
      min(p.wholesalePrice, 0, { message: 'Wholesale price cannot be negative.' });
      required(p.retailPrice, { message: 'Retail price is required.' });
      min(p.retailPrice, 0, { message: 'Retail price cannot be negative.' });
    },
    {
      submission: {
        action: async () => {
          if (this.colorInvalid()) return;
          this.addTag();
          const m = this.model();
          this.ref.close({ ...m, id: m.id.trim(), nameEn: m.nameEn.trim(), nameBn: m.nameBn.trim(), colorCode: m.colorCode.trim() });
        },
      },
    },
  );

  protected setUnit(unit: StockUnit) {
    this.model.update((m) => ({ ...m, unit }));
  }

  /** Space on the focused switch: Kgs <-> Pcs. */
  protected toggleUnit() {
    this.setUnit(this.model().unit === 'kg' ? 'pc' : 'kg');
  }

  protected setTagDraft(event: Event) {
    this.tagDraft.set((event.target as HTMLInputElement).value);
  }

  /** Enter or comma adds the typed tag; Backspace in an empty box removes the last one (not when held down). */
  protected tagKey(event: KeyboardEvent) {
    if (event.key === 'Enter' || event.key === ',') {
      event.preventDefault();
      this.addTag();
    } else if (event.key === 'Backspace' && !event.repeat && !this.tagDraft()) {
      this.model.update((m) => ({ ...m, tags: m.tags.slice(0, -1) }));
    }
  }

  /** Adds the typed text as tags (pasted "a, b" gives two; case-insensitive duplicates are skipped). */
  protected addTag() {
    const typed = this.tagDraft().split(',').map(cleanTag);
    this.tagDraft.set('');
    for (const tag of typed) {
      if (!tag || this.model().tags.some((t) => t.toLowerCase() === tag.toLowerCase())) continue;
      this.model.update((m) => ({ ...m, tags: [...m.tags, tag] }));
    }
  }

  protected removeTag(tag: string) {
    this.model.update((m) => ({ ...m, tags: m.tags.filter((t) => t !== tag) }));
  }

  protected pickColor(event: Event) {
    const colorCode = (event.target as HTMLInputElement).value;
    this.model.update((m) => ({ ...m, colorCode }));
  }

  protected pickImage(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (file) this.readImage(file);
    input.value = '';
  }

  /** Ctrl+V of a screenshot (e.g. from Snipping Tool) anywhere while the dialog is open; text pastes are left alone. */
  protected pasteImage(event: ClipboardEvent) {
    const file = Array.from(event.clipboardData?.files ?? []).find((f) => f.type.startsWith('image/'));
    if (!file) return;
    event.preventDefault();
    this.readImage(file);
  }

  private readImage(file: File) {
    const reader = new FileReader();
    reader.onload = () => this.shrink(String(reader.result));
    reader.readAsDataURL(file);
  }

  /** Scales the picture down (max 256 px, JPEG) so the picture file stays small. */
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
