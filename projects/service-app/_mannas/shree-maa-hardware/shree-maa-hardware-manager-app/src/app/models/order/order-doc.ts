import { FieldValue, Timestamp } from 'firebase/firestore';

export type OrderStatus = 'new' | 'seen' | 'done';

export interface OrderItem {
  name: string;
  qty: number;
  unit: string;
  price: number;
}

/** Firestore document `orders/{orderId}`: written by the client app, read live by the manager app. */
export interface OrderDoc {
  /** Anonymous Firebase uid of the browser that sent the order. */
  clientUid: string;
  customerName: string;
  /** 10-digit Indian mobile number. */
  customerPhone: string;
  items: OrderItem[];
  total: number;
  status: OrderStatus;
  createdAt: Timestamp;
}

export type NewOrderDoc = Omit<OrderDoc, 'createdAt'> & { createdAt: FieldValue };
