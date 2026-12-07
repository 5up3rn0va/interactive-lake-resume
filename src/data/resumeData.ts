export type LandmarkId =
  | 'about'
  | 'education'
  | 'experience'
  | 'projects'
  | 'skills'
  | 'contact';

export interface EducationEntry {
  institution: string;
  degree: string;
  subtitle?: string;
  specialisation?: string;
  period: string;
  location?: string;
  grade?: string;
  thesis: string;
  thesisUrl?: string;
  thesisNote?: string;
  highlights?: string[];
}

export interface ExperienceEntry {
  company: string;
  role: string;
  period: string;
  location: string;
  bullets?: string[];
}

export interface ProjectEntry {
  title: string;
  period: string;
  stack?: string;
  liveUrl?: string;
  description: string;
}

export interface LanguageProficiency {
  language: string;
  level: string;
  description: string;
}

export const RESUME_PROFILE = {
  name: 'Sivakami Praveen',
  location: 'Bangalore, India',
  email: 'sivakamipraveen99@gmail.com',
  phone: '+91 8891187674',
  githubUrl: 'https://github.com/5up3rn0va',
  githubHandle: 'github.com/5up3rn0va',
  linkedinUrl: 'https://www.linkedin.com/in/sivakami-praveen-593493217',
  linkedinHandle: 'linkedin.com/in/sivakami-praveen-593493217',
  ieeeUrl: 'https://ieeexplore.ieee.org/document/9848017',
  summary:
    'Hi! I’m Sivakami Praveen. I recently completed an EIT Digital double Master’s degree in Cybersecurity from EURECOM and the University of Trento. I’m currently a Graduate Engineer Trainee at Blackbuck Insights.',
};

export const EDUCATION_ENTRIES: EducationEntry[] = [
  {
    institution: 'EIT Digital Master School — Cyber Security (CSE)',
    degree: "Double Master's Degree in Computer Science & ICT Innovation",
    period: 'Sep. 2022 – Jan. 2026',
    thesis: 'Cloud Cybersecurity Monitoring in Azure',
    highlights: [
      "Exit University — EURECOM",
      'Entry University — University of Trento',
    ],
  },
  {
    institution: 'Amrita Vishwa Vidyapeetham',
    degree: "Integrated Master's in Computer Applications",
    period: 'Jul. 2017 – Jun. 2022',
    thesis: 'NoSQL Injection Detection Using Supervised Text Classification',
    thesisUrl: 'https://ieeexplore.ieee.org/document/9848017',
    thesisNote: 'Published in IEEE CONIT 2022',
  },
];

export const EXPERIENCE_ENTRIES: ExperienceEntry[] = [
  {
    company: 'Blackbuck Insights (BBI)',
    role: 'Associate Engineer',
    period: 'Oct. 2026 – Present',
    location: 'Bangalore, India',
  },
  {
    company: 'Independent Contractor',
    role: 'Coding Expert | Generalist',
    period: 'Feb. 2025 – Sep. 2026',
    location: 'Remote',
    bullets: [
      'Refined generative LLMs through RLHF by ranking model outputs, debugging AI-generated code, and authoring golden training datasets in Python and C++.',
    ],
  },
  {
    company: 'Amadeus',
    role: 'Cloud Security Intern',
    period: 'Mar. 2024 – Aug. 2024',
    location: 'Villeneuve-Loubet, France',
    bullets: [
      'Conducted security design reviews and threat assessments for AI services (Azure OpenAI, Azure AI Studio, Azure AI Search).',
      'Evaluated cloud security solutions across Microsoft and third-party ecosystems.',
      'Authored documentation on AI security strategies and reviewed "security by design" practices across travel technology systems.',
    ],
  },
];

export const PROJECT_ENTRIES: ProjectEntry[] = [
  {
    title: 'Acacia Valley Sanctuary',
    period: 'Nov. 2026',
    stack: 'TypeScript · HTML · CSS',
    liveUrl: 'https://acacia-valley-sanctuary.vercel.app/',
    description: 'Developed and deployed an interactive animal sanctuary web application.',
  },
  {
    title: 'Task Tracker Web App',
    period: 'Jun. 2026',
    stack: 'JavaScript · HTML · CSS',
    liveUrl: 'https://task-tracker-kappa-self.vercel.app/',
    description:
      'Developed and deployed a full-stack web application to create, manage, and track daily tasks with a responsive UI and REST API backend.',
  },
  {
    title: 'Bibliotheca',
    period: '2021',
    stack: 'ASP.NET · C# · JavaScript · MSSQL Server',
    description: 'Developed a web application facilitating the trade of used textbooks.',
  },
  {
    title: 'Lumos',
    period: '2020',
    stack: 'Android · Kotlin · ObjectBox',
    description: 'Built an Android study application helping students revise using interactive flashcards.',
  },
  {
    title: 'Salary Management System',
    period: '2019',
    stack: 'Java · MySQL',
    description: 'Engineered a Java desktop payroll and salary management application backed by MySQL.',
  },
];

export const SKILLS_DATA = {
  technical: [
    'Burp Suite',
    'OWASP Top 10',
    'Python',
    'C++',
    'Bash',
    'LaTeX',
  ],
  languages: [
    { language: 'Malayalam', level: 'C2', description: 'Native / Mastery' },
    { language: 'English', level: 'C1', description: 'Advanced Professional' },
    { language: 'Hindi', level: 'B1', description: 'Intermediate' },
    { language: 'French', level: 'A1', description: 'Beginner' },
  ] as LanguageProficiency[],
  interests: [
    'Playing CTFs',
    'Reading',
    'Listening to music',
    'Watching movies',
    'Puzzles',
  ],
};
