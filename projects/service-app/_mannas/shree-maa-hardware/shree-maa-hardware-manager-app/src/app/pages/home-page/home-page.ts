import { Signal } from '@angular/core';
import { FieldValue, Timestamp } from 'firebase/firestore';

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
  /** Item id from items/0_item-index.json in the data repo. */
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
  /** When the order was placed; for a backdated order (manager, create-order's Date box) the picked day. */
  createdAt: Timestamp;
  /**
   * Backdated orders only (manager): when the order was really entered. The timeline shows an "Added <day>" pill in
   * place of the time. Missing on every other order.
   */
  enteredAt?: Timestamp;
  /**
   * Whole rupees the customer still owes, saved by the order table's "Keep record" (manager only). Missing = no
   * record: an unpaid balance is let go by default.
   */
  remainingBalance?: number;
  /**
   * The order table as it was when the order was marked done (manager only): what was weighed, charged and paid.
   * A completed order shows this, read-only, instead of today's prices. Missing on orders done before it existed.
   */
  bill?: OrderBill;
}

/** One row of a saved bill: the ordered item and what was weighed and charged for it. */
export interface OrderBillRow {
  /** Item id from items/0_item-index.json. */
  id: string;
  name: string;
  /** Ordered amount (Est. Weight), in `unit`. */
  qty: number;
  unit: OrderUnit;
  /** Act. Weight; null = not weighed (left out). */
  actWeight: number | null;
  /** Price per kg / per piece charged; null = none. */
  price: number | null;
  /** Cal. Price = price x actWeight; null = nothing charged for the row. */
  calPrice: number | null;
}

/**
 * The order table's figures: worked out live while the order is served (order table) and saved on the order as
 * `bill` by Mark as done.
 */
export interface OrderBill {
  priceType: PriceType;
  rows: OrderBillRow[];
  /** Rupees per 100 kg of the kg items, at the time. */
  labourRatePer100Kg: number;
  labourCost: number;
  /** Labour + every Cal. Price, in rupees with paise. */
  total: number;
  /** Rupees received (whole rupees); null = not entered. */
  paid: number | null;
  /**
   * Total rounded to the rupee minus Paid: positive = still to pay, negative = given back, 0 = settled;
   * null while the Total is 0.
   */
  balance: number | null;
}

export type Order = OrderDoc & { id: string };

/**
 * An order as written by `OrdersService.create`: the server fills in the time, or a past date the manager picked
 * (create-order's Date box) is written as it is.
 */
export type NewOrderDoc = Omit<OrderDoc, 'createdAt' | 'enteredAt'> & {
  createdAt: FieldValue | Timestamp;
  enteredAt?: FieldValue;
};

/** Who the order is for (typed by the manager in create-order's contact step). */
export interface Customer {
  name: string;
  phone: string;
}

/**
 * Saved as the name and / or mobile number of an Anonymous order (create-order's contact step) left empty, so every
 * place that shows them shows "Unknown". Call is off for it (not a `MOBILE_PATTERN` number).
 */
export const UNKNOWN_CUSTOMER = 'Unknown';

/** A 10-digit Indian mobile number: what create-order's contact step accepts, and the only kind Call dials. */
export const MOBILE_PATTERN = /^[6-9]\d{9}$/;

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
  /** 8 Dec (the timeline's "Added" pill of a backdated order) */
  dayMonth: 'd MMM',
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

// ---- Items (catalog)

/**
 * GitHub contents API (public repo, so no token), not the raw files: raw files are cached for about 5 minutes, the
 * API gives a price or group saved in the admin app at once. Without a token the API allows 60 calls an hour per
 * IP; both files are loaded once per app start (ItemsService, 2 calls), so that is plenty.
 */
const ITEMS_API_URL = 'https://api.github.com/repos/svmonedrive/mannas-one-app-data/contents/shree-maa-hardware/items';
export const ITEM_INDEX_URL = `${ITEMS_API_URL}/0_item-index.json`;
/** The item groups (admin app's "Item group for Client" tab): the item chips are shown under them. */
export const ITEM_GROUP_URL = `${ITEMS_API_URL}/0_item-group.json`;

