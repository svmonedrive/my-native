import { Injectable, effect, signal, untracked } from '@angular/core';
import { STORAGE_KEY, type Order, type OrderDraft, type PriceType } from '../../pages/home-page/home-page';

/**
 * The actual weights, picked prices and paid amount the manager enters in the order table, each order's price type
 * (wholesale / retail switch), and which orders are paused (the order dialog's Draft button), per order.
 * Kept on this device (localStorage, under `orderDrafts` in the app's storage space) as well as in memory, so a
 * paused order survives a reload, the phone closing the app in the background, or a new deploy. Not in Firestore:
 * a draft is for a pause of a few minutes. An order's entry goes when it is marked done or cancelled (`clear`).
 */
@Injectable({ providedIn: 'root' })
export class PriceDraftsService {
  private readonly stored = readStored();

  /** A signal, so the order dialog's footer button follows what is entered in the table. */
  private readonly drafts = signal<ReadonlyMap<string, OrderDraft>>(new Map(this.stored.drafts));

  /** Orders switched to retail; the rest are wholesale. */
  private readonly retailIds = signal<ReadonlySet<string>>(new Set(this.stored.retail));

  /** Orders paused with Draft: the timeline marks them "Draft" while they are new. */
  private readonly pausedIds = signal<ReadonlySet<string>>(new Set(this.stored.paused));

  constructor() {
    effect(() => {
      const drafts = this.drafts();
      const retail = this.retailIds();
      const paused = this.pausedIds();
      untracked(() => saveStored({ drafts: [...drafts], retail: [...retail], paused: [...paused] }));
    });
  }

  /** Tracked: the order's price type; wholesale until its switch is tapped. */
  priceType(orderId: string): PriceType {
    return this.retailIds().has(orderId) ? 'retail' : 'wholesale';
  }

  /**
   * The type picked in the Wholesale / Retail dialog, before the order dialog opens (not asked for a paused order).
   * A different type drops the order's picked prices, as the switch does (they were picked against the other list
   * price); weights and Paid stay.
   */
  setPriceType(orderId: string, type: PriceType) {
    if (untracked(() => this.priceType(orderId)) === type) return;
    this.togglePriceType(orderId);
    const draft = untracked(this.drafts).get(orderId);
    if (draft) this.set(orderId, { ...draft, prices: draft.prices.map(() => null) });
  }

  togglePriceType(orderId: string) {
    this.retailIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(orderId)) next.add(orderId);
      return next;
    });
  }

  /** What was entered for this order, or nothing weighed, priced or paid. Not tracked: a starting value for the form. */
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

  /** Tracked: true once a Paid amount (whole rupees, 0 or more) is entered for this order. "Mark as done" waits for it. */
  hasPaid(orderId: string): boolean {
    return isPaidEntered(this.drafts().get(orderId));
  }

  /** Tracked: the order was paused with Draft. */
  isPaused(orderId: string): boolean {
    return this.pausedIds().has(orderId);
  }

  /** Draft: the order is paused; what is entered stays as it is. */
  pause(orderId: string) {
    this.pausedIds.update((ids) => new Set(ids).add(orderId));
  }

  /**
   * The order was marked done or cancelled (its dialog closed first): what was entered, its switch and its Draft
   * mark go (Mark as New starts afresh).
   */
  clear(orderId: string) {
    this.drafts.update((all) => {
      const next = new Map(all);
      next.delete(orderId);
      return next;
    });
    this.retailIds.update((ids) => without(ids, orderId));
    this.pausedIds.update((ids) => without(ids, orderId));
  }
}

function without(ids: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const next = new Set(ids);
  next.delete(id);
  return next;
}

/** What is kept on the device. */
interface StoredDrafts {
  drafts: [string, OrderDraft][];
  retail: string[];
  paused: string[];
}

function isPaidEntered(draft: OrderDraft | undefined): boolean {
  const paid = draft?.paid;
  return Number.isInteger(paid) && (paid as number) >= 0;
}

function readStored(): StoredDrafts {
  const empty: StoredDrafts = { drafts: [], retail: [], paused: [] };
  try {
    const s = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}')?.orderDrafts;
    if (!s || !Array.isArray(s.drafts) || !Array.isArray(s.retail) || !Array.isArray(s.paused)) return empty;
    const drafts = (s.drafts as unknown[]).filter(
      (e): e is [string, OrderDraft] =>
        Array.isArray(e) && typeof e[0] === 'string' && isDraft(e[1]),
    );
    const ids = (a: unknown[]) => a.filter((id): id is string => typeof id === 'string');
    return { drafts, retail: ids(s.retail), paused: ids(s.paused) };
  } catch {
    return empty;
  }
}

function isDraft(d: unknown): d is OrderDraft {
  const o = d as OrderDraft | null;
  return !!o && Array.isArray(o.actWeights) && Array.isArray(o.prices) && (o.paid === null || typeof o.paid === 'number');
}

function saveStored(value: StoredDrafts) {
  try {
    const space = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}');
    space.orderDrafts = value;
    localStorage.setItem(STORAGE_KEY, JSON.stringify(space));
  } catch {
    // Storage full or blocked: the drafts still last in memory until the page is reloaded.
  }
}
