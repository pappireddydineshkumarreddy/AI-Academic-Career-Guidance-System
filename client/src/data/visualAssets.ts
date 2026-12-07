export interface MediaAsset {
  src: string;
  alt: string;
  attribution: string;
}

export const PLATFORM_IMAGES = {
  overviewHero: {
    src: '/images/hero/overview-hero.webp',
    alt: 'Indian university students collaborating around a laptop with subtle academic analytics visualizations',
    attribution: 'Custom CareerAI EdTech Illustration (Bespoke Generated Asset)'
  },
  loginCenter: {
    src: '/images/students/login-center.webp',
    alt: 'AI-Powered Academic and Career Guidance illustration featuring laptop, graduation cap, and growth compass',
    attribution: 'Custom CareerAI Illustration (Optimized WebP)'
  },
  skillGapRadar: {
    src: '/images/students/skill-gap-radar.webp',
    alt: 'Hexagonal skill-gap diagnostic radar and learning progression bars alongside study materials',
    attribution: 'Custom CareerAI EdTech Illustration (Bespoke Generated Asset)'
  },
  randomForestMl: {
    src: '/images/ai/random-forest-ml.webp',
    alt: 'Scikit-learn Random Forest architecture showing academic feature cards branching through decision trees',
    attribution: 'Custom CareerAI Technical Illustration (Bespoke Generated Asset)'
  },
  geminiNeuralLlm: {
    src: '/images/ai/gemini-neural-llm.webp',
    alt: 'Google Gemini neural-network explanation engine illustrating structured conversational reasoning waves',
    attribution: 'Custom CareerAI Technical Illustration (Bespoke Generated Asset)'
  },
  roadmapMilestones: {
    src: '/images/roadmap/roadmap-milestones.webp',
    alt: 'Seven-stage academic career pathway rising from high school books toward university and career milestones',
    attribution: 'Custom CareerAI EdTech Illustration (Bespoke Generated Asset)'
  },
  counselorAssistant: {
    src: '/images/counselor/counselor-assistant.webp',
    alt: 'CareerAI Counselor virtual academic advisor avatar',
    attribution: 'Custom CareerAI Advisor Avatar (Bespoke Generated Asset)'
  },
  campusPlaceholder: {
    src: '/images/placeholders/campus-placeholder.webp',
    alt: 'Generic modern Indian university academic hall illustration (placeholder when official campus photo is unavailable)',
    attribution: 'Generic Academic Placeholder Illustration (Zero False Institutional Attribution)'
  },
  entranceExams: {
    src: '/images/features/entrance-exams.webp',
    alt: 'Indian entrance examination calendar milestones and percentile target gauge illustration',
    attribution: 'Custom CareerAI Feature Vector Illustration'
  },
  scholarshipsFinance: {
    src: '/images/features/scholarships-finance.webp',
    alt: 'Academic merit scholarship crest and education fee planning bar chart illustration',
    attribution: 'Custom CareerAI Feature Vector Illustration'
  },
  projectsInternships: {
    src: '/images/features/projects-internships.webp',
    alt: 'Software engineering project architecture and verified internship pathway illustration',
    attribution: 'Custom CareerAI Feature Vector Illustration'
  },
  resumeInterview: {
    src: '/images/features/resume-interview.webp',
    alt: 'Structured ATS resume layout and AI mock interview coaching waveform illustration',
    attribution: 'Custom CareerAI Feature Vector Illustration'
  }
} as const;

