/**
 * Static site configuration.
 * Runtime-editable settings live in the `system_config` DB table
 * (see src/config/defaults.ts) and are managed from Admin → Settings.
 */
export const site = {
  name: 'Pragati',
  fullName: 'Pragati — Bengali Association of Greater Philadelphia',
  tagline: 'A home for Bengali culture in Greater Philadelphia',
  taglineBengali: 'প্রগতি',
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000').replace(
    /\/+$/,
    '',
  ),
  contactEmail: 'pragati.management@gmail.com',
  address: '127 Lotus Lane, Malvern, PA 19355',
  phone: '615.478.3724',
  foundedYear: 1972,
  facebookUrl: 'https://www.facebook.com/share/1JDUVA1MkJ/',
  nav: [
    { label: 'Events', bn: 'উৎসব', href: '/events' },
    { label: 'About', bn: 'আমরা', href: '/about' },
    { label: 'Donate', bn: 'দান', href: '/donate' },
    { label: 'Find my tickets', bn: 'টিকিট', href: '/lookup' },
    { label: 'Contact', bn: 'যোগাযোগ', href: '/contact' },
  ],
  // durga and kali are the classic pages; saraswati, boishakh and yearround are
  // the "world" looks (spec/21). yearround is also what shows between festivals.
  themes: ['durga', 'kali', 'saraswati', 'boishakh', 'yearround'] as const,
  defaultTheme: 'yearround' as const,
} as const;

export type ThemeName = (typeof site.themes)[number];

/** Looks whose homepage is a live, scroll-through world. */
export const WORLD_THEMES = ['saraswati', 'boishakh', 'yearround'] as const;
export type WorldTheme = (typeof WORLD_THEMES)[number];
export const isWorldTheme = (t: ThemeName): t is WorldTheme =>
  (WORLD_THEMES as readonly string[]).includes(t);
