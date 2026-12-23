import { PageSection } from '../../../components/section-panel';

/** Placeholder topics until each week gets its real chapters. */
const DUMMY_TOPICS: PageSection[] = [
  { id: 'overview', title: 'Overview' },
  { id: 'concepts', title: 'Key concepts' },
  { id: 'labs', title: 'Labs' },
  { id: 'notes', title: 'Notes' },
  { id: 'checklist', title: 'Checklist' },
];

/** Topics (chapters) per week, shown in the week shell's left panel; a week without its own list gets the dummies. */
export const WEEK_TOPICS: Record<number, PageSection[]> = {
  ...Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i + 1, DUMMY_TOPICS])),
  1: [
    { id: 'overview', title: 'Overview' },
    { id: 'mapping', title: 'Angular mapping' },
  ],
};
