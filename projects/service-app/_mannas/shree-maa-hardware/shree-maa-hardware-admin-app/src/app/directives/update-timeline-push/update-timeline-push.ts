// Meta file of update-timeline-push: its interfaces, types and constants.
import { parseAppDate } from '../../date-format';
import { TimelineEntry } from '../../pages/dashboard-page/timeline';

/** What to push: this lot (`entry`) into the timeline of item `itemId`. */
export interface UpdateTimelinePushPayload {
  itemId: string;
  entry: TimelineEntry;
}

/** A successful push: the entry as saved, the item's whole timeline, and the commit's page on GitHub. */
export interface UpdateTimelinePushResult {
  itemId: string;
  entry: TimelineEntry;
  timeline: TimelineEntry[];
  commitUrl: string;
}

/** Oldest lot first; entries with a bad buyDate go last, in their order. */
export const byBuyDate = (a: TimelineEntry, b: TimelineEntry) =>
  (parseAppDate(a.buyDate)?.getTime() ?? Infinity) - (parseAppDate(b.buyDate)?.getTime() ?? Infinity);
