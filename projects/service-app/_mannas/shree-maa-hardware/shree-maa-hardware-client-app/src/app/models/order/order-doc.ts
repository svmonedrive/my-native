import { FieldValue, Timestamp } from 'firebase/firestore';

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
  createdAt: Timestamp;
  /** Whole rupees still owed, set only by the manager app ("Keep record"); never written here. Missing = none. */
  remainingBalance?: number;
  /**
   * The manager's order table saved when the order was marked done (weights, prices charged, Paid). Set only by
   * the manager app; never written or read here, so its shape lives in the manager app.
   */
  bill?: Record<string, unknown>;
  /** Only on orders the manager entered later with a past date: when it was really entered. Never set here. */
  enteredAt?: Timestamp;
}

export type NewOrderDoc = Omit<OrderDoc, 'createdAt'> & { createdAt: FieldValue };
