import type { Lang } from '../i18n/i18n.service';

export interface TimelineEvent {
  /** ISO date, e.g. `2026-12-12`. Shown in the visitor's language. */
  date: string;
  titleKey: string;
  descriptionKey: string;
}

export const DATE_LOCALES: Record<Lang, string> = { en: 'en-IN', bn: 'bn-IN', hi: 'hi-IN' };
