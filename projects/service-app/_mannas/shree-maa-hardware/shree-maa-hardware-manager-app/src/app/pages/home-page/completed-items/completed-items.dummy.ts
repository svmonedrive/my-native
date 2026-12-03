import { Timestamp } from 'firebase/firestore';
import { Order } from '../../../services/orders';

/**
 * TESTING ONLY: fake completed orders, shown after the real ones while SHOW_DUMMY_ORDERS is true
 * in completed-items.component.ts. They exist only in the browser (nothing in Firestore).
 * Delete this file and the flag when done.
 */
const at = (daysAgo: number, hour: number, minute: number) => {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  d.setHours(hour, minute, 0, 0);
  return Timestamp.fromDate(d);
};

const order = (
  id: string,
  customerName: string,
  customerPhone: string,
  createdAt: Timestamp,
  items: Order['items'],
): Order => ({ id, clientUid: 'dummy', customerName, customerPhone, items, status: 'done', createdAt });

export const DUMMY_COMPLETED_ORDERS: Order[] = [
  order('dummy-1', 'Ramesh Das', '9831012345', at(0, 10, 15), [
    { id: 'cement', name: 'Cement', qty: 5, unit: 'pcs' },
    { id: 'nails', name: 'Nails', qty: 2, unit: 'kg' },
  ]),
  order('dummy-2', 'Sima Mondal', '9732098765', at(0, 9, 40), [
    { id: 'paint', name: 'Paint', qty: 3, unit: 'pcs' },
  ]),
  order('dummy-3', 'Abdul Karim', '8017456123', at(1, 17, 5), [
    { id: 'rod', name: 'Iron rod', qty: 40, unit: 'kg' },
    { id: 'wire', name: 'Binding wire', qty: 3, unit: 'kg' },
    { id: 'cement', name: 'Cement', qty: 10, unit: 'pcs' },
  ]),
  order('dummy-4', 'Priya Ghosh', '9123456780', at(1, 12, 30), [
    { id: 'pipe', name: 'PVC pipe', qty: 6, unit: 'pcs' },
    { id: 'tap', name: 'Tap', qty: 2, unit: 'pcs' },
  ]),
  order('dummy-5', 'Gopal Halder', '7001234567', at(3, 15, 50), [
    { id: 'screws', name: 'Screws', qty: 1, unit: 'kg' },
  ]),
];
