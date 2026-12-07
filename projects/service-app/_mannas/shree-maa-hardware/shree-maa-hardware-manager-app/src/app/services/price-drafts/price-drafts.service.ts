import { Injectable, computed, signal, untracked } from '@angular/core';
import type { Order, OrderDraft, PriceType } from '../../pages/home-page/home-page';

/**
 * The actual weights, prices and paid amount the manager types in the order table, and each order's price type
 * (wholesale / retail switch), kept per order IN MEMORY ONLY: they survive switching between orders, not a reload.
 * Not saved to Firestore yet (that needs the update rule widened).
 */
@Injectable({ providedIn: 'root' })
export class PriceDraftsService {
  /** A signal, so the order dialog's footer button follows what is typed in the table. */
  private readonly drafts = signal<ReadonlyMap<string, OrderDraft>>(new Map());

  /** Orders switched to retail; the rest are wholesale. */
  private readonly retailIds = signal<ReadonlySet<string>>(new Set());

  /** Tracked: the order's price type; wholesale until its switch is tapped. */
  priceType(orderId: string): PriceType {
    return this.retailIds().has(orderId) ? 'retail' : 'wholesale';
  }

  togglePriceType(orderId: string) {
    this.retailIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(orderId)) next.add(orderId);
      return next;
    });
  }

  /** Tracked: something is typed for some order (a weight, a price or Paid). A reload would lose it. */
  readonly anyTyped = computed(() =>
    [...this.drafts().values()].some((d) => d.paid != null || d.actWeights.some((w) => w != null) || d.prices.some((p) => p != null)),
  );

  /** What was typed for this order, or nothing weighed, priced or paid. Not tracked: a starting value for the form. */
  get(order: Order): OrderDraft {
    return untracked(this.drafts).get(order.id) ?? {
        actWeights: order.items.map(() => null),
        prices: order.items.map(() => null),
        paid: null,
      };
  }

  set(orderId: string, draft: OrderDraft) {
    this.drafts.update((all) => new Map(all).set(orderId, draft));
  }

  /** Tracked: true once a Paid amount (whole rupees, 0 or more) is typed for this order. "Mark as done" waits for it. */
  hasPaid(orderId: string): boolean {
    return isPaidEntered(this.drafts().get(orderId));
  }
}

function isPaidEntered(draft: OrderDraft | undefined): boolean {
  const paid = draft?.paid;
  return Number.isInteger(paid) && (paid as number) >= 0;
}
