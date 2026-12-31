export interface NavItem {
  readonly id: string;
  readonly number: string;
  readonly label: string;
  readonly href: string;
}

export interface ExternalLink {
  readonly label: string;
  readonly href: string;
  readonly note: string;
}

export interface OptionalContact {
  readonly email?: string;
  readonly linkedin?: string;
  readonly resumeUrl?: string;
}

export const SITE = {
  fullName: 'Luiz Balleza',
  legalName: 'Ryan Luiz M. Balleza',
  shortName: 'Luiz',
  alias: 'neurdcodes',
  role: 'Aspiring Software Engineer & BSIT Student',
  school: 'STI College Fairview',
  location: 'Rodriguez, Rizal, Philippines',
  phone: '+63 947 782 4640',
  expectedGraduation: 'July 2027',
  availability: 'Open to OJT & software engineering internships',
  description:
    'Personal developer portfolio of Ryan Luiz M. Balleza (neurdcodes)—an Aspiring Software Engineer and BSIT student based in the Philippines, turning complex problems into clean, thoughtful systems.',
} as const;

export const NAV_ITEMS: readonly NavItem[] = [
  { id: 'home', number: '01', label: 'Home', href: '/#home' },
  { id: 'about', number: '02', label: 'About', href: '/#about' },
  { id: 'projects', number: '03', label: 'Projects', href: '/#projects' },
  { id: 'contact', number: '04', label: 'Contact', href: '/#contact' },
] as const;

export const LAB_NAV_ITEM = {
  label: 'Lab',
  href: '/lab',
} as const;

/**
 * Verified personal public links shown in the footer and About coordinates.
 * Add new personal profiles here whenever you want them published.
 */
export const VERIFIED_LINKS: readonly ExternalLink[] = [
  {
    label: 'GitHub',
    href: 'https://github.com/brainbarff',
    note: 'github.com/brainbarff',
  },
] as const;

/**
 * Optional contact channels.
 * Uncomment and fill in any field below when you are ready to publish it;
 * the About section and footer will pick it up automatically.
 */
export const OPTIONAL_CONTACT: OptionalContact = {
  email: 'luizryan@gmail.com',
  // linkedin: 'https://linkedin.com/in/your-handle',
  resumeUrl: '/resume',
};

/**
 * Left-rail & mobile social links.
 * GitHub and Discord are live; Instagram, X, and LinkedIn use planned @neurdcodes URLs
 * ready to update once those accounts are created.
 */
export const SOCIAL_LINKS = {
  github: 'https://github.com/brainbarff',
  instagram: 'https://instagram.com/neurdcodes',
  x: 'https://x.com/neurdcodes',
  discord: 'https://discord.com/users/1155148405711052830',
  linkedin: 'https://linkedin.com/in/neurdcodes',
} as const;
