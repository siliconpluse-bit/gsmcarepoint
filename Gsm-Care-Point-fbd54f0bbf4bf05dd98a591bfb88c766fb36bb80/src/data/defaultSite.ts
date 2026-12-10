export type CourseIconKey = 'smartphone' | 'wrench' | 'laptop' | 'cpu' | 'shield' | 'zap';
export type ContactIconKey = 'whatsapp' | 'youtube' | 'globe' | 'phone' | 'mail';
export type HeroLayoutStyle = 'ocean-glow' | 'diagonal-split' | 'midnight-minimal' | 'tech-grid';
export type CardRadiusStyle = 'sharp' | 'rounded' | 'soft';
export type FontPairingStyle = 'jakarta-dm' | 'space-inter' | 'outfit-dm';

export interface DesignPreset {
  id: string;
  name: string;
  primaryColor: string;
  deepColor: string;
  midColor: string;
  accentColor: string;
  accentSoftColor: string;
  surfaceColor: string;
  heroLayout: HeroLayoutStyle;
  cardRadius: CardRadiusStyle;
  fontPairing: FontPairingStyle;
}

export interface StatItem {
  id: string;
  title: string;
  subtitle: string;
}

export interface CourseItem {
  id: string;
  level: string;
  title: string;
  description: string;
  footerLabel: string;
  fee: string;
  icon: CourseIconKey;
}

export interface VideoItem {
  id: string;
  courseId?: string;
  title: string;
  description: string;
  category: string;
  access: 'Free Preview' | 'Enrolled Students';
  isUnlocked: boolean;
  allowedGmails?: string[];
  sourceType: 'upload' | 'url';
  url?: string;
  fileName?: string;
  fileSize?: number;
  createdAt: string;
}

export interface ContactCardItem {
  id: string;
  title: string;
  description: string;
  url: string;
  icon: ContactIconKey;
}

export interface SocialLinkItem {
  id: string;
  label: string;
  url: string;
}

export interface SiteContent {
  brandName: string;
  brandTagline: string;
  adminPin: string;
  adminSmsNumber: string;
  whatsappNumber: string;
  navCtaLabel: string;
  heroEyebrow: string;
  heroHeadlineLine1: string;
  heroHeadlineAccent: string;
  heroHeadlineLine3: string;
  heroDescription: string;
  heroPrimaryCta: string;
  heroSecondaryCta: string;
  heroNote: string;
  heroBadgeTitle: string;
  heroBadgeSubtitle: string;
  heroFloatingLabel: string;
  heroFloatingCaption: string;
  stats: StatItem[];
  coursesKicker: string;
  coursesHeading: string;
  coursesSubheading: string;
  courses: CourseItem[];
  allCoursesEnabled: boolean;
  allCoursesTitle: string;
  allCoursesFee: string;
  allCoursesAccess: string;
  allCoursesDescription: string;
  videosKicker: string;
  videosHeading: string;
  videosSubheading: string;
  videos: VideoItem[];
  allowedGmails: string[];
  aboutKicker: string;
  aboutHeading: string;
  aboutDescription: string;
  aboutFeatures: string[];
  admissionEyebrow: string;
  admissionHeading: string;
  admissionBody1: string;
  admissionBody2: string;
  admissionFormTitle: string;
  admissionButtonLabel: string;
  admissionNote: string;
  bkashNumber: string;
  bkashType: string;
  bkashInstruction: string;
  contactKicker: string;
  contactHeading: string;
  contactSubheading: string;
  contactCards: ContactCardItem[];
  socialLinks: SocialLinkItem[];
  copyrightHolder: string;
  activeDesign: DesignPreset;
  savedDesigns: DesignPreset[];
}

