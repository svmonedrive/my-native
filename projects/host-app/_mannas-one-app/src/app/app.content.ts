/** Card texts for the services of this host. Services missing here still show up, with their catalog name. */
export interface ServiceCardContent {
  title: string;
  description: string;
  /** Small label above the title, e.g. the role. */
  tag: string;
  /** Emoji used as the card icon. */
  icon: string;
  /** Accent colour of the card. */
  accent: string;
}

export const SERVICE_CARDS: Record<string, ServiceCardContent> = {
  'shree-maa-hardware-client': {
    title: 'Shree Maa Hardware',
    tag: 'Client',
    icon: '🛒',
    accent: '#2563eb',
    description: 'Browse hardware products, place orders and follow your purchases.',
  },
  'shree-maa-hardware-manager': {
    title: 'Shree Maa Hardware',
    tag: 'Manager',
    icon: '📦',
    accent: '#059669',
    description: 'Run the shop day to day: stock, orders and deliveries.',
  },
  'shree-maa-hardware-admin': {
    title: 'Shree Maa Hardware',
    tag: 'Admin',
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
};

export const DEFAULT_ACCENT = '#0ea5e9';
