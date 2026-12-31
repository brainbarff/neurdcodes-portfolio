export interface ResumeCertification {
  readonly title: string;
  readonly issuer: string;
  readonly detail?: string;
  readonly date: string;
  readonly url?: string;
}

export interface ResumeInvolvement {
  readonly organization: string;
  readonly role: string;
  readonly date: string;
}

export interface ResumeExtraSkillGroup {
  readonly label: string;
  readonly items: readonly string[];
}

/**
 * Supplemental Harvard Resume / Academic CV data.
 * Core identity, education, tech stack, and projects are pulled automatically from
 * site.ts, about.ts, and projects.ts so the resume evolves whenever the portfolio grows.
 */
export const RESUME_META = {
  careerObjective:
    'Fourth-year BSIT student seeking an OJT placement or software engineering internship, bringing hands-on experience in backend development, relational databases, and real-world academic systems.',
  academicInterests: [
    'Software engineering',
    'Backend development',
    'Machine learning and data science',
  ],
  relevantCoursework: [
    'Object-Oriented Programming',
    'Data Structures and Algorithms',
    'Web Systems and Technologies',
    'Database Management Systems',
    'Systems Analysis and Design',
    'Information Assurance and Security',
    'Computer Networking and Communications',
  ],
  ojtAvailability: '486 required hours, available January 2027',
  professionalSkills: [
    'Problem-solving',
    'Teamwork',
    'Communication',
    'Adaptability',
    'Attention to detail',
  ],
  extendedSkillGroups: [
    {
      label: 'Systems & IT Support',
      items: [
        'Ubuntu Linux',
        'Basic Network Administration',
        'Hardware Diagnostics',
        'Software Troubleshooting',
      ],
    },
    {
      label: 'Cloud & Enterprise Systems',
      items: ['AWS Cloud Foundations', 'SAP Business One', 'ERP Concepts'],
    },
    {
      label: 'Productivity Tools',
      items: ['Microsoft Word', 'Excel', 'PowerPoint', 'Canva'],
    },
  ] as readonly ResumeExtraSkillGroup[],
  certifications: [
    {
      title: 'AWS Academy Graduate — Cloud Foundations',
      issuer: 'AWS Academy',
      detail: 'Training Badge, 20 hours completed',
      date: 'December 14, 2026',
      url: 'https://www.credly.com/go/siNAiMJS',
    },
    {
      title: 'SAP Business One Training',
      issuer: 'ERP Fundamentals',
      detail: 'Foundational knowledge of enterprise resource planning and business management systems.',
      date: '2025',
    },
    {
      title: 'Java Fundamentals',
      issuer: 'Oracle Academy',
      detail: 'Award of Course Completion',
      date: 'June 19, 2024',
    },
  ] as readonly ResumeCertification[],
  involvement: [
    {
      organization: 'BYTES — STI College Fairview',
      role: 'Student Organization Member',
      date: '2025',
    },
    {
      organization: 'NSTP Tree Planting Activity — STI College Fairview',
      role: 'Volunteer',
      date: '2023',
    },
  ] as readonly ResumeInvolvement[],
} as const;