export const BUILT_IN_DESIGNS: DesignPreset[] = [
  {
    id: 'ocean-navy',
    name: 'Ocean Navy & Cyan',
    primaryColor: '#071b35',
    deepColor: '#06172d',
    midColor: '#0c2b50',
    accentColor: '#18c6d9',
    accentSoftColor: '#7ceaf1',
    surfaceColor: '#f4f8fc',
    heroLayout: 'ocean-glow',
    cardRadius: 'rounded',
    fontPairing: 'jakarta-dm',
  },
  {
    id: 'emerald-lab',
    name: 'Emerald Repair Lab',
    primaryColor: '#052e23',
    deepColor: '#032018',
    midColor: '#0a4a39',
    accentColor: '#10b981',
    accentSoftColor: '#6ee7b7',
    surfaceColor: '#f2fbf7',
    heroLayout: 'diagonal-split',
    cardRadius: 'rounded',
    fontPairing: 'space-inter',
  },
  {
    id: 'crimson-hardware',
    name: 'Crimson Hardware Pro',
    primaryColor: '#1f0d1b',
    deepColor: '#140812',
    midColor: '#3a1631',
    accentColor: '#f43f5e',
    accentSoftColor: '#fda4af',
    surfaceColor: '#fdf5f8',
    heroLayout: 'tech-grid',
    cardRadius: 'sharp',
    fontPairing: 'outfit-dm',
  },
  {
    id: 'royal-gold',
    name: 'Royal Indigo & Gold',
    primaryColor: '#0f1738',
    deepColor: '#090e26',
    midColor: '#1c295c',
    accentColor: '#f59e0b',
    accentSoftColor: '#fcd34d',
    surfaceColor: '#faf8f2',
    heroLayout: 'midnight-minimal',
    cardRadius: 'soft',
    fontPairing: 'jakarta-dm',
  },
  {
    id: 'carbon-sky',
    name: 'Carbon Slate & Sky',
    primaryColor: '#111827',
    deepColor: '#090d16',
    midColor: '#1f2937',
    accentColor: '#38bdf8',
    accentSoftColor: '#bae6fd',
    surfaceColor: '#f4f7fa',
    heroLayout: 'tech-grid',
    cardRadius: 'rounded',
    fontPairing: 'space-inter',
  },
];

function clampByte(n: number): number {
  return Math.max(0, Math.min(255, Math.round(n)));
}

