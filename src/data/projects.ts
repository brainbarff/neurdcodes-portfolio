export interface WorkflowNode {
  readonly id: string;
  readonly label: string;
  readonly sublabel: string;
  readonly kind: 'step' | 'gate' | 'db' | 'alt';
  readonly x: number;
  readonly y: number;
}

export interface WorkflowEdge {
  readonly from: string;
  readonly to: string;
  readonly label?: string;
  readonly accent?: boolean;
}

export interface WorkflowStudy {
  readonly id: string;
  readonly index: string;
  readonly shortLabel: string;
  readonly title: string;
  readonly summary: string;
  readonly problem: string;
  readonly backendFocus: readonly string[];
  readonly nodes: readonly WorkflowNode[];
  readonly edges: readonly WorkflowEdge[];
}

export const KENJIS_KITCHEN = {
  slug: 'kenjis-kitchen',
  officialTitle: "Online Ordering Sales and Inventory Management System for Kenji's Kitchen",
  shortTitle: "Kenji's Kitchen",
  liveUrl: 'https://kenjiskitchen.online/',
  githubUrl: 'https://github.com/brainbarff/git-tutorial',
  period: 'Jan – Nov 2026',
  category: 'BSIT Capstone Project',
  institution: 'STI College Fairview',
  teamStructure: '4 members — 2 developers, 2 documentation',
  myRole: 'Lead Developer (Backend & Business Workflows)',
  technologies: ['PHP', 'MySQL / MariaDB', 'HTML / CSS / JavaScript'],
  outcome: 'Passed capstone re-defense; requested minor revisions completed.',
  resumeBullets: [
    'Led backend development within a four-member BSIT capstone team using PHP and MySQL/MariaDB.',
    'Developed server-side application logic and relational database operations for online ordering, cashier sessions, GCash payment verification, rider handover photo-proof, and inventory/bilao stock controls.',
    'Collaborated with frontend development to integrate features, resolve defects, close capstone re-defense revisions, and deploy on Hostinger (kenjiskitchen.online).',
  ],
  summary:
    "A web-based ordering, sales, and inventory system built by a four-person BSIT capstone team to support a restaurant's online orders and day-to-day internal operations.",
  teamScope: [
    'Online customer ordering and menu/product management',
    'Order processing across dine-in, online, and delivery channels',
    'Sales tracking, inventory management, and administrative operations',
    'Point-of-sale workflows, payment verification, and delivery coordination',
  ],
  myContributions: [
    'Dine-in order requirements, including customer-name collection and Senior Citizen / PWD validation',
    'Cashier session handling and transaction-related controls',
    'GCash payment verification and rejection handling',
    'Order-received and order-completion workflows',
    'Rider handover photo-proof handling',
    'Egg inventory handling for applicable menu items',
    'Bilao availability controls affecting both POS and online ordering',
    'Restock request workflows',
    'Audit-trail and transaction-management improvements',
  ],
  lessonsLearned: [
    'Coordinating technical decisions as lead developer inside a four-person capstone team where developers and documentation members had to stay aligned.',
    'Translating real restaurant rules—discounts, cashier shifts, payment checks, and menu availability—into predictable backend validation and relational database records.',
    'Debugging, revising, and tightening an existing codebase rather than starting fresh every time a requirement surfaced.',
    'Persisting through capstone re-defense feedback and cleanly closing every requested minor revision.',
  ],
  workflows: [
    {
      id: 'dine-in',
      index: '01',
      shortLabel: 'Dine-In & Discounts',
      title: 'Dine-In Order Requirements & Senior/PWD Validation',
      summary:
        'Ensures dine-in orders capture required customer identification and apply Senior Citizen or PWD validation before finalizing totals.',
      problem:
        'Dine-in orders carry specific operational and discount verification rules that cannot be skipped or applied inconsistently at checkout.',
      backendFocus: [
        'Enforcing customer-name collection on dine-in orders before submission.',
        'Validating Senior Citizen and PWD discount eligibility in server-side order logic rather than relying solely on client inputs.',
        'Recording validated discount details consistently alongside order transactions.',
      ],
      nodes: [
        { id: 'n1', label: 'Dine-In Order', sublabel: 'Customer name required', kind: 'step', x: 16, y: 40 },
        { id: 'n2', label: 'Discount Check', sublabel: 'Senior / PWD validation', kind: 'gate', x: 280, y: 40 },
        { id: 'n3', label: 'Order Record', sublabel: 'MySQL transaction', kind: 'db', x: 544, y: 40 },
        { id: 'n4', label: 'Validation Hold', sublabel: 'Prompt correction', kind: 'alt', x: 280, y: 150 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: 'submit', accent: true },
        { from: 'n2', to: 'n3', label: 'verified', accent: true },
        { from: 'n2', to: 'n4', label: 'invalid' },
      ],
    },
    {
      id: 'cashier-audit',
      index: '02',
      shortLabel: 'Cashier & Audit',
      title: 'Cashier Sessions, Transaction Controls & Audit Trail',
      summary:
        'Ties POS transactions to active cashier sessions and records key operational actions in an audit trail for accountability.',
      problem:
        'Without explicit session boundaries and transaction logging, reconciling who processed an order or adjusted a transaction becomes error-prone.',
      backendFocus: [
        'Managing cashier session state so POS transactions execute within a tracked shift boundary.',
        'Tightening transaction-management logic to prevent inconsistent or orphaned records.',
        'Improving audit-trail coverage so administrative and cashier actions remain traceable.',
      ],
      nodes: [
        { id: 'n1', label: 'Cashier Session', sublabel: 'Active shift gate', kind: 'gate', x: 16, y: 40 },
        { id: 'n2', label: 'POS Transaction', sublabel: 'Controlled processing', kind: 'step', x: 280, y: 40 },
        { id: 'n3', label: 'Sales + Audit Log', sublabel: 'Traceable DB records', kind: 'db', x: 544, y: 40 },
        { id: 'n4', label: 'Session Guard', sublabel: 'Block closed shift', kind: 'alt', x: 16, y: 150 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: 'open', accent: true },
        { from: 'n2', to: 'n3', label: 'commit + log', accent: true },
        { from: 'n1', to: 'n4', label: 'closed' },
      ],
    },
    {
      id: 'gcash',
      index: '03',
      shortLabel: 'GCash Verification',
      title: 'GCash Payment Verification & Rejection Handling',
      summary:
        'Introduces a clear backend verification gate for GCash payments with an explicit rejection workflow when a submission cannot be confirmed.',
      problem:
        'Digital wallet orders require staff verification before fulfillment; unclear states lead to unverified orders entering kitchen queues or stalled rejections.',
      backendFocus: [
        'Separating submitted GCash payment proofs from verified paid orders.',
        'Handling staff approval transitions cleanly into active fulfillment.',
        'Implementing explicit rejection paths so declined payments do not leave orders stuck in ambiguous states.',
      ],
      nodes: [
        { id: 'n1', label: 'GCash Submission', sublabel: 'Pending verification', kind: 'step', x: 16, y: 40 },
        { id: 'n2', label: 'Payment Review', sublabel: 'Verify reference', kind: 'gate', x: 280, y: 40 },
        { id: 'n3', label: 'Confirmed Paid', sublabel: 'Enter fulfillment', kind: 'db', x: 544, y: 40 },
        { id: 'n4', label: 'Rejected Path', sublabel: 'Status + audit note', kind: 'alt', x: 544, y: 150 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: 'queue', accent: true },
        { from: 'n2', to: 'n3', label: 'approve', accent: true },
        { from: 'n2', to: 'n4', label: 'reject' },
      ],
    },
    {
      id: 'handover',
      index: '04',
      shortLabel: 'Completion & Rider',
      title: 'Order Lifecycle & Rider Handover Photo-Proof',
      summary:
        'Tracks orders through received and completed states, pairing delivery handoffs with rider photo-proof handling.',
      problem:
        'Delivery orders need verifiable confirmation between kitchen release, rider dispatch, and final customer receipt.',
      backendFocus: [
        'Implementing order-received and order-completion state transitions across the backend.',
        'Handling rider handover photo-proof uploads and associating them with the corresponding order record.',
        'Keeping status progression explicit so completed orders cannot silently regress.',
      ],
      nodes: [
        { id: 'n1', label: 'Order Received', sublabel: 'Kitchen & queue state', kind: 'step', x: 16, y: 40 },
        { id: 'n2', label: 'Rider Handover', sublabel: 'Photo-proof upload', kind: 'gate', x: 280, y: 40 },
        { id: 'n3', label: 'Order Completed', sublabel: 'Final status + proof', kind: 'db', x: 544, y: 40 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: 'dispatch', accent: true },
        { from: 'n2', to: 'n3', label: 'proof stored', accent: true },
      ],
    },
    {
      id: 'inventory',
      index: '05',
      shortLabel: 'Inventory & Bilao',
      title: 'Egg Inventory, Bilao Availability Sync & Restock Requests',
      summary:
        'Connects menu-level stock rules—including egg deductions and bilao availability toggles—across both POS and online ordering, alongside restock requests.',
      problem:
        'When kitchen stock runs low or bilao offerings become unavailable, mismatched availability between POS and the online storefront creates unfulfillable orders.',
      backendFocus: [
        'Dedicated egg inventory handling for applicable menu items.',
        'Synchronized bilao availability controls that govern both POS and online ordering views from shared backend state.',
        'Structured restock request workflows linking inventory shortages to replenishment tracking.',
      ],
      nodes: [
        { id: 'n1', label: 'Inventory Rules', sublabel: 'Egg + bilao stock state', kind: 'db', x: 16, y: 40 },
        { id: 'n2', label: 'Availability Gate', sublabel: 'Sync POS & Online', kind: 'gate', x: 280, y: 40 },
        { id: 'n3', label: 'Live Storefront', sublabel: 'Reflects active items', kind: 'step', x: 544, y: 40 },
        { id: 'n4', label: 'Restock Request', sublabel: 'Replenishment workflow', kind: 'alt', x: 280, y: 150 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: 'read/update', accent: true },
        { from: 'n2', to: 'n3', label: 'available', accent: true },
        { from: 'n2', to: 'n4', label: 'low stock' },
      ],
    },
  ] as readonly WorkflowStudy[],
} as const;

