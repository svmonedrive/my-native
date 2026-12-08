import { DestroyRef, Injectable, computed, effect, inject, signal, untracked } from '@angular/core';
import { AuthService, FirestoreService } from 'a-common-lib';
import {
  addDoc, arrayUnion, collection, deleteField, doc, limit, onSnapshot, orderBy, Query, query, serverTimestamp, Timestamp, Unsubscribe, updateDoc,
  where,
} from 'firebase/firestore';
import { COMPLETED_LIMIT, Customer, NewOrderDoc, Order, OrderBill, OrderDoc, OrderItem, OrderStatus } from '../../pages/home-page/home-page';
import { DUMMY_COMPLETED_ORDERS, DUMMY_NEW_ORDERS, SHOW_DUMMY_ORDERS } from './orders.dummy';

/**
 * Live order lists for the manager. Two listeners, both without a composite index:
 * - pending: every order with status new (no limit, so none can fall off), oldest first;
 * - completed: the latest orders, filtered to status done/cancelled in the browser.
 * Orders sent while the app was closed show up in the first snapshot.
 */
@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly db = inject(FirestoreService).db;
  private readonly orders = collection(this.db, 'orders');
  private readonly auth = inject(AuthService);

  /** `null` until the first load. */
  readonly pending = signal<Order[] | null>(null);
  readonly completed = signal<Order[] | null>(null);
  readonly error = signal<string | null>(null);

  /** Unsubscribe functions of the running listeners; empty while signed out. */
  private stops: Unsubscribe[] = [];

  constructor() {
    // Listen only while a manager (Google, not anonymous) is signed in. Firestore ends a listener for good
    // when the rules stop allowing it (e.g. on sign out), so a new sign-in has to start fresh ones.
    // computed: the effect reruns only when the manager's uid really changes, not on every auth event.
    const managerUid = computed(() => {
      const user = this.auth.user();
      return user && !user.isAnonymous ? user.uid : null;
    });
    effect(() => {
      const uid = managerUid();
      untracked(() => (uid ? this.start() : this.stop()));
    });
    inject(DestroyRef).onDestroy(() => this.stop());
  }

  private start() {
    this.stop();
    this.stops = [
      this.listen(query(this.orders, where('status', '==', 'new')), (list) =>
        this.pending.set([...list, ...(SHOW_DUMMY_ORDERS ? DUMMY_NEW_ORDERS : [])].sort((a, b) => millis(a) - millis(b))),
      ),
      this.listen(query(this.orders, orderBy('createdAt', 'desc'), limit(COMPLETED_LIMIT)), (list) =>
        this.completed.set([
          ...list.filter((o) => o.status === 'done' || o.status === 'cancelled'),
          ...(SHOW_DUMMY_ORDERS ? DUMMY_COMPLETED_ORDERS : []),
        ]),
      ),
    ];
  }

  /** Stops the listeners and forgets the lists, so the next user never sees the previous one's data or error. */
  private stop() {
    this.stops.forEach((stop) => stop());
    this.stops = [];
    this.pending.set(null);
    this.completed.set(null);
    this.error.set(null);
  }

  /**
   * Needs the Firestore update rule that lets a Google-signed-in manager change `status`, `items`,
   * `remainingBalance` and `bill`.
   */
  setStatus(id: string, status: OrderStatus): Promise<void> {
    return updateDoc(doc(this.orders, id), { status });
  }

  /**
   * Mark as done: status done and the order table as it is (`bill`: rows, prices charged, Paid, balance), in one
   * write. Needs `bill` in the update rule's allowed fields.
   */
  markDone(id: string, bill: OrderBill): Promise<void> {
    return updateDoc(doc(this.orders, id), { status: 'done', bill });
  }

  /**
   * Appends items to an order (add-item dialog); the listeners then show them in its table. arrayUnion, so an
   * item the client adds at the same moment is not overwritten. Same update rule as setStatus.
   */
  addItems(id: string, items: OrderItem[]): Promise<void> {
    return updateDoc(doc(this.orders, id), { items: arrayUnion(...items) });
  }

  /**
   * "Keep record" in the order table: the whole rupees the customer still owes; null removes the record.
   * Same update rule as setStatus.
   */
  setRemainingBalance(id: string, remainingBalance: number | null): Promise<void> {
    return updateDoc(doc(this.orders, id), { remainingBalance: remainingBalance ?? deleteField() });
  }

  /**
   * Saves an order the manager takes for a customer (create-order dialog), as status new; the pending listener
   * shows it at once. The rules want `clientUid` to be the signer's uid: here the manager's. Returns its id.
   * `createdAt`: the server's time, or `date` for an order of a past day (the timeline shows it on that day); a
   * backdated order also gets `enteredAt`, the server's time it was really entered.
   */
  async create(customer: Customer, items: OrderItem[], date: Date | null = null): Promise<string> {
    const uid = this.auth.user()?.uid;
    if (!uid) throw new Error('Not signed in.');
    const order: NewOrderDoc = {
      clientUid: uid,
      customerName: customer.name,
      customerPhone: customer.phone,
      items,
      status: 'new',
      createdAt: date ? Timestamp.fromDate(date) : serverTimestamp(),
      ...(date ? { enteredAt: serverTimestamp() } : {}),
    };
    return (await addDoc(this.orders, order)).id;
  }

  private listen(q: Query, apply: (list: Order[]) => void) {
    return onSnapshot(
      q,
      (snap) => {
        // 'estimate': a server time not confirmed yet (an order just saved) reads as this device's time, not null.
        apply(snap.docs.map((d) => ({ id: d.id, ...(d.data({ serverTimestamps: 'estimate' }) as OrderDoc) })));
        this.error.set(null);
      },
      (e) => this.error.set(e.message),
    );
  }
}

/** Still to be served: new (not done, not cancelled). */
export function isOpenOrder(order: Order): boolean {
  return order.status === 'new';
}

function millis(order: Order): number {
  return order.createdAt.toMillis();
}