export const CAREER_DOMAIN_IMAGES: Record<string, MediaAsset> = {
  'ai-ml-engineer': {
    src: '/images/careers/ai-ml-engineer.webp',
    alt: 'Artificial Intelligence and Machine Learning Engineering geometric neural network visualization',
    attribution: 'Custom CareerAI Domain Asset'
  },
  'data-scientist': {
    src: '/images/careers/data-scientist.webp',
    alt: 'Data Science predictive statistical distributions and volumetric scatter plots',
    attribution: 'Custom CareerAI Domain Asset'
  },
  'software-developer': {
    src: '/images/careers/software-developer.webp',
    alt: 'Full-stack software development workstation and modular API blocks illustration',
    attribution: 'Custom CareerAI Domain Asset'
  },
  'cloud-engineer': {
    src: '/images/careers/cloud-engineer.webp',
    alt: 'Cloud engineering infrastructure containers and distributed cluster architecture',
    attribution: 'Custom CareerAI Domain Asset'
  },
  'cybersecurity-specialist': {
    src: '/images/careers/cybersecurity-specialist.webp',
    alt: 'Cybersecurity geometric digital protection shield over encrypted lattice',
    attribution: 'Custom CareerAI Domain Asset'
  },
  'data-analyst': {
    src: '/images/careers/data-analyst.webp',
    alt: 'Business intelligence bar metrics, trend curves, and KPI breakdown graphic',
    attribution: 'Custom CareerAI Vector Domain Illustration'
  },
  'business-analyst': {
    src: '/images/careers/business-analyst.webp',
    alt: 'Enterprise business workflow strategy nodes and digital decision pathway',
    attribution: 'Custom CareerAI Vector Domain Illustration'
  },
  'mechanical-engineer': {
    src: '/images/careers/mechanical-engineer.webp',
    alt: 'Mechanical engineering precision gear kinematics and robotic actuator diagram',
    attribution: 'Custom CareerAI Vector Domain Illustration'
  },
  'electronics-engineer': {
    src: '/images/careers/electronics-engineer.webp',
    alt: 'Semiconductor VLSI microprocessor die and digital circuit trace layout',
    attribution: 'Custom CareerAI Vector Domain Illustration'
  },
  'civil-engineer': {
    src: '/images/careers/civil-engineer.webp',
    alt: 'Civil engineering suspension bridge span and structural vector wireframe',
    attribution: 'Custom CareerAI Vector Domain Illustration'
  },
  'healthcare-professional': {
    src: '/images/careers/healthcare-professional.webp',
    alt: 'Healthcare and biotechnology DNA double helix beside biomedical diagnostic waveform',
    attribution: 'Custom CareerAI Vector Domain Illustration'
  },
  'finance-professional': {
    src: '/images/careers/finance-professional.webp',
    alt: 'Corporate finance candlestick valuation series and quantitative growth trajectory',
    attribution: 'Custom CareerAI Vector Domain Illustration'
  }
};

export const COURSE_DOMAIN_IMAGES: Record<string, MediaAsset> = {
  'AI & Data': {
    src: '/images/courses/ai-data.webp',
    alt: 'AI and Data Science course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  'Tech & Eng': {
    src: '/images/courses/tech-eng.webp',
    alt: 'Software and full-stack engineering course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  Cloud: {
    src: '/images/courses/cloud.webp',
    alt: 'Cloud computing and DevOps course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  Security: {
    src: '/images/courses/security.webp',
    alt: 'Cybersecurity and defense engineering course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  Analytics: {
    src: '/images/courses/analytics.webp',
    alt: 'Business intelligence and data analytics course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  Business: {
    src: '/images/courses/business.webp',
    alt: 'Business analysis and management course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  'Core Eng': {
    src: '/images/courses/core-eng.webp',
    alt: 'Mechanical and civil core engineering course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  Hardware: {
    src: '/images/courses/hardware.webp',
    alt: 'Semiconductor VLSI and embedded hardware course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  Medical: {
    src: '/images/courses/medical.webp',
    alt: 'Clinical healthcare and biotechnology course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  },
  Finance: {
    src: '/images/courses/finance.webp',
    alt: 'Financial modeling and corporate finance course pathway illustration',
    attribution: 'Custom CareerAI Vector Course Asset'
  }
};

export function getCareerAsset(slug: string): MediaAsset {
  return CAREER_DOMAIN_IMAGES[slug] || PLATFORM_IMAGES.randomForestMl;
}

export function getCourseAsset(domain: string): MediaAsset {
  return COURSE_DOMAIN_IMAGES[domain] || PLATFORM_IMAGES.skillGapRadar;
}