export interface AcademicProject {
  readonly slug: string;
  readonly title: string;
  readonly shortTitle: string;
  readonly role: string;
  readonly category: string;
  readonly year: string;
  readonly institution: string;
  readonly language: string;
  readonly tags: readonly { readonly label: string; readonly tone: 'php' | 'sql' | 'js' | 'java' }[];
  readonly summary: string;
  readonly resumeBullets: readonly string[];
  readonly liveUrl?: string;
  readonly githubUrl: string;
  readonly workflow: WorkflowStudy;
}

export const ACADEMIC_PROJECTS: readonly AcademicProject[] = [
  {
    slug: 'a3s-takoyaki-and-burger',
    title: "Computerized Sales and Inventory System for A3's Takoyaki and Burger",
    shortTitle: "A3's Takoyaki & Burger",
    role: 'Software Developer',
    category: 'Mini Capstone',
    year: '2025',
    institution: 'STI College Fairview',
    language: 'PHP / MySQL',
    tags: [
      { label: 'PHP', tone: 'php' },
      { label: 'MySQL / MariaDB', tone: 'sql' },
      { label: 'JavaScript', tone: 'js' },
    ],
    summary:
      "Mini capstone sales and inventory system built at STI College Fairview in 2025 using PHP, JavaScript, HTML5, CSS3, and MySQL/MariaDB.",
    resumeBullets: [
      'Contributed to developing a computerized sales and inventory management system using PHP, JavaScript, HTML5, CSS3, and MySQL/MariaDB.',
    ],
    githubUrl: 'https://github.com/brainbarff/git-tutorial',
    workflow: {
      id: 'a3s-sales-inventory',
      index: '01',
      shortLabel: 'POS & Stock Sync',
      title: 'Point-of-Sale Order Flow & Real-Time Inventory Deduction',
      summary:
        'Connects counter order entry with live ingredient stock checks and relational sales logging in MySQL/MariaDB.',
      problem:
        'Manual paper tallies made it hard to track daily food-stall revenue alongside remaining ingredient quantities.',
      backendFocus: [
        'Validating menu item availability against current stock before finalizing checkout.',
        'Committing itemized sales records and synchronized stock deductions in MySQL/MariaDB.',
        'Flagging low-stock ingredients so staff can restock before peak hours.',
      ],
      nodes: [
        { id: 'n1', label: 'POS Checkout', sublabel: 'Order + item qty', kind: 'step', x: 16, y: 40 },
        { id: 'n2', label: 'Stock Validator', sublabel: 'Verify availability', kind: 'gate', x: 280, y: 40 },
        { id: 'n3', label: 'Sales + Stock DB', sublabel: 'MySQL commit & log', kind: 'db', x: 544, y: 40 },
        { id: 'n4', label: 'Low-Stock Flag', sublabel: 'Replenish alert', kind: 'alt', x: 280, y: 150 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: 'checkout', accent: true },
        { from: 'n2', to: 'n3', label: 'in stock', accent: true },
        { from: 'n2', to: 'n4', label: 'threshold' },
      ],
    },
  },
  {
    slug: 'medicare-hospital-management',
    title: 'Medicare Hospital Management System',
    shortTitle: 'Medicare Hospital Management System',
    role: 'Java Developer',
    category: 'Academic',
    year: '2024',
    institution: 'STI College Fairview',
    language: 'Java',
    tags: [{ label: 'Java', tone: 'java' }],
    summary:
      'Object-oriented Java project built for OOP and Human-Computer Interaction coursework at STI College Fairview in 2024.',
    resumeBullets: [
      'Applied object-oriented programming principles and human-computer interaction concepts to develop a Java-based hospital management application.',
    ],
    githubUrl: 'https://github.com/brainbarff/git-tutorial',
    workflow: {
      id: 'medicare-oop-flow',
      index: '01',
      shortLabel: 'OOP & Clinical Flow',
      title: 'Object-Oriented Clinical Records & Appointment Architecture',
      summary:
        'Separates HCI-focused intake forms from encapsulated Java domain models for patients, doctors, and appointment scheduling.',
      problem:
        'Tightly coupling UI screens with patient and scheduling logic makes clinical forms brittle and error-prone.',
      backendFocus: [
        'Modeling patients, doctors, and appointments via encapsulated Java classes and clean object relationships.',
        'Validating intake inputs and scheduling conflicts before persisting updates to application records.',
        'Applying Human-Computer Interaction principles for clear form hierarchy and predictable error feedback.',
      ],
      nodes: [
        { id: 'n1', label: 'HCI Intake UI', sublabel: 'Patient & visit forms', kind: 'step', x: 16, y: 40 },
        { id: 'n2', label: 'OOP Domain Layer', sublabel: 'Entities & validation', kind: 'gate', x: 280, y: 40 },
        { id: 'n3', label: 'Clinical Records', sublabel: 'Patients & schedules', kind: 'db', x: 544, y: 40 },
        { id: 'n4', label: 'Input Guard', sublabel: 'Clear error prompt', kind: 'alt', x: 280, y: 150 },
      ],
      edges: [
        { from: 'n1', to: 'n2', label: 'dispatch', accent: true },
        { from: 'n2', to: 'n3', label: 'valid', accent: true },
        { from: 'n2', to: 'n4', label: 'conflict' },
      ],
    },
  },
] as const;