export function adjustHex(hex: string, factor: number): string {
  const clean = hex.replace('#', '');
  if (!/^[0-9a-fA-F]{6}$/.test(clean)) return hex;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const apply = (c: number) =>
    factor >= 0 ? clampByte(c + (255 - c) * factor) : clampByte(c * (1 + factor));
  const toHex = (c: number) => apply(c).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

export const STORAGE_KEY = 'gsm_care_point_site_v1';
export const ADMIN_SESSION_KEY = 'gsm_care_point_admin_unlocked_v1';
export const STUDENT_GMAIL_SESSION_KEY = 'gsm_care_point_student_gmail_v1';

export const DEFAULT_SITE_CONTENT: SiteContent = {
  brandName: 'GSM CARE POINT',
  brandTagline: 'MOBILE REPAIR • LEARN • GROW',
  adminPin: '3851',
  adminSmsNumber: '01301883851',
  whatsappNumber: '8801301883851',
  navCtaLabel: 'Apply Now',
  heroEyebrow: 'YOUR SKILL. YOUR FUTURE.',
  heroHeadlineLine1: 'Learn Skills.',
  heroHeadlineAccent: 'Repair Better.',
  heroHeadlineLine3: 'Build Your Future.',
  heroDescription:
    'Welcome to GSM CARE POINT — learn practical mobile phone servicing and repair skills with a clear, step-by-step learning experience.',
  heroPrimaryCta: 'Explore Courses',
  heroSecondaryCta: 'Discover Our Academy',
  heroNote: 'PRACTICAL LEARNING • SKILL DEVELOPMENT • STUDENT SUPPORT',
  heroBadgeTitle: 'GSM',
  heroBadgeSubtitle: 'CARE POINT',
  heroFloatingLabel: 'Service Lab',
  heroFloatingCaption: 'Mobile repair & support',
  stats: [
    {
      id: 'stat-1',
      title: 'Practical',
      subtitle: 'Skill-focused learning',
    },
    {
      id: 'stat-2',
      title: 'Beginner',
      subtitle: 'Friendly lessons',
    },
    {
      id: 'stat-3',
      title: 'Support',
      subtitle: 'Guidance for learners',
    },
  ],
  coursesKicker: 'What you can learn',
  coursesHeading: 'Explore Our Training Programs',
  coursesSubheading:
    'Build a strong foundation and develop useful skills through structured mobile servicing topics.',
  courses: [
    {
      id: 'course-1',
      level: 'Beginner Level',
      title: 'Mobile Hardware Basics',
      description:
        'Understand phone components, tools, safe handling, basic diagnosis and common hardware concepts.',
      footerLabel: 'Foundation course',
      fee: '৳2,000',
      icon: 'smartphone',
    },
    {
      id: 'course-2',
      level: 'Skill Development',
      title: 'Mobile Repair & Troubleshooting',
      description:
        'Learn a structured approach to identifying common phone faults and understanding repair workflows.',
      footerLabel: 'Practical topics',
      fee: '৳3,000',
      icon: 'wrench',
    },
    {
      id: 'course-3',
      level: 'Software Basics',
      title: 'Mobile Software Concepts',
      description:
        'Explore operating-system basics, software diagnosis, updates, backups and responsible device support.',
      footerLabel: 'Core concepts',
      fee: '৳2,000',
      icon: 'laptop',
    },
  ],
  allCoursesEnabled: true,
  allCoursesTitle: 'All Courses — Complete Access',
  allCoursesFee: '৳3,000',
  allCoursesAccess: 'Long-term learning access',
  allCoursesDescription:
    'Take all hardware, repair & troubleshooting, and software programs together at one price with long-term access via bKash.',
  videosKicker: 'Academy Video Library',
  videosHeading: 'Watch Repair Lessons & Demos',
  videosSubheading:
    'Explore step-by-step mobile servicing demonstrations, hardware guides, and troubleshooting lessons.',
  videos: [],
  allowedGmails: [],
  aboutKicker: 'About GSM CARE POINT',
  aboutHeading: 'Skills That Move You Forward.',
  aboutDescription:
    'GSM CARE POINT is designed around practical knowledge, clear explanations and a supportive learning environment. Whether you are starting from zero or strengthening your understanding, take the next step with confidence.',
  aboutFeatures: [
    'Beginner-friendly approach',
    'Structured learning topics',
    'Mobile-focused skills',
    'Student enquiry support',
  ],
  admissionEyebrow: 'SMS ADMISSION & PAYMENT',
  admissionHeading: 'Enroll & Send Payment via SMS',
  admissionBody1:
    'Select a course or take All Courses Complete Access, complete bKash Send Money to our SIM, and send your payment details directly via SMS.',
  admissionBody2:
    'Every student admission and bKash transfer TrxID is prepared as an instant SMS post straight to our admin SIM.',
  admissionFormTitle: 'SMS Admission & bKash Payment',
  admissionButtonLabel: 'Send Payment & Enquiry via SMS',
  admissionNote:
    'Prepares a ready-to-send SMS to our admin SIM with your course, phone number, and bKash TrxID details.',
  bkashNumber: '01301883851',
  bkashType: 'bKash Send Money & Admin Payment SMS',
  bkashInstruction:
    'Send your admission or course fee via bKash Send Money to this SIM, then enter your Sender No. & TrxID to send the payment SMS to our admin.',
  contactKicker: 'Get in touch',
  contactHeading: 'Contact GSM CARE POINT',
  contactSubheading:
    'Connect with us for course details, admission information and general enquiries.',
  contactCards: [
    {
      id: 'contact-whatsapp',
      title: 'WhatsApp',
      description: 'Chat with us about courses and admission.',
      url: '',
      icon: 'whatsapp',
    },
    {
      id: 'contact-youtube',
      title: 'YouTube',
      description: 'Learning videos and mobile repair content.',
      url: '',
      icon: 'youtube',
    },
    {
      id: 'contact-social',
      title: 'Social Media',
      description: 'Follow our updates and announcements.',
      url: '',
      icon: 'globe',
    },
  ],
  socialLinks: [
    {id: 'social-whatsapp', label: 'WhatsApp', url: ''},
    {id: 'social-facebook', label: 'Facebook', url: ''},
    {id: 'social-youtube', label: 'YouTube', url: ''},
    {id: 'social-tiktok', label: 'TikTok', url: ''},
  ],
  copyrightHolder: 'GSM CARE POINT',
  activeDesign: BUILT_IN_DESIGNS[0],
  savedDesigns: [],
};
