import { Timestamp } from 'firebase/firestore';
import type { Order } from '../../pages/home-page/home-page';

/**
 * TESTING ONLY: fake orders, added to OrdersService.pending (new) and .completed (done), so the timeline shows
 * them while SHOW_DUMMY_ORDERS is true. They exist only in the browser (nothing in
 * Firestore). Set it to false before deploying; delete this file and its use in orders.service.ts when done.
 */
export const SHOW_DUMMY_ORDERS = true;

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
  status: Order['status'] = 'done',
): Order => ({ id, clientUid: 'dummy', customerName, customerPhone, items, status, createdAt });

/** Status new: shows with the "New" label, still to be served. */
export const DUMMY_NEW_ORDERS: Order[] = [
  order('dummy-new-1', 'Bikash Roy', '9800123456', at(0, 11, 5), [
    { id: 'cement', name: 'Cement', qty: 8, unit: 'pcs' },
    { id: 'rod', name: 'Iron rod', qty: 60, unit: 'kg' },
    { id: 'wire', name: 'Binding wire', qty: 2.5, unit: 'kg' },
    { id: 'nails', name: 'Nails', qty: 1, unit: 'kg' },
    { id: 'pipe', name: 'PVC pipe', qty: 4, unit: 'pcs' },
    { id: 'tap', name: 'Tap', qty: 1, unit: 'pcs' },
    { id: 'putty', name: 'Wall putty', qty: 10, unit: 'kg' },
    { id: 'hinge', name: 'Door hinge', qty: 4, unit: 'pcs' },
    { id: 'sand', name: 'River sand', qty: 6, unit: 'pcs' },
    { id: 'chips', name: 'Stone chips', qty: 5, unit: 'pcs' },
    { id: 'bricks', name: 'Bricks', qty: 300, unit: 'pcs' },
    { id: 'elbow', name: 'PVC elbow', qty: 10, unit: 'pcs' },
    { id: 'paint', name: 'Paint', qty: 2, unit: 'pcs' },
    { id: 'primer', name: 'Wall primer', qty: 1, unit: 'pcs' },
    { id: 'screws', name: 'Screws', qty: 0.5, unit: 'kg' },
    { id: 'bolts', name: 'Nut and bolt', qty: 2, unit: 'kg' },
    { id: 'lock', name: 'Pad lock', qty: 1, unit: 'pcs' },
    { id: 'gi-wire', name: 'GI wire', qty: 5, unit: 'kg' },
    { id: 'angle', name: 'MS angle', qty: 25, unit: 'kg' },
    { id: 'sheet', name: 'Tin sheet', qty: 4, unit: 'pcs' },
    { id: 'socket', name: 'PVC socket', qty: 8, unit: 'pcs' },
    { id: 'tank', name: 'Water tank', qty: 1, unit: 'pcs' },
  ], 'new'),
];

export const DUMMY_COMPLETED_ORDERS: Order[] = [
  order('dummy-1', 'Ramesh Das', '9831012345', at(0, 10, 15), [
    // A long list, to see how the order table scrolls.
    { id: 'cement', name: 'Cement', qty: 5, unit: 'pcs' },
    { id: 'nails', name: 'Nails', qty: 2, unit: 'kg' },
    { id: 'rod', name: 'Iron rod', qty: 120, unit: 'kg' },
    { id: 'wire', name: 'Binding wire', qty: 4.5, unit: 'kg' },
    { id: 'sand', name: 'River sand', qty: 12, unit: 'pcs' },
    { id: 'chips', name: 'Stone chips', qty: 8, unit: 'pcs' },
    { id: 'bricks', name: 'Bricks', qty: 500, unit: 'pcs' },
    { id: 'pipe', name: 'PVC pipe', qty: 10, unit: 'pcs' },
    { id: 'elbow', name: 'PVC elbow', qty: 14, unit: 'pcs' },
    { id: 'tap', name: 'Tap', qty: 3, unit: 'pcs' },
    { id: 'paint', name: 'Paint', qty: 4, unit: 'pcs' },
    { id: 'primer', name: 'Wall primer', qty: 2, unit: 'pcs' },
    { id: 'putty', name: 'Wall putty', qty: 20, unit: 'kg' },
    { id: 'screws', name: 'Screws', qty: 1.5, unit: 'kg' },
    { id: 'bolts', name: 'Nut and bolt', qty: 3, unit: 'kg' },
    { id: 'hinge', name: 'Door hinge', qty: 6, unit: 'pcs' },
    { id: 'lock', name: 'Pad lock', qty: 2, unit: 'pcs' },
    { id: 'gi-wire', name: 'GI wire', qty: 7, unit: 'kg' },
    { id: 'angle', name: 'MS angle', qty: 35, unit: 'kg' },
    { id: 'sheet', name: 'Tin sheet', qty: 6, unit: 'pcs' },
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