/**
 * One entry of `shree-maa-hardware/items/0_item-index.json` in the public data repo (maintained by the admin app).
 * The file is a list of items in display order.
 */
export interface CatalogItem {
  id: string;
  name_en: string;
  name_bn: string;
  /** Other names people use for the item, shown as #tags (stored without the #). */
  tags?: string[];
  color_code: string;
  /** Picture path relative to the shop folder of the data repo (`images/<id>.jpg`), or empty. */
  image: string;
  /** Price per kg / per piece for wholesale customers, set in the admin app; 0 = not set yet. */
  wholesalePrice: number;
  /** Price per kg / per piece for retail customers, set in the admin app; 0 = not set yet. */
  retailPrice: number;
}

/**
 * One entry of `shree-maa-hardware/items/0_item-group.json` (maintained by the admin app). The file is a list of
 * groups in display order; `group` holds item ids from 0_item-index.json in the group's own order.
 */
export interface ItemGroup {
  groupName: string;
  /** 0 = the group's items as a full vertical (wrapping) list; 1 to MAX_ROW_COUNT = that many rows scrolling sideways. */
  rowCount: number;
  group: string[];
}

/** Most rows a group scrolls sideways in (the admin app allows 0 to this). */
export const MAX_ROW_COUNT = 4;

/** A heading with its items, as the select-item step shows them. */
export interface ItemSection {
  /** The group's name; empty for the one section shown when there are no groups. */
  name: string;
  /** 0 = a vertical (wrapping) list; 1 or more = that many rows scrolling sideways. */
  rowCount: number;
  items: CatalogItem[];
}

/** Heading of the last section: the items that are in no group. */
export const OTHER_ITEMS = 'Other items';

/**
 * Which of an item's two prices an order is served at: picked in the Wholesale / Retail dialog when a new order is
 * tapped, and changeable with the order details' switch.
 */
export type PriceType = 'wholesale' | 'retail';

/** Data of the Wholesale / Retail dialog. */
export interface PriceTypeDialogData {
  customerName: string;
  /** The order's type so far (its button is focused): wholesale, or the one picked when it was last opened. */
  current: PriceType;
}

// ---- Create order (full-screen dialog, 3 steps swapped in place)

/** The create-order dialog's steps, in order. */
export type OrderCreateStep = 'select-item' | 'order-place' | 'contact-details';

/** Steps of the add-item dialog: the create-order steps without the contact details. */
export type AddItemStep = Exclude<OrderCreateStep, 'contact-details'>;

/** Data of the add-item dialog. */
export interface AddItemDialogData {
  /** The order the new items go into (its items show as already picked). */
  order: Order;
}

/** One picked item with what the manager types in the order-place step. */
export interface CartLine {
  id: string;
  /** null until an amount is typed. */
  qty: number | null;
  unit: OrderUnit;
}

/** The order-place step's unit switch. */
export const ORDER_UNITS: { value: OrderUnit; label: string }[] = [
  { value: 'kg', label: 'Kg' },
  { value: 'pcs', label: 'Pcs' },
];

// ---- Order details (order table)

/** What the manager has typed for one order: actual weights, prices and the money the customer paid. */
export interface OrderDraft {
  /** Actual weight per item (same order as `Order.items`, in the item's unit); null = not weighed yet. */
  actWeights: (number | null)[];
  /**
   * Price per kg / per piece per item (same order as `Order.items`) picked in the callout (a price chip) when it differs from
   * the item's wholesale / retail price; null = use that price.
   */
  prices: (number | null)[];
  /** Rupees received, whole rupees only (no paise). */
  paid: number | null;
}

/** The called-out item row (order-table's weight-capture-callout). */
export interface Callout {
  index: number;
  /** Row that was tapped: focus goes back to it when the card closes. */
  row: HTMLElement;
  /** What the card's weight box and price chips start with. */
  initial: CalloutValues;
}

/** The weight-capture-callout's values: Act. Weight (null = empty box) and the picked Price (null = none). */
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
