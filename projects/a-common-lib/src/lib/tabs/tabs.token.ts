import { InjectionToken, Signal } from '@angular/core';

/** What a `lib-tab` needs from its `lib-tabs` parent (a token avoids a circular import). */
export interface TabsHost {
  readonly selectedIndex: Signal<number>;
  readonly idPrefix: string;
  indexOf(tab: unknown): number;
}

export const TABS_HOST = new InjectionToken<TabsHost>('TABS_HOST');
