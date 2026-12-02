import { DestroyRef, Injectable, inject, signal } from '@angular/core';
import { FirestoreService } from 'a-common-lib';
import { collection, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { OrderDoc } from '../../models/order';

export type Order = OrderDoc & { id: string };

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly db = inject(FirestoreService).db;

  /** Latest orders, newest first. Kept up to date live while the app is open. `null` until the first load. */
  readonly orders = signal<Order[] | null>(null);
  readonly error = signal<string | null>(null);

  constructor() {
    // The first snapshot also contains every order sent while the manager app was closed.
    const stop = onSnapshot(
      query(collection(this.db, 'orders'), orderBy('createdAt', 'desc'), limit(50)),
      (snap) => {
        this.orders.set(snap.docs.map((d) => ({ id: d.id, ...(d.data() as OrderDoc) })));
        this.error.set(null);
      },
      (e) => this.error.set(e.message),
    );
    inject(DestroyRef).onDestroy(stop);
  }
}
