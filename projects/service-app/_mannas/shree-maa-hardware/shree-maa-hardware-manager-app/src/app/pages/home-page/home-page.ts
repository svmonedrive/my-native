import { Signal } from '@angular/core';
import { Timestamp } from 'firebase/firestore';

/** Every interface, type and constant of the manager app. The code that uses them imports them from here. */

// ---- Orders (Firestore)

/**
 * new: placed by the customer (or put back by the manager); done: confirmed and paid;
 * cancelled: the customer did not confirm (the manager can mark it new again).
 */
export type OrderStatus = 'new' | 'done' | 'cancelled';

/** kg = kilograms, pcs = pieces. */
export type OrderUnit = 'kg' | 'pcs';

export interface OrderItem {
  /** Item id from items/item-index.json in the data repo. */
  id: string;
  name: string;
  qty: number;
  unit: OrderUnit;
}

/** Firestore document `orders/{orderId}`: written by the client app, read live by the manager app. */
export interface OrderDoc {
  /** Anonymous Firebase uid of the browser that sent the order. */
  clientUid: string;
  customerName: string;
  /** 10-digit Indian mobile number. */
  customerPhone: string;
  items: OrderItem[];
  status: OrderStatus;
  createdAt: Timestamp;
}

export type Order = OrderDoc & { id: string };

/** What the manager sees for each status. */
export const ORDER_STATUS_LABEL: Record<OrderStatus, string> = {
  new: 'New',
  done: 'Completed',
  cancelled: 'Cancelled',
};

/** How many completed / cancelled orders the timeline shows. */
export const COMPLETED_LIMIT = 50;

// ---- Dates

/**
 * Every date/time shown in the manager app uses these (DatePipe / formatDate patterns).
 * Times are always 12-hour with AM/PM (user's choice); never write `HH` in a template.
 */
export const DATE_FORMATS = {
  /** 3:05 PM */
  time: 'h:mm a',
  /** 03 Dec 2026, 3:05 PM */
  fullDateTime: 'dd MMM yyyy, h:mm a',
  /** Thu, 3 Dec 2026 (day headers, no time) */
  day: 'EEE, d MMM yyyy',
} as const;

// ---- Device storage

/** Device storage for the manager app: one key, add sections to its object (never new keys). */
export const STORAGE_KEY = 'shree_maa_hardware_manager_space';

/** Text size of the order table's rows, in px: default, limits, and how much one tap changes it. */
export const TABLE_FONT_DEFAULT_PX = 18;
export const TABLE_FONT_MIN_PX = 14;
export const TABLE_FONT_MAX_PX = 28;
export const TABLE_FONT_STEP_PX = 2;

// ---- Order timeline

/** One day of the timeline: its header and its orders. */
export interface DayGroup {
  key: string;
  label: string;
  orders: Order[];
}

// ---- Order dialog

export interface OrderDetailsDialogData {
  /** Live order (follows status changes while the dialog is open). */
  order: Signal<Order | null>;
}

/** Marks the dialog's extra history entry, so Back closes the dialog instead of leaving the page. */
export const HISTORY_FLAG = 'orderDetailsDialog';

// ---- Order details (order table)

/** What the manager has typed for one order: actual weights, prices and the money the customer paid. */
export interface OrderDraft {
  /** Actual weight per item (same order as `Order.items`, in the item's unit); null = not weighed yet. */
  actWeights: (number | null)[];
  /** Price per kg / per piece per item (same order as `Order.items`), typed in the callout; null = not given. */
  prices: (number | null)[];
  /** Rupees received, whole rupees only (no paise). */
  paid: number | null;
}

/** The called-out item row (order-table's weight-capture-callout). */
export interface Callout {
  index: number;
  /** Row that was tapped: focus goes back to it when the card closes. */
  row: HTMLElement;
  /** What the card's boxes start with. */
  initial: CalloutValues;
}

/** The weight-capture-callout's two boxes: Act. Weight and Price (null = empty box). */
export interface CalloutValues {
  act: number | null;
  price: number | null;
}

/** One part of a footer weight total, e.g. { unit: 'kg', text: '43 kg' }. */
export interface UnitTotal {
  unit: string;
  text: string;
}

/** How much more than ordered still counts as a right weighing: 0.1 = up to 10% more. */
export const OVER_TOLERANCE = 0.1;

/** Labour cost: rupees per 100 kg, on the order's kg items (pieces are not counted). */
export const LABOUR_RATE_PER_100KG = 14;
