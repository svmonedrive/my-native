import { Injectable, signal, untracked } from '@angular/core';
import type { Order } from '../orders';

/** What the manager has typed for one order: actual weights and the money the customer paid. */
export interface OrderDraft {
  /** Actual weight per item (same order as `Order.items`, in the item's unit); null = not weighed yet. */
  actWeights: (number | null)[];
  /** Rupees received. */
  paid: number | null;
}

/**
 * The actual weights and paid amount the manager types in the serving table, kept per order IN MEMORY ONLY: they survive switching
 * between orders, not a reload. Not saved to Firestore yet (that needs the update rule widened).
 */
@Injectable({ providedIn: 'root' })
export class PriceDraftsService {
  /** A signal, so the order dialog's footer button follows what is typed in the table. */
  private readonly drafts = signal<ReadonlyMap<string, OrderDraft>>(new Map());

  /** What was typed for this order, or nothing weighed or paid. Not tracked: a starting value for the form. */
  get(order: Order): OrderDraft {
    return untracked(this.drafts).get(order.id) ?? { actWeights: order.items.map(() => null), paid: null };
  }

  set(orderId: string, draft: OrderDraft) {
    this.drafts.update((all) => new Map(all).set(orderId, draft));
  }

  /** Tracked: true once a Paid amount (0 or more) is typed for this order. "Mark as done" waits for it. */
  hasPaid(orderId: string): boolean {
    return isPaidEntered(this.drafts().get(orderId));
  }
}

export function isPaidEntered(draft: OrderDraft | undefined): boolean {
  const paid = draft?.paid;
  return typeof paid === 'number' && Number.isFinite(paid) && paid >= 0;
}
