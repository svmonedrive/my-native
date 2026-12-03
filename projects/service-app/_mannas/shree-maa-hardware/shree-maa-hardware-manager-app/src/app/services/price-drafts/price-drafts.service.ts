import { Injectable } from '@angular/core';
import type { Order } from '../orders';

/** One per order item, same order as `Order.items`. Price per kg or per piece (the item's unit). */
export interface PriceRow {
  price: number | null;
}

/**
 * Prices the manager types in the serving table, kept per order IN MEMORY ONLY: they survive switching
 * between orders, not a reload. Not saved to Firestore yet (that needs the update rule widened).
 */
@Injectable({ providedIn: 'root' })
export class PriceDraftsService {
  private readonly drafts = new Map<string, PriceRow[]>();

  /** The typed prices of this order, or one empty row per item. */
  get(order: Order): PriceRow[] {
    return this.drafts.get(order.id) ?? order.items.map(() => ({ price: null }));
  }

  set(orderId: string, rows: PriceRow[]) {
    this.drafts.set(orderId, rows);
  }
}
