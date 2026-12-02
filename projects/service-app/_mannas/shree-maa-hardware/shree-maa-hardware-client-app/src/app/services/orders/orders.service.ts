import { Injectable, inject } from '@angular/core';
import { AuthService, FirestoreService } from 'a-common-lib';
import { addDoc, collection, serverTimestamp } from 'firebase/firestore';
import { NewOrderDoc, OrderItem } from '../../models/order';

export interface Customer {
  name: string;
  phone: string;
}

@Injectable({ providedIn: 'root' })
export class OrdersService {
  private readonly db = inject(FirestoreService).db;
  private readonly auth = inject(AuthService);

  /** Saves the order in `orders`; the manager app's live listener picks it up. Returns the new order id. */
  async submit(customer: Customer, items: OrderItem[]): Promise<string> {
    // No login screen: the browser gets a silent anonymous session the first time it sends an order.
    const user = await this.auth.ensureSignedIn();

    const order: NewOrderDoc = {
      clientUid: user.uid,
      customerName: customer.name,
      customerPhone: customer.phone,
      items,
      total: items.reduce((sum, i) => sum + i.qty * i.price, 0),
      status: 'new',
      createdAt: serverTimestamp(),
    };
    const ref = await addDoc(collection(this.db, 'orders'), order);
    return ref.id;
  }
}
