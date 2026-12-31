export interface ArsenalItem {
  readonly name: string;
  readonly color: string;
}

export interface ArsenalCategory {
  readonly id: string;
  readonly label: string;
  readonly shortLabel: string;
  readonly items: readonly ArsenalItem[];
}

export interface EducationEntry {
  readonly id: string;
  readonly period: string;
  readonly program: string;
  readonly school: string;
  readonly detail?: string;
  readonly highlights: readonly string[];
}

export const ABOUT_INTRO = {
  lead:
    'Aspiring Software Engineer and BSIT student at STI College Fairview, based in the Philippines.',
  paragraphs: [
    'I build under neurdcodes—turning complex problems into clean, thoughtful systems while transparently leveraging AI as a development tool to iterate faster and build smarter software.',
  ],
} as const;

export const TECH_ARSENAL: readonly ArsenalCategory[] = [
  {
    id: 'languages',
    label: 'Programming & Web',
    shortLabel: 'Languages',
    items: [
      { name: 'PHP', color: '#8892BF' },
      { name: 'JavaScript', color: '#F7DF1E' },
      { name: 'TypeScript', color: '#3178C6' },
      { name: 'Java', color: '#EA580C' },
      { name: 'Python', color: '#4B8BBE' },
      { name: 'C#', color: '#9B4F96' },
      { name: 'SQL', color: '#38BDF8' },
      { name: 'HTML5', color: '#E34F26' },
      { name: 'CSS3', color: '#2965F1' },
    ],
  },
  {
    id: 'frameworks',
    label: 'Frameworks',
    shortLabel: 'Frameworks',
    items: [
      { name: 'React', color: '#61DAFB' },
      { name: 'Next.js', color: '#E4E4E7' },
      { name: 'Tailwind CSS', color: '#06B6D4' },
      { name: '.NET', color: '#7C5CFA' },
    ],
  },
  {
    id: 'databases',
    label: 'Databases',
    shortLabel: 'Databases',
    items: [
      { name: 'MySQL / MariaDB', color: '#4479A1' },
      { name: 'PostgreSQL', color: '#4A8BC2' },
      { name: 'SQL Server', color: '#DC382D' },
      { name: 'SQLite', color: '#2EA3F2' },
      { name: 'Supabase', color: '#3ECF8E' },
    ],
  },
  {
    id: 'tools',
    label: 'Tools & Deployment',
    shortLabel: 'Tools',
    items: [
      { name: 'Git', color: '#F05032' },
      { name: 'GitHub', color: '#E4E4E7' },
      { name: 'VS Code', color: '#0098FF' },
      { name: 'Visual Studio', color: '#9B6BFF' },
      { name: 'XAMPP', color: '#FB7A24' },
      { name: 'AWS', color: '#FF9900' },
      { name: 'Vercel', color: '#E4E4E7' },
      { name: 'Hostinger', color: '#8C68FF' },
      { name: 'Ubuntu Linux', color: '#E95420' },
    ],
  },
  {
    id: 'core',
    label: 'Core Competencies',
    shortLabel: 'Core',
    items: [
      { name: 'Backend Development', color: '#38BDF8' },
      { name: 'Database Design', color: '#60A5FA' },
      { name: 'Debugging', color: '#F59E0B' },
      { name: 'Responsive Web Design', color: '#A78BFA' },
    ],
  },
] as const;

export const EDUCATION: readonly EducationEntry[] = [
  {
    id: 'sti-fairview',
    period: '2023 – Present',
    program: 'BS Information Technology',
    school: 'STI College Fairview',
    detail: 'Expected graduation: July 2027',
    highlights: [
      'Pursuing a Bachelor of Science in Information Technology with a focus on backend development, database workflows, and maintainable software.',
      "Served as Lead Developer (Backend) on the four-member Kenji's Kitchen capstone system using PHP and MySQL / MariaDB.",
      'Built an academic Java Hospital Management System (2024) and preparing for OJT and software engineering internships.',
    ],
  },
  {
    id: 'valley-high',
    period: '2021 – 2022',
    program: 'Senior High School',
    school: 'Valley High Academy',
    highlights: [
      'Completed Senior High School at Valley High Academy prior to entering BS Information Technology at STI College Fairview.',
    ],
  },
] as const;
