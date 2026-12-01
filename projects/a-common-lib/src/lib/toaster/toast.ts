import { BroadcastEvent } from '../event-broadcast';

export type ToastKind = 'success' | 'error' | 'warning' | 'info';

export interface ToastMessage {
  readonly kind: ToastKind;
  readonly text: string;
  /** Milliseconds before it closes by itself; 0 keeps it until closed. Default: 4s, errors 8s. */
  readonly duration?: number;
}

/** Event type for toast messages on the EventBroadcastService. */
export const TOAST_EVENT = 'toast';

/** Builds a toast event: `broadcast.next(toast('error', 'Save failed.'))`. */
export function toast(kind: ToastKind, text: string, duration?: number): BroadcastEvent<ToastMessage> {
  return { type: TOAST_EVENT, payload: { kind, text, duration } };
}
