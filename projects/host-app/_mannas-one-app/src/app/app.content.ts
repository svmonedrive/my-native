import type { ServiceApp } from 'a-common-lib';

/** Card texts for the services of this host. */
export interface ServiceCardContent {
  title: string;
  description: string;
  /** Small label above the title, e.g. the role. */
  tag: string;
  /** Emoji used as the card icon. */
  icon: string;
  /** Accent colour of the card. */
  accent: string;
  /** Optional background picture of the card (path relative to the app, e.g. `images/maa-kali.png`). */
  backdrop?: string;
}

/** The services of this host (they are not part of the shared catalog in a-common-lib). New ones are added by create-app.mjs. */
export const MANNAS_SERVICES: readonly ServiceApp[] = [
  { path: 'shree-maa-hardware-client', devPort: 9201 },
  { path: 'shree-maa-hardware-manager', devPort: 9202 },
  { path: 'shree-maa-hardware-admin', devPort: 9203 },
  { path: 'khata-book', devPort: 9204 },
  { path: 'investment-history', devPort: 9205 },
  { path: 'study-room', devPort: 9206 },
  { path: 'cyber-intelligence', devPort: 9207 },
  // create-app:services
];

/** Soft background picture of the Shree Maa Hardware cards. Replace the file in public/images to change it. */
const MAA_KALI = 'images/maa-kali.png';

export const SERVICE_CARDS: Record<string, ServiceCardContent> = {
  'shree-maa-hardware-client': {
    title: 'Shree Maa Hardware',
    tag: 'Client',
    backdrop: MAA_KALI,
    icon: '🛒',
    accent: '#2563eb',
    description: 'Browse hardware products, place orders and follow your purchases.',
  },
  'shree-maa-hardware-manager': {
    title: 'Shree Maa Hardware',
    tag: 'Manager',
    backdrop: MAA_KALI,
    icon: '📦',
    accent: '#059669',
    description: 'Run the shop day to day: stock, orders and deliveries.',
  },
  'shree-maa-hardware-admin': {
    title: 'Shree Maa Hardware',
    tag: 'Admin',
    backdrop: MAA_KALI,
    icon: '🛠️',
    accent: '#7c3aed',
    description: 'Manage users, products, prices and settings of the whole shop.',
  },
  'khata-book': {
    title: 'Khata Book',
    tag: 'Ledger',
    icon: '📒',
    accent: '#d97706',
    description: 'Keep track of credit, payments and balances with every customer.',
  },
  'investment-history': {
    title: 'Investment History',
    tag: 'Portfolio',
    icon: '📈',
    accent: '#16a34a',
    description: 'Keep a record of every investment and how it has grown.',
  },
  'study-room': {
    title: 'Study Room',
    tag: 'Learning',
    icon: '📚',
    accent: '#2563eb',
    description: 'A quiet place for study notes, lessons and practice.',
  },
  'cyber-intelligence': {
    title: 'Cyber Intelligence',
    tag: 'Security',
    icon: '🛡️',
    accent: '#7c3aed',
    description: 'Notes and findings on cyber threats, tools and security news.',
  },
  // create-app:cards
};

export const DEFAULT_CARD: ServiceCardContent = {
  title: '',
  tag: '',
  icon: '🧩',
  accent: '#0ea5e9',
  description: 'Open this app.',
};
