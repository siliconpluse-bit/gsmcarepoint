import React, {useEffect, useMemo, useState} from 'react';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  Copy,
  Cpu,
  Download,
  Facebook,
  Film,
  Globe,
  Instagram,
  Laptop,
  Link2,
  Lock,
  Mail,
  Menu,
  MessageCircle,
  Music2,
  Palette,
  PencilLine,
  Phone,
  Play,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  Unlock,
  Upload,
  Video,
  Wallet,
  Wrench,
  X,
  Youtube,
  Zap,
} from 'lucide-react';
import {EditorDrawer, type EditorTab} from './components/EditorDrawer';
import {
  ADMIN_SESSION_KEY,
  BUILT_IN_DESIGNS,
  DEFAULT_SITE_CONTENT,
  STORAGE_KEY,
  STUDENT_GMAIL_SESSION_KEY,
  type CardRadiusStyle,
  type ContactIconKey,
  type CourseIconKey,
  type CourseItem,
  type HeroLayoutStyle,
  type SiteContent,
  type VideoItem,
} from './data/defaultSite';
import {generateStandaloneHtml} from './utils/exportHtml';
import {
  MAX_VIDEOS_PER_COURSE,
  buildProtectedMediaUrl,
  captureVideoThumbnail,
  deleteServerVideo,
  deleteVideoBlob,
  extractYouTubeId,
  formatFileSize,
  getVideoBlob,
  getVideoThumbnail,
  saveVideoBlob,
  saveVideoThumbnail,
  uploadThumbnailToServer,
  uploadVideoToServer,
} from './utils/videoStorage';

const ADMIN_PIN_SESSION_KEY = 'gsm_care_point_admin_pin_v1';

function CourseIcon({icon}: {icon: CourseIconKey}) {
  const props = {className: 'h-12 w-12 text-white stroke-[1.6]'};
  switch (icon) {
    case 'smartphone':
      return <Smartphone {...props} />;
    case 'wrench':
      return <Wrench {...props} />;
    case 'laptop':
      return <Laptop {...props} />;
    case 'cpu':
      return <Cpu {...props} />;
    case 'shield':
      return <ShieldCheck {...props} />;
    case 'zap':
      return <Zap {...props} />;
  }
}

function ContactIcon({icon}: {icon: ContactIconKey}) {
  switch (icon) {
    case 'whatsapp':
      return <MessageCircle className="h-6 w-6 text-[#16A34A]" />;
    case 'youtube':
      return <Youtube className="h-6 w-6 text-[#FF0000]" />;
    case 'phone':
      return <Phone className="h-6 w-6 text-[#0EA5E9]" />;
    case 'mail':
      return <Mail className="h-6 w-6 text-[#6366F1]" />;
    default:
      return <Globe className="h-6 w-6 text-[#1877F2]" />;
  }
}

function getContactIconBoxClass(icon: ContactIconKey): string {
  const base = 'mx-auto mb-3.5 grid h-12 w-12 place-items-center rounded-2xl border';
  switch (icon) {
    case 'whatsapp':
      return `${base} border-[#22C55E]/25 bg-[#22C55E]/10`;
    case 'youtube':
      return `${base} border-[#FF0000]/20 bg-[#FF0000]/10`;
    case 'phone':
      return `${base} border-[#0EA5E9]/25 bg-[#0EA5E9]/10`;
    case 'mail':
      return `${base} border-[#6366F1]/25 bg-[#6366F1]/10`;
    default:
      return `${base} border-[#1877F2]/20 bg-[#1877F2]/10`;
  }
}

function getSocialTheme(label: string) {
  const key = label.trim().toLowerCase();
  if (key.includes('whatsapp')) {
    return {
      classes:
        'border-emerald-400/35 bg-emerald-500/15 text-emerald-100 hover:border-emerald-400 hover:bg-emerald-500/25 hover:text-white',
      icon: <MessageCircle className="h-3.5 w-3.5 text-emerald-400" />,
    };
  }
  if (key.includes('facebook')) {
    return {
      classes:
        'border-blue-400/35 bg-blue-500/15 text-blue-100 hover:border-blue-400 hover:bg-blue-500/25 hover:text-white',
      icon: <Facebook className="h-3.5 w-3.5 text-blue-400" />,
    };
  }
  if (key.includes('youtube')) {
    return {
      classes:
        'border-rose-400/35 bg-rose-500/15 text-rose-100 hover:border-rose-400 hover:bg-rose-500/25 hover:text-white',
      icon: <Youtube className="h-3.5 w-3.5 text-rose-400" />,
    };
  }
  if (key.includes('tiktok')) {
    return {
      classes:
        'border-teal-300/35 bg-teal-400/15 text-teal-100 hover:border-teal-300 hover:bg-teal-400/25 hover:text-white',
      icon: <Music2 className="h-3.5 w-3.5 text-teal-300" />,
    };
  }
  if (key.includes('instagram')) {
    return {
      classes:
        'border-pink-400/35 bg-pink-500/15 text-pink-100 hover:border-pink-400 hover:bg-pink-500/25 hover:text-white',
      icon: <Instagram className="h-3.5 w-3.5 text-pink-400" />,
    };
  }
  return {
    classes:
      'border-cyan/35 bg-cyan/15 text-cyan-soft hover:border-cyan hover:bg-cyan/25 hover:text-white',
    icon: <Globe className="h-3.5 w-3.5 text-cyan" />,
  };
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function formatSmsTarget(raw: string): string {
  const digits = raw.replace(/[^0-9]/g, '');
  if (!digits) return '+8801301883851';
  if (digits.startsWith('88')) return `+${digits}`;
  if (digits.startsWith('0')) return `+88${digits}`;
  return `+${digits}`;
}

function getHeroSectionClass(layout: HeroLayoutStyle): string {
  switch (layout) {
    case 'diagonal-split':
      return 'relative overflow-hidden bg-[linear-gradient(135deg,var(--color-navy-deep)_0%,var(--color-navy)_55%,var(--color-navy-mid)_100%)] text-white';
    case 'midnight-minimal':
      return 'relative overflow-hidden bg-navy-deep text-white';
    case 'tech-grid':
      return 'relative overflow-hidden bg-navy-deep text-white';
    default:
      return 'relative overflow-hidden bg-[radial-gradient(circle_at_80%_25%,var(--color-navy-mid)_0,transparent_42%),linear-gradient(120deg,var(--color-navy-deep),var(--color-navy)_65%,var(--color-navy-mid))] text-white';
  }
}

function getCardRadiusClass(radius: CardRadiusStyle): string {
  switch (radius) {
    case 'sharp':
      return 'rounded-[10px]';
    case 'soft':
      return 'rounded-[26px]';
    default:
      return 'rounded-[18px]';
  }
}

function loadSavedSite(): SiteContent {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SITE_CONTENT;
    const parsed = JSON.parse(raw) as Partial<SiteContent>;
    const migratedButton =
      !parsed.admissionButtonLabel || parsed.admissionButtonLabel === 'Send Enquiry via WhatsApp'
        ? DEFAULT_SITE_CONTENT.admissionButtonLabel
        : parsed.admissionButtonLabel;
    const migratedEyebrow =
      !parsed.admissionEyebrow || parsed.admissionEyebrow === 'START YOUR JOURNEY'
        ? DEFAULT_SITE_CONTENT.admissionEyebrow
        : parsed.admissionEyebrow;
    const migratedFormTitle =
      !parsed.admissionFormTitle || parsed.admissionFormTitle === 'Student Admission Enquiry'
        ? DEFAULT_SITE_CONTENT.admissionFormTitle
        : parsed.admissionFormTitle;
    const migratedNote =
      !parsed.admissionNote ||
      parsed.admissionNote.includes('WhatsApp message')
        ? DEFAULT_SITE_CONTENT.admissionNote
        : parsed.admissionNote;

    const savedCourses =
      Array.isArray(parsed.courses) && parsed.courses.length
        ? parsed.courses.map((c, idx) => ({
            ...c,
            fee: c.fee ?? DEFAULT_SITE_CONTENT.courses[idx]?.fee ?? '৳2,000',
          }))
        : DEFAULT_SITE_CONTENT.courses;

    const migratedVideos: VideoItem[] = Array.isArray(parsed.videos)
      ? parsed.videos.map((v) => {
          const matchedCourse = v.courseId
            ? savedCourses.find((c) => c.id === v.courseId)
            : savedCourses.find(
                (c) => c.title.trim().toLowerCase() === (v.category || '').trim().toLowerCase(),
              );
          return {
            ...v,
            courseId: v.courseId ?? matchedCourse?.id,
            isUnlocked: typeof v.isUnlocked === 'boolean' ? v.isUnlocked : false,
          };
        })
      : DEFAULT_SITE_CONTENT.videos;

    return {
      ...DEFAULT_SITE_CONTENT,
      ...parsed,
      adminPin: parsed.adminPin?.trim() || DEFAULT_SITE_CONTENT.adminPin,
      adminSmsNumber:
        !parsed.adminSmsNumber || parsed.adminSmsNumber.includes('X')
          ? parsed.bkashNumber || DEFAULT_SITE_CONTENT.adminSmsNumber
          : parsed.adminSmsNumber,
      whatsappNumber:
        !parsed.whatsappNumber || parsed.whatsappNumber.includes('X')
          ? DEFAULT_SITE_CONTENT.whatsappNumber
          : parsed.whatsappNumber,
      bkashNumber: parsed.bkashNumber ?? DEFAULT_SITE_CONTENT.bkashNumber,
      bkashType:
        !parsed.bkashType || parsed.bkashType === 'bKash Send Money (Personal)'
          ? DEFAULT_SITE_CONTENT.bkashType
          : parsed.bkashType,
      bkashInstruction: parsed.bkashInstruction ?? DEFAULT_SITE_CONTENT.bkashInstruction,
      admissionEyebrow: migratedEyebrow,
      admissionFormTitle: migratedFormTitle,
      admissionButtonLabel: migratedButton,
      admissionNote: migratedNote,
      allCoursesEnabled:
        typeof parsed.allCoursesEnabled === 'boolean'
          ? parsed.allCoursesEnabled
          : DEFAULT_SITE_CONTENT.allCoursesEnabled,
      allCoursesTitle: parsed.allCoursesTitle ?? DEFAULT_SITE_CONTENT.allCoursesTitle,
      allCoursesFee: parsed.allCoursesFee ?? DEFAULT_SITE_CONTENT.allCoursesFee,
      allCoursesAccess: parsed.allCoursesAccess ?? DEFAULT_SITE_CONTENT.allCoursesAccess,
      allCoursesDescription:
        parsed.allCoursesDescription ?? DEFAULT_SITE_CONTENT.allCoursesDescription,
      stats: Array.isArray(parsed.stats) && parsed.stats.length ? parsed.stats : DEFAULT_SITE_CONTENT.stats,
      courses: savedCourses,
      aboutFeatures:
        Array.isArray(parsed.aboutFeatures) && parsed.aboutFeatures.length
          ? parsed.aboutFeatures
          : DEFAULT_SITE_CONTENT.aboutFeatures,
      contactCards:
        Array.isArray(parsed.contactCards) && parsed.contactCards.length
          ? parsed.contactCards
          : DEFAULT_SITE_CONTENT.contactCards,
      socialLinks:
        Array.isArray(parsed.socialLinks) && parsed.socialLinks.length
          ? parsed.socialLinks
          : DEFAULT_SITE_CONTENT.socialLinks,
      videosKicker: parsed.videosKicker ?? DEFAULT_SITE_CONTENT.videosKicker,
      videosHeading: parsed.videosHeading ?? DEFAULT_SITE_CONTENT.videosHeading,
      videosSubheading: parsed.videosSubheading ?? DEFAULT_SITE_CONTENT.videosSubheading,
      videos: migratedVideos,
      allowedGmails: Array.isArray(parsed.allowedGmails)
        ? Array.from(
            new Set(
              parsed.allowedGmails
                .map((g) => (typeof g === 'string' ? g.trim().toLowerCase() : ''))
                .filter(Boolean),
            ),
          )
        : DEFAULT_SITE_CONTENT.allowedGmails,
      activeDesign: (() => {
        const bgRestoreKey = 'gsm_care_point_bg_restored_v2';
        if (localStorage.getItem(bgRestoreKey) !== '1') {
          localStorage.removeItem('gsm_care_point_bg_restored_v1');
          localStorage.setItem(bgRestoreKey, '1');
          return BUILT_IN_DESIGNS[0];
        }
        return parsed.activeDesign?.primaryColor ? parsed.activeDesign : BUILT_IN_DESIGNS[0];
      })(),
      savedDesigns: Array.isArray(parsed.savedDesigns) ? parsed.savedDesigns : [],
    };
  } catch {
    return DEFAULT_SITE_CONTENT;
  }
}

interface ModalState {
  title: string;
  description: string;
  smsHref?: string;
  smsTargetDisplay?: string;
  messagePreview?: string;
  editTab?: EditorTab;
}

export default function App() {
  const [site, setSite] = useState<SiteContent>(loadSavedSite);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [isAdminUnlocked, setIsAdminUnlocked] = useState<boolean>(() => {
    try {
      return (
        sessionStorage.getItem(ADMIN_SESSION_KEY) === '1' &&
        Boolean(sessionStorage.getItem(ADMIN_PIN_SESSION_KEY))
      );
    } catch {
      return false;
    }
  });
  const [adminAuthPin, setAdminAuthPin] = useState<string>(() => {
    try {
      return sessionStorage.getItem(ADMIN_PIN_SESSION_KEY) || '';
    } catch {
      return '';
    }
  });
  const [serverHasRestrictedVideos, setServerHasRestrictedVideos] = useState(false);
  const [serverVerifiedStudent, setServerVerifiedStudent] = useState(false);
  const [serverHydrated, setServerHydrated] = useState(false);
  const [pinModalOpen, setPinModalOpen] = useState(false);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorTab, setEditorTab] = useState<EditorTab>('design');
  const [isExporting, setIsExporting] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  // Form state
  const [studentName, setStudentName] = useState('');
  const [studentPhone, setStudentPhone] = useState('');
  const [studentAdmissionGmail, setStudentAdmissionGmail] = useState('');
  const [courseChoice, setCourseChoice] = useState('');
  const [bkashSender, setBkashSender] = useState('');
  const [bkashTrxId, setBkashTrxId] = useState('');
  const [bkashAmount, setBkashAmount] = useState('');
  const [studentMessage, setStudentMessage] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [modal, setModal] = useState<ModalState | null>(null);
  const [copied, setCopied] = useState(false);
  const [bkashCopied, setBkashCopied] = useState(false);
  const [videoCategoryFilter, setVideoCategoryFilter] = useState<string>('All');
  const [activeVideo, setActiveVideo] = useState<VideoItem | null>(null);
  const [activeCourseId, setActiveCourseId] = useState<string | null>(null);
  const [videoThumbUrls, setVideoThumbUrls] = useState<Record<string, string>>({});
  const [activeVideoUrl, setActiveVideoUrl] = useState<string | null>(null);
  const [activeVideoLoading, setActiveVideoLoading] = useState(false);
  const [courseUploadBusyId, setCourseUploadBusyId] = useState<string | null>(null);
  const [courseUploadProgress, setCourseUploadProgress] = useState<string | null>(null);
  const [courseUploadError, setCourseUploadError] = useState<string | null>(null);
  const [courseQuickUrl, setCourseQuickUrl] = useState('');
  const [courseQuickTitle, setCourseQuickTitle] = useState('');
  const [studentGmail, setStudentGmail] = useState<string>(() => {
    try {
      return (sessionStorage.getItem(STUDENT_GMAIL_SESSION_KEY) || '').trim().toLowerCase();
    } catch {
      return '';
    }
  });
  const [studentGmailInput, setStudentGmailInput] = useState('');
  const [studentGmailError, setStudentGmailError] = useState<string | null>(null);
  const [studentLoginModalOpen, setStudentLoginModalOpen] = useState(false);
  const [ownerGmailInput, setOwnerGmailInput] = useState('');
  const [ownerGmailError, setOwnerGmailError] = useState<string | null>(null);

  const handleCopyBkash = async () => {
    try {
      await navigator.clipboard.writeText(site.bkashNumber.trim());
      setBkashCopied(true);
      window.setTimeout(() => setBkashCopied(false), 2000);
    } catch {
      setBkashCopied(false);
    }
  };

  // Sync site edits to localStorage & document title (only full admin cache or public site when not student)
  useEffect(() => {
    try {
      if (isAdminUnlocked || !serverHydrated) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(site));
      }
    } catch {
      // Ignore storage quota issues
    }
    document.title = `${site.brandName} | Mobile Repair Academy`;
  }, [site, isAdminUnlocked, serverHydrated]);

  // Fetch shared website data & authorized videos from server across all devices
  useEffect(() => {
    let active = true;

    async function syncFromServer() {
      try {
        const headers: Record<string, string> = {};
        if (isAdminUnlocked && adminAuthPin) {
          headers['x-admin-pin'] = adminAuthPin;
        } else if (studentGmail) {
          headers['x-student-gmail'] = studentGmail;
        }
        const res = await fetch('/api/site', {headers, cache: 'no-store'});
        if (!res.ok || !active) return;
        const payload = (await res.json()) as {
          exists: boolean;
          role: 'admin' | 'student' | 'public';
          hasRestrictedVideos?: boolean;
          site: Partial<SiteContent> | null;
        };
        if (!active) return;
        setServerHasRestrictedVideos(Boolean(payload.hasRestrictedVideos));
        setServerVerifiedStudent(payload.role === 'student');

        if (payload.exists && payload.site) {
          const remote = payload.site;
          setSite((prev) => ({
            ...DEFAULT_SITE_CONTENT,
            ...prev,
            ...remote,
            adminPin:
              payload.role === 'admin' && remote.adminPin
                ? remote.adminPin
                : prev.adminPin,
            allowedGmails:
              payload.role === 'admin' && Array.isArray(remote.allowedGmails)
                ? remote.allowedGmails
                : payload.role === 'admin'
                  ? prev.allowedGmails
                  : [],
            videos: Array.isArray(remote.videos) ? remote.videos : [],
          }));
        } else if (!payload.exists && isAdminUnlocked && adminAuthPin) {
          // Initialize server with owner's existing local site & videos
          await fetch('/api/site', {
            method: 'PUT',
            headers: {
              'Content-Type': 'application/json',
              'x-admin-pin': adminAuthPin,
            },
            body: JSON.stringify(site),
          });
        }

        // Migrate any local IndexedDB video files missing on the server when admin is unlocked
        if (isAdminUnlocked && adminAuthPin) {
          const currentVideos =
            payload.exists && Array.isArray(payload.site?.videos)
              ? payload.site.videos
              : site.videos;
          const uploadVideos = currentVideos.filter((v) => v.sourceType === 'upload');
          if (uploadVideos.length > 0) {
            const ids = uploadVideos.map((v) => v.id).join(',');
            const existsRes = await fetch(`/api/videos/exists?ids=${encodeURIComponent(ids)}`, {
              headers: {'x-admin-pin': adminAuthPin},
            });
            if (existsRes.ok) {
              const existsData = (await existsRes.json()) as {existingIds?: string[]};
              const onServer = new Set(existsData.existingIds || []);
              for (const vid of uploadVideos) {
                if (!onServer.has(vid.id)) {
                  const blob = await getVideoBlob(vid.id).catch(() => null);
                  if (blob) {
                    await uploadVideoToServer(
                      vid.id,
                      blob,
                      vid.fileName || `${vid.title}.mp4`,
                      adminAuthPin,
                    );
                  }
                  const thumb = await getVideoThumbnail(vid.id).catch(() => null);
                  if (thumb) {
                    await uploadThumbnailToServer(vid.id, thumb, adminAuthPin);
                  }
                }
              }
            }
          }
        }
      } catch {
        // Offline / static export fallback uses local state
      } finally {
        if (active) setServerHydrated(true);
      }
    }

    void syncFromServer();
    return () => {
      active = false;
    };
  }, [isAdminUnlocked, adminAuthPin, studentGmail]);

  // Persist admin edits to server automatically
  useEffect(() => {
    if (!isAdminUnlocked || !adminAuthPin || !serverHydrated) return;
    const timer = window.setTimeout(() => {
      void fetch('/api/site', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': adminAuthPin,
        },
        body: JSON.stringify(site),
      })
        .then((res) => {
          const nextPin = site.adminPin.trim();
          if (res.ok && nextPin && nextPin !== adminAuthPin) {
            setAdminAuthPin(nextPin);
            try {
              sessionStorage.setItem(ADMIN_PIN_SESSION_KEY, nextPin);
            } catch {
              // Ignore
            }
          }
        })
        .catch(() => {});
    }, 250);
    return () => window.clearTimeout(timer);
  }, [site, isAdminUnlocked, adminAuthPin, serverHydrated]);

  // Apply dynamic website design tokens across CSS custom properties
  useEffect(() => {
    const root = document.documentElement.style;
    const design = site.activeDesign;
    root.setProperty('--color-navy', design.primaryColor);
    root.setProperty('--color-navy-deep', design.deepColor);
    root.setProperty('--color-navy-mid', design.midColor);
    root.setProperty('--color-cyan', design.accentColor);
    root.setProperty('--color-cyan-soft', design.accentSoftColor);
    root.setProperty('--color-paper', design.surfaceColor);

    if (design.fontPairing === 'space-inter') {
      root.setProperty('--font-display', '"Space Grotesk", ui-sans-serif, system-ui, sans-serif');
      root.setProperty('--font-sans', '"Inter", ui-sans-serif, system-ui, sans-serif');
    } else if (design.fontPairing === 'outfit-dm') {
      root.setProperty('--font-display', '"Outfit", ui-sans-serif, system-ui, sans-serif');
      root.setProperty('--font-sans', '"DM Sans", ui-sans-serif, system-ui, sans-serif');
    } else {
      root.setProperty(
        '--font-display',
        '"Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif',
      );
      root.setProperty('--font-sans', '"DM Sans", ui-sans-serif, system-ui, sans-serif');
    }
  }, [site.activeDesign]);

  // Private owner trigger via Ctrl/Cmd+Shift+A or #admin / ?admin=1
  useEffect(() => {
    const checkAdminRoute = () => {
      const wantsAdmin =
        window.location.hash === '#admin' ||
        new URLSearchParams(window.location.search).get('admin') === '1';
      if (wantsAdmin) {
        if (isAdminUnlocked) {
          setEditorOpen(true);
        } else {
          setPinModalOpen(true);
        }
      }
    };
    checkAdminRoute();
    window.addEventListener('hashchange', checkAdminRoute);

    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.shiftKey && e.key.toLowerCase() === 'a') {
        e.preventDefault();
        if (isAdminUnlocked) {
          setEditorOpen((prev) => !prev);
        } else {
          setPinError(null);
          setPinInput('');
          setPinModalOpen(true);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('hashchange', checkAdminRoute);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isAdminUnlocked]);

  const normalizedAllowedGmails = useMemo(
    () =>
      Array.from(
        new Set(site.allowedGmails.map((g) => g.trim().toLowerCase()).filter(Boolean)),
      ),
    [site.allowedGmails],
  );

  const isApprovedStudent = Boolean(
    studentGmail &&
      (serverVerifiedStudent ||
        normalizedAllowedGmails.includes(studentGmail.trim().toLowerCase())),
  );

  const canViewVideos = isAdminUnlocked || isApprovedStudent;

  // Strict access: only Owner sees all videos; approved Gmails see unlocked videos allowed for them; everyone else sees zero
  const visibleVideos = useMemo(() => {
    if (isAdminUnlocked) return site.videos;
    if (!isApprovedStudent) return [];
    const normalizedStudent = studentGmail.trim().toLowerCase();
    return site.videos.filter((v) => {
      if (!v.isUnlocked) return false;
      const perVideo = (v.allowedGmails || []).map((g) => g.trim().toLowerCase()).filter(Boolean);
      if (perVideo.length === 0) return true;
      return perVideo.includes(normalizedStudent);
    });
  }, [isAdminUnlocked, isApprovedStudent, studentGmail, site.videos]);

  useEffect(() => {
    if (!canViewVideos) {
      setActiveVideo(null);
      setActiveCourseId(null);
    }
  }, [canViewVideos]);

  // Load thumbnails from IndexedDB or protected server endpoint
  useEffect(() => {
    let active = true;

    async function loadThumbnails() {
      const entries: [string, string][] = [];
      const auth = isAdminUnlocked ? {adminPin: adminAuthPin} : {gmail: studentGmail};
      for (const item of visibleVideos) {
        if (item.sourceType === 'upload') {
          try {
            const thumb = await getVideoThumbnail(item.id);
            if (thumb && active) {
              entries.push([item.id, thumb]);
              continue;
            }
          } catch {
            // Fall through to server thumbnail
          }
          if (active && (auth.adminPin || auth.gmail)) {
            entries.push([item.id, buildProtectedMediaUrl('thumbs', item.id, auth)]);
          }
        }
      }
      if (active) {
        setVideoThumbUrls(Object.fromEntries(entries));
      }
    }

    loadThumbnails();
    return () => {
      active = false;
    };
  }, [visibleVideos, isAdminUnlocked, adminAuthPin, studentGmail]);

  // Stream uploaded videos from protected server endpoint (with IndexedDB fallback)
  useEffect(() => {
    let active = true;
    let objectUrl: string | null = null;

    async function loadActiveBlob() {
      if (!activeVideo || activeVideo.sourceType !== 'upload') {
        setActiveVideoUrl(null);
        setActiveVideoLoading(false);
        return;
      }
      setActiveVideoLoading(true);
      setActiveVideoUrl(null);
      try {
        const auth = isAdminUnlocked ? {adminPin: adminAuthPin} : {gmail: studentGmail};
        if (auth.adminPin || auth.gmail) {
          const streamUrl = buildProtectedMediaUrl('videos', activeVideo.id, auth);
          const headRes = await fetch(streamUrl, {
            method: 'GET',
            headers: {Range: 'bytes=0-0'},
          }).catch(() => null);
          const streamType = headRes?.headers.get('content-type') || '';
          if (
            headRes &&
            (headRes.ok || headRes.status === 206) &&
            !streamType.includes('text/html') &&
            active
          ) {
            setActiveVideoUrl(streamUrl);
            setActiveVideoLoading(false);
            return;
          }
        }
        const blob = await getVideoBlob(activeVideo.id);
        if (blob && active) {
          objectUrl = URL.createObjectURL(blob);
          setActiveVideoUrl(objectUrl);
        }
      } catch {
        if (active) setActiveVideoUrl(null);
      } finally {
        if (active) setActiveVideoLoading(false);
      }
    }

    loadActiveBlob();
    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [activeVideo, isAdminUnlocked, adminAuthPin, studentGmail]);

  const videoCategories = useMemo(() => {
    const unique = Array.from(
      new Set(visibleVideos.map((v) => v.category.trim()).filter(Boolean)),
    );
    return ['All', ...unique];
  }, [visibleVideos]);

  const activeCategoryFilter = videoCategories.includes(videoCategoryFilter)
    ? videoCategoryFilter
    : 'All';

  const filteredVideos = useMemo(() => {
    if (activeCategoryFilter === 'All') return visibleVideos;
    return visibleVideos.filter((v) => v.category.trim() === activeCategoryFilter);
  }, [visibleVideos, activeCategoryFilter]);

  const activeCourse = useMemo(
    () => site.courses.find((c) => c.id === activeCourseId) ?? null,
    [site.courses, activeCourseId],
  );

  const getCourseVideos = (course: CourseItem, source: VideoItem[] = visibleVideos) =>
    source.filter(
      (v) =>
        v.courseId === course.id ||
        (!v.courseId && v.category.trim().toLowerCase() === course.title.trim().toLowerCase()),
    );

  const handleToggleVideoUnlock = (videoId: string) => {
    if (!isAdminUnlocked) return;
    setSite((prev) => ({
      ...prev,
      videos: prev.videos.map((v) =>
        v.id === videoId ? {...v, isUnlocked: !v.isUnlocked} : v,
      ),
    }));
    setActiveVideo((prev) =>
      prev && prev.id === videoId ? {...prev, isUnlocked: !prev.isUnlocked} : prev,
    );
  };

  const handleSetCourseVideosUnlock = (course: CourseItem, unlocked: boolean) => {
    if (!isAdminUnlocked) return;
    setSite((prev) => ({
      ...prev,
      videos: prev.videos.map((v) =>
        v.courseId === course.id ||
        (!v.courseId && v.category.trim().toLowerCase() === course.title.trim().toLowerCase())
          ? {...v, isUnlocked: unlocked}
          : v,
      ),
    }));
  };

  const handleUploadCourseFiles = async (course: CourseItem, files: FileList | null) => {
    if (!isAdminUnlocked || !files || files.length === 0) return;
    setCourseUploadError(null);
    const existingCount = getCourseVideos(course, site.videos).length;
    const remainingSlots = MAX_VIDEOS_PER_COURSE - existingCount;

    if (remainingSlots <= 0) {
      setCourseUploadError(
        `"${course.title}" already has the maximum ${MAX_VIDEOS_PER_COURSE} videos.`,
      );
      return;
    }

    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setCourseUploadError(
        `Only ${remainingSlots} slot(s) remaining (max ${MAX_VIDEOS_PER_COURSE} per course). Saving first ${selectedFiles.length} video(s).`,
      );
    }

    setCourseUploadBusyId(course.id);
    try {
      const uploadedItems: VideoItem[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        if (!file.type.startsWith('video/')) {
          setCourseUploadError(`"${file.name}" is not a supported video file.`);
          continue;
        }
        setCourseUploadProgress(`Uploading video ${i + 1} of ${selectedFiles.length}...`);
        const id = `vid-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const serverOk = await uploadVideoToServer(id, file, file.name, adminAuthPin);
        await saveVideoBlob(id, file).catch(() => {});
        const thumb = await captureVideoThumbnail(file);
        if (thumb) {
          await saveVideoThumbnail(id, thumb).catch(() => {});
          await uploadThumbnailToServer(id, thumb, adminAuthPin);
        }
        if (!serverOk) {
          setCourseUploadError(`"${file.name}" saved locally only — server upload did not complete.`);
        }
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        uploadedItems.push({
          id,
          courseId: course.id,
          title: cleanTitle || `Lesson ${existingCount + i + 1}`,
          description: 'Uploaded practical repair lesson.',
          category: course.title,
          access: 'Enrolled Students',
          isUnlocked: true,
          allowedGmails: [],
          sourceType: 'upload',
          fileName: file.name,
          fileSize: file.size,
          createdAt: new Date().toISOString(),
        });
      }
      if (uploadedItems.length > 0) {
        setSite((prev) => ({
          ...prev,
          videos: [...prev.videos, ...uploadedItems],
        }));
      }
    } catch {
      setCourseUploadError('Could not upload video file.');
    } finally {
      setCourseUploadBusyId(null);
      setCourseUploadProgress(null);
    }
  };

  const handleAddCourseVideoUrl = (course: CourseItem, e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminUnlocked) return;
    setCourseUploadError(null);
    const trimmedUrl = courseQuickUrl.trim();
    if (!trimmedUrl) {
      setCourseUploadError('Paste a YouTube link or direct .mp4 video URL.');
      return;
    }
    const existingCount = getCourseVideos(course, site.videos).length;
    if (existingCount >= MAX_VIDEOS_PER_COURSE) {
      setCourseUploadError(`Maximum ${MAX_VIDEOS_PER_COURSE} videos reached for this course.`);
      return;
    }
    const newVideo: VideoItem = {
      id: `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      courseId: course.id,
      title: courseQuickTitle.trim() || `Lesson ${existingCount + 1}`,
      description: 'Step-by-step mobile servicing and repair walkthrough.',
      category: course.title,
      access: 'Enrolled Students',
      isUnlocked: true,
      allowedGmails: [],
      sourceType: 'url',
      url: trimmedUrl,
      createdAt: new Date().toISOString(),
    };
    setSite((prev) => ({
      ...prev,
      videos: [...prev.videos, newVideo],
    }));
    setCourseQuickUrl('');
    setCourseQuickTitle('');
  };

  const handleDeleteCourseVideo = async (video: VideoItem) => {
    if (!isAdminUnlocked) return;
    if (video.sourceType === 'upload') {
      await deleteServerVideo(video.id, adminAuthPin);
      try {
        await deleteVideoBlob(video.id);
      } catch {
        // Ignore cleanup failures
      }
    }
    setSite((prev) => ({
      ...prev,
      videos: prev.videos.filter((v) => v.id !== video.id),
    }));
    setActiveVideo((prev) => (prev?.id === video.id ? null : prev));
  };

  const handleOwnerAddGmails = (e: React.FormEvent) => {
    e.preventDefault();
    if (!isAdminUnlocked) return;
    setOwnerGmailError(null);
    const candidates = ownerGmailInput
      .split(/[\s,;]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if (candidates.length === 0) {
      setOwnerGmailError('Enter at least one Gmail address.');
      return;
    }
    const invalid = candidates.filter((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    if (invalid.length > 0) {
      setOwnerGmailError(`Invalid email address: ${invalid[0]}`);
      return;
    }
    setSite((prev) => ({
      ...prev,
      allowedGmails: Array.from(
        new Set([...prev.allowedGmails.map((g) => g.trim().toLowerCase()), ...candidates]),
      ),
    }));
    setOwnerGmailInput('');
  };

  const handleOwnerRemoveGmail = (emailToRemove: string) => {
    if (!isAdminUnlocked) return;
    const target = emailToRemove.trim().toLowerCase();
    setSite((prev) => ({
      ...prev,
      allowedGmails: prev.allowedGmails.filter((g) => g.trim().toLowerCase() !== target),
    }));
  };

  const handleStudentGmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStudentGmailError(null);
    const candidate = studentGmailInput.trim().toLowerCase();
    if (!candidate || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(candidate)) {
      setStudentGmailError('Please enter a valid Gmail address.');
      return;
    }

    let verifiedOnServer = false;
    try {
      const res = await fetch('/api/student/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({gmail: candidate}),
      });
      const data = (await res.json().catch(() => null)) as {ok?: boolean; error?: string} | null;
      if (res.ok && data?.ok === true) {
        verifiedOnServer = true;
      } else if (data && (res.status === 403 || res.status === 400)) {
        setStudentGmailError(
          data.error ||
            `Access denied for ${candidate}. Only Gmail addresses entered by the owner can view course videos.`,
        );
        return;
      }
    } catch {
      // Fallback to local allowlist if offline or static host
    }

    if (!verifiedOnServer && !normalizedAllowedGmails.includes(candidate)) {
      setStudentGmailError(
        `Access denied for ${candidate}. Only Gmail addresses entered by the owner can view course videos.`,
      );
      return;
    }

    setServerVerifiedStudent(verifiedOnServer);
    setStudentGmail(candidate);
    setStudentGmailInput('');
    setStudentLoginModalOpen(false);
    try {
      sessionStorage.setItem(STUDENT_GMAIL_SESSION_KEY, candidate);
    } catch {
      // Ignore sessionStorage errors
    }
  };

  const handleStudentGmailSignOut = () => {
    setStudentGmail('');
    setServerVerifiedStudent(false);
    setActiveVideo(null);
    setActiveCourseId(null);
    try {
      sessionStorage.removeItem(STUDENT_GMAIL_SESSION_KEY);
    } catch {
      // Ignore
    }
  };

  const currentYear = useMemo(() => new Date().getFullYear(), []);
  const cardRadiusClass = getCardRadiusClass(site.activeDesign.cardRadius);
  const heroSectionClass = getHeroSectionClass(site.activeDesign.heroLayout);

  const handleOpenEditor = (tab: EditorTab = 'design') => {
    if (!isAdminUnlocked) {
      setPinError(null);
      setPinInput('');
      setPinModalOpen(true);
      return;
    }
    setEditorTab(tab);
    setEditorOpen(true);
    setModal(null);
  };

  const handleUnlockSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const enteredPin = pinInput.trim();
    const expectedLocalPin = site.adminPin.trim() || DEFAULT_SITE_CONTENT.adminPin;

    let authorized = false;
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({pin: enteredPin}),
      });
      const data = (await res.json().catch(() => null)) as {ok?: boolean} | null;
      if (res.ok && data?.ok === true) {
        authorized = true;
      } else if (res.status === 401 && data?.ok === false) {
        setPinError('Incorrect admin PIN. Public visitors cannot access this panel.');
        return;
      }
    } catch {
      // Fallback to local PIN check if offline or static host
    }

    if (!authorized && enteredPin !== expectedLocalPin) {
      setPinError('Incorrect admin PIN. Public visitors cannot access this panel.');
      return;
    }

    setAdminAuthPin(enteredPin);
    setIsAdminUnlocked(true);
    try {
      sessionStorage.setItem(ADMIN_SESSION_KEY, '1');
      sessionStorage.setItem(ADMIN_PIN_SESSION_KEY, enteredPin);
    } catch {
      // Ignore session storage failures
    }
    setPinModalOpen(false);
    setPinInput('');
    setPinError(null);
    setEditorTab('design');
    setEditorOpen(true);
  };

  const handleLockAdmin = () => {
    setEditorOpen(false);
    setIsAdminUnlocked(false);
    setAdminAuthPin('');
    setActiveVideo((prev) => (prev && !prev.isUnlocked ? null : prev));
    try {
      sessionStorage.removeItem(ADMIN_SESSION_KEY);
      sessionStorage.removeItem(ADMIN_PIN_SESSION_KEY);
    } catch {
      // Ignore
    }
    if (window.location.hash === '#admin') {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  const handleReset = () => {
    setSite(DEFAULT_SITE_CONTENT);
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // Ignore
    }
  };

  const handleExportHtml = async () => {
    setIsExporting(true);
    try {
      const html = await generateStandaloneHtml(site);
      const blob = new Blob([html], {type: 'text/html;charset=utf-8'});
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement('a');
      const slug = site.brandName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');
      anchor.href = url;
      anchor.download = `${slug || 'gsm-care-point'}-website.html`;
      document.body.appendChild(anchor);
      anchor.click();
      document.body.removeChild(anchor);
      URL.revokeObjectURL(url);
      setExportNotice('Standalone HTML downloaded');
      window.setTimeout(() => setExportNotice(null), 3200);
    } catch {
      setModal({
        title: 'Export failed',
        description:
          'Could not package the standalone HTML file right now. Please try again.',
      });
    } finally {
      setIsExporting(false);
    }
  };

  const handleCourseDropdownChange = (title: string) => {
    setCourseChoice(title);
    if (title === site.allCoursesTitle) {
      const digits = site.allCoursesFee.replace(/[^0-9]/g, '');
      if (digits) setBkashAmount(digits);
      return;
    }
    const matched = site.courses.find((c) => c.title === title);
    if (matched?.fee) {
      const digits = matched.fee.replace(/[^0-9]/g, '');
      if (digits) setBkashAmount(digits);
    }
  };

  const handleSelectCourse = (courseTitle: string, fee?: string) => {
    setCourseChoice(courseTitle);
    if (fee) {
      const digits = fee.replace(/[^0-9]/g, '');
      if (digits) setBkashAmount(digits);
    }
    const el = document.getElementById('admission');
    el?.scrollIntoView({behavior: 'smooth'});
  };

  const handleAdmissionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    const name = studentName.trim();
    const phone = studentPhone.trim();
    const admissionGmail = studentAdmissionGmail.trim().toLowerCase();
    const course = courseChoice.trim();
    const sender = bkashSender.trim();
    const trx = bkashTrxId.trim().toUpperCase();
    const amount = bkashAmount.trim();
    const msg = studentMessage.trim();

    if (!name || !phone || !course) {
      setFormError('Please enter your name, phone number, and select a course.');
      return;
    }

    if ((sender || amount) && !trx) {
      setFormError('Please enter your bKash Transaction ID (TrxID) to confirm the transfer.');
      return;
    }

    const smsSourceNumber = site.adminSmsNumber.trim() || site.bkashNumber.trim();
    const simDigits = smsSourceNumber.replace(/[^0-9]/g, '');
    if (!smsSourceNumber || smsSourceNumber.includes('X') || simDigits.length < 7) {
      setModal({
        title: 'Admin SMS SIM number not set',
        description:
          'No admin SIM number is configured yet to receive payment SMS messages.',
        editTab: isAdminUnlocked ? 'brand' : undefined,
      });
      return;
    }

    const hasTransfer = Boolean(sender || trx || amount);
    const plainText = [
      `${site.brandName} - Payment & Admission`,
      `Name: ${name}`,
      `Phone: ${phone}`,
      admissionGmail ? `Gmail: ${admissionGmail}` : '',
      `Course: ${course}`,
      hasTransfer ? `bKash Send Money Transfer:` : '',
      hasTransfer && site.bkashNumber.trim() ? `bKash To: ${site.bkashNumber.trim()}` : '',
      sender ? `Sender No: ${sender}` : '',
      trx ? `TrxID: ${trx}` : '',
      amount ? `Amount: BDT ${amount}` : '',
      msg ? `Note: ${msg}` : '',
    ]
      .filter(Boolean)
      .join('\n');

    const smsTarget = formatSmsTarget(smsSourceNumber);
    const smsHref = `sms:${smsTarget}?body=${encodeURIComponent(plainText)}`;

    setCopied(false);
    setModal({
      title: hasTransfer
        ? 'Payment & Admission SMS Ready'
        : 'Admission SMS Ready',
      description: `Tap Send Payment SMS below to deliver your details straight to our admin SIM (${smsSourceNumber}).`,
      smsHref,
      smsTargetDisplay: smsSourceNumber,
      messagePreview: plainText,
    });
  };

  const handleCopyMessage = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  const handlePlaceholderLink = (label: string) => {
    setModal({
      title: `${label} link coming soon`,
      description: isAdminUnlocked
        ? `No ${label} URL has been added yet. Open the Admin Panel under Contact to add your ${label} link.`
        : `Our ${label} link is being updated. For immediate help or admission payments, send an SMS to ${site.adminSmsNumber}.`,
      editTab: isAdminUnlocked ? 'contact' : undefined,
    });
  };

  return (
    <div className="min-h-screen bg-white text-ink antialiased">
      {/* Top Bar — 3 clean zones separated by gap-8 */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-navy/95 backdrop-blur-md">
        <div className="mx-auto flex h-[76px] w-[min(1140px,92%)] items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Lockup */}
          <a
            href="#home"
            className="flex shrink-0 items-center gap-3 whitespace-nowrap font-display text-sm font-extrabold tracking-tight text-white sm:text-base"
          >
            <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#d5edf0] bg-white p-0.5 shadow-sm">
              <img
                src="/assets/gsm-icon-logo.png"
                alt={`${site.brandName} logo`}
                referrerPolicy="no-referrer"
                className="h-full w-full rounded-lg object-contain"
              />
            </span>
            <span>{site.brandName}</span>
          </a>

          {/* Zone 2: Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden items-center gap-7 text-sm font-semibold text-[#d5e4f2] md:flex"
          >
            <a href="#home" className="shrink-0 whitespace-nowrap transition hover:text-cyan-soft">
              Home
            </a>
            <a href="#courses" className="shrink-0 whitespace-nowrap transition hover:text-cyan-soft">
              Courses
            </a>
            <a href="#videos" className="shrink-0 whitespace-nowrap transition hover:text-cyan-soft">
              Videos
            </a>
            <a href="#about" className="shrink-0 whitespace-nowrap transition hover:text-cyan-soft">
              About
            </a>
            <a href="#contact" className="shrink-0 whitespace-nowrap transition hover:text-cyan-soft">
              Contact
            </a>
          </nav>

          {/* Zone 3: Single Primary Action + Mobile Menu Trigger */}
          <div className="flex shrink-0 items-center gap-2.5">
            <a
              href="#admission"
              className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl bg-cyan px-4 py-2.5 text-sm font-bold text-[#06203b] transition hover:-translate-y-0.5 hover:brightness-105"
            >
              <span>{site.navCtaLabel}</span>
              <ArrowUpRight className="h-4 w-4" />
            </a>
            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="inline-flex items-center justify-center rounded-lg border border-white/25 p-2 text-white md:hidden"
              aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Panel */}
        {mobileMenuOpen && (
          <nav
            aria-label="Mobile navigation"
            className="border-t border-white/10 bg-navy px-[4%] py-4 md:hidden"
          >
            <div className="flex flex-col gap-3 text-sm font-semibold text-[#d5e4f2]">
              <a
                href="#home"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-cyan-soft"
              >
                Home
              </a>
              <a
                href="#courses"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-cyan-soft"
              >
                Courses
              </a>
              <a
                href="#videos"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-cyan-soft"
              >
                Videos
              </a>
              <a
                href="#about"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-cyan-soft"
              >
                About
              </a>
              <a
                href="#admission"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-cyan-soft"
              >
                Admission
              </a>
              <a
                href="#contact"
                onClick={() => setMobileMenuOpen(false)}
                className="py-1 hover:text-cyan-soft"
              >
                Contact
              </a>
            </div>
          </nav>
        )}
      </header>

      <main>
        {/* Hero Section */}
        <section id="home" className={heroSectionClass}>
          {site.activeDesign.heroLayout === 'tech-grid' ? (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(var(--color-cyan)_1px,transparent_1px)] opacity-15 [background-size:26px_26px]"
            />
          ) : (
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-24 top-8 h-[440px] w-[440px] rounded-full border border-cyan-soft/20 shadow-[0_0_0_45px_rgba(255,255,255,0.03),0_0_0_95px_rgba(255,255,255,0.02)]"
            />
          )}
          <div className="relative z-10 mx-auto grid min-h-[540px] w-[min(1140px,92%)] grid-cols-1 items-center gap-12 py-14 lg:grid-cols-[1.08fr_0.92fr] lg:py-20">
            <div>
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-cyan-soft">
                {site.heroEyebrow}
              </p>
              <h1 className="mt-4 font-display text-[clamp(2.25rem,4.6vw,3.75rem)] font-extrabold leading-[1.06] tracking-tight text-white">
                {site.heroHeadlineLine1}
                <br />
                <span className="text-cyan">{site.heroHeadlineAccent}</span>
                <br />
                {site.heroHeadlineLine3}
              </h1>
              <p className="mt-5 max-w-[540px] text-base leading-relaxed text-[#c0d0df]">
                {site.heroDescription}
              </p>
              <div className="mt-7 flex flex-wrap gap-3">
                <a
                  href="#courses"
                  className="inline-flex items-center gap-2 rounded-xl bg-cyan px-5 py-3.5 text-sm font-bold text-[#06203b] transition hover:-translate-y-0.5 hover:brightness-105"
                >
                  <span>{site.heroPrimaryCta}</span>
                  <ArrowRight className="h-4 w-4" />
                </a>
                <a
                  href="#about"
                  className="inline-flex items-center rounded-xl border border-white/30 px-5 py-3.5 text-sm font-bold text-white transition hover:bg-white/10"
                >
                  {site.heroSecondaryCta}
                </a>
              </div>
              <p className="mt-6 text-[11px] font-bold uppercase tracking-[0.14em] text-[#92abc3]">
                {site.heroNote}
              </p>
            </div>

            {/* Hero Visual Card with Full Embedded Logo */}
            <div className="relative flex flex-col items-center justify-center">
              <div className="relative w-full max-w-[380px] overflow-hidden rounded-[28px] border border-[#dce8ef] bg-[#f4f5f6] shadow-[0_28px_75px_rgba(0,0,0,0.34)]">
                <div className="aspect-[29/30] w-full overflow-hidden">
                  <img
                    src="/assets/gsm-hero-logo.jpg"
                    alt={`${site.brandName} — Mobile Repair & Support Center logo`}
                    referrerPolicy="no-referrer"
                    className="block h-full w-full object-cover object-center"
                  />
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Highlights / Stats Strip */}
        <div className="border-b border-line bg-white shadow-[0_8px_30px_rgba(7,27,53,0.05)]">
          <div className="mx-auto grid w-[min(1140px,92%)] grid-cols-1 gap-6 py-7 text-center sm:grid-cols-3">
            {site.stats.map((stat) => (
              <div key={stat.id}>
                <strong className="block font-display text-2xl font-extrabold text-navy">
                  {stat.title}
                </strong>
                <span className="mt-1 block text-xs font-bold uppercase tracking-[0.12em] text-muted">
                  {stat.subtitle}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Courses Section */}
        <section id="courses" className="py-20">
          <div className="mx-auto w-[min(1140px,92%)]">
            <div className="mx-auto mb-12 max-w-[650px] text-center">
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#078da7]">
                {site.coursesKicker}
              </p>
              <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,2.65rem)] font-extrabold tracking-tight text-navy">
                {site.coursesHeading}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                {site.coursesSubheading}
              </p>
            </div>

            {isAdminUnlocked && (
              <div className="mb-8 rounded-2xl border border-emerald-200 bg-emerald-50/75 p-4 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy">
                      <Mail className="h-4 w-4 text-emerald-700" />
                      <span>Approved Student Gmails ({normalizedAllowedGmails.length})</span>
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                      Only Gmail addresses you enter here can see unlocked course lessons and videos. Public visitors see zero videos.
                    </p>
                  </div>
                </div>
                <form
                  onSubmit={handleOwnerAddGmails}
                  className="mt-3 flex flex-col gap-2 sm:flex-row"
                >
                  <input
                    type="text"
                    value={ownerGmailInput}
                    onChange={(e) => setOwnerGmailInput(e.target.value)}
                    placeholder="Enter student Gmail (e.g. student@gmail.com)"
                    className="flex-1 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs text-ink outline-none focus:border-emerald-500"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-xl bg-emerald-700 px-4 py-2 text-xs font-bold text-white transition hover:bg-emerald-800"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    <span>Add Gmail</span>
                  </button>
                </form>
                {ownerGmailError && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
                    {ownerGmailError}
                  </p>
                )}
                {normalizedAllowedGmails.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {normalizedAllowedGmails.map((email) => (
                      <span
                        key={email}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy"
                      >
                        <span>{email}</span>
                        <button
                          type="button"
                          onClick={() => handleOwnerRemoveGmail(email)}
                          aria-label={`Remove ${email}`}
                          className="rounded p-0.5 text-red-600 hover:bg-red-50"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>
            )}

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {site.courses.map((course, index) => {
                const courseVideos = getCourseVideos(course);
                const unlockedCount = getCourseVideos(course, site.videos).filter(
                  (v) => v.isUnlocked,
                ).length;
                const isUploadingHere = courseUploadBusyId === course.id;

                return (
                  <article
                    key={course.id}
                    className={`group flex flex-col overflow-hidden ${cardRadiusClass} border border-line bg-white transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(7,27,53,0.09)]`}
                  >
                    <div className="relative grid h-40 place-items-center bg-[linear-gradient(135deg,var(--color-navy),var(--color-navy-mid))]">
                      <CourseIcon icon={course.icon} />
                      <span className="absolute bottom-3 left-4 font-display text-[11px] font-bold tracking-widest text-cyan-soft">
                        0{index + 1}
                      </span>
                      <span className="absolute bottom-3 right-4 text-[10px] font-bold uppercase tracking-[0.18em] text-cyan-soft">
                        {site.brandName}
                      </span>
                    </div>
                    <div className="flex flex-1 flex-col p-6">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#087d91]">
                          {course.level}
                        </p>
                        {course.fee && (
                          <span className="font-display text-base font-extrabold text-navy tabular-nums">
                            {course.fee}
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2 font-display text-lg font-bold text-navy">
                        {course.title}
                      </h3>
                      <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                        {course.description}
                      </p>

                      {isAdminUnlocked && (
                        <div className="mt-4 rounded-xl border border-cyan/35 bg-[#f2fbfd] p-3">
                          <div className="flex items-center justify-between gap-2 text-[11px] font-bold text-navy">
                            <span>
                              Owner Videos: {courseVideos.length}/{MAX_VIDEOS_PER_COURSE}
                            </span>
                            <span className="text-slate-600">
                              {unlockedCount} gmail list · {courseVideos.length - unlockedCount} only me
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-2.5 py-1.5 text-[11px] font-bold text-white transition hover:bg-navy-mid">
                              <Upload className="h-3 w-3 text-cyan" />
                              <span>
                                {isUploadingHere
                                  ? courseUploadProgress || 'Uploading...'
                                  : 'Upload Videos (Max 50)'}
                              </span>
                              <input
                                type="file"
                                accept="video/*"
                                multiple
                                disabled={Boolean(courseUploadBusyId)}
                                onChange={(e) => {
                                  void handleUploadCourseFiles(course, e.target.files);
                                  e.target.value = '';
                                }}
                                className="hidden"
                              />
                            </label>
                            <button
                              type="button"
                              onClick={() => {
                                setCourseUploadError(null);
                                setActiveCourseId(course.id);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-[#c7e6ee] bg-white px-2.5 py-1.5 text-[11px] font-bold text-navy transition hover:border-cyan"
                            >
                              <Video className="h-3 w-3 text-[#078da7]" />
                              <span>Manage ({courseVideos.length})</span>
                            </button>
                            {courseVideos.length > 0 && (
                              <button
                                type="button"
                                onClick={() =>
                                  handleSetCourseVideosUnlock(
                                    course,
                                    unlockedCount < courseVideos.length,
                                  )
                                }
                                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                                  unlockedCount < courseVideos.length
                                    ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                    : 'border border-slate-300 bg-white text-slate-700 hover:bg-slate-100'
                                }`}
                              >
                                {unlockedCount < courseVideos.length ? (
                                  <>
                                    <Unlock className="h-3 w-3" />
                                    <span>Unlock All</span>
                                  </>
                                ) : (
                                  <>
                                    <Lock className="h-3 w-3" />
                                    <span>Lock All</span>
                                  </>
                                )}
                              </button>
                            )}
                          </div>
                        </div>
                      )}

                      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs font-bold">
                        <span className="text-slate-600">{course.footerLabel}</span>
                        <div className="flex items-center gap-3">
                          {isApprovedStudent && !isAdminUnlocked && courseVideos.length > 0 && (
                            <button
                              type="button"
                              onClick={() => setActiveCourseId(course.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-[#e8f8fb] px-2.5 py-1 text-[11px] font-bold text-[#07768d] transition hover:bg-[#d3f3f8]"
                            >
                              <Video className="h-3 w-3" />
                              <span>Lessons ({courseVideos.length})</span>
                            </button>
                          )}
                          {!canViewVideos && (unlockedCount > 0 || serverHasRestrictedVideos) && (
                            <button
                              type="button"
                              onClick={() => {
                                setStudentGmailError(null);
                                setStudentLoginModalOpen(true);
                              }}
                              className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1 text-[11px] font-bold text-slate-600 transition hover:border-cyan hover:text-navy"
                            >
                              <Lock className="h-3 w-3 text-[#078da7]" />
                              <span>Gmail Access</span>
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => handleSelectCourse(course.title, course.fee)}
                            className="inline-flex items-center gap-1 text-[#078da7] transition hover:text-navy"
                          >
                            <span>Enquire</span>
                            <ArrowRight className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>

            {site.allCoursesEnabled && (
              <div
                className={`mt-8 flex flex-col items-start justify-between gap-6 ${cardRadiusClass} border border-cyan/30 bg-[linear-gradient(120deg,var(--color-navy-deep),var(--color-navy-mid))] p-6 text-white shadow-[0_18px_45px_rgba(7,27,53,0.14)] sm:flex-row sm:items-center sm:p-8`}
              >
                <div className="max-w-2xl">
                  <p className="font-display text-xs font-extrabold uppercase tracking-[0.16em] text-cyan-soft">
                    {site.allCoursesAccess}
                  </p>
                  <h3 className="mt-2 font-display text-xl font-extrabold text-white sm:text-2xl">
                    {site.allCoursesTitle}
                  </h3>
                  <p className="mt-2 text-sm leading-relaxed text-[#c0d0df]">
                    {site.allCoursesDescription}
                  </p>
                </div>
                <div className="flex shrink-0 flex-row items-center gap-4 sm:flex-col sm:items-end">
                  <span className="font-display text-2xl font-extrabold text-cyan tabular-nums sm:text-3xl">
                    {site.allCoursesFee}
                  </span>
                  <button
                    type="button"
                    onClick={() => handleSelectCourse(site.allCoursesTitle, site.allCoursesFee)}
                    className="inline-flex items-center gap-2 rounded-xl bg-cyan px-5 py-3 text-xs font-bold text-[#06203b] transition hover:-translate-y-0.5 hover:brightness-105 sm:text-sm"
                  >
                    <span>Take All Courses</span>
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Academy Video Library Section */}
        <section id="videos" className="border-t border-line bg-paper py-20">
          <div className="mx-auto w-[min(1140px,92%)]">
            <div className="mb-10 flex flex-col items-start justify-between gap-6 md:flex-row md:items-end">
              <div className="max-w-[650px]">
                <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#078da7]">
                  {site.videosKicker}
                </p>
                <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,2.65rem)] font-extrabold tracking-tight text-navy">
                  {site.videosHeading}
                </h2>
                <p className="mt-3 text-base leading-relaxed text-muted">
                  {site.videosSubheading}
                </p>
              </div>
              {isAdminUnlocked && (
                <button
                  type="button"
                  onClick={() => handleOpenEditor('videos')}
                  className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-navy px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-navy-mid"
                >
                  <Upload className="h-4 w-4 text-cyan" />
                  <span>Manage Videos & Gmail List</span>
                </button>
              )}
              {!isAdminUnlocked && isApprovedStudent && (
                <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-white px-3.5 py-2 text-xs font-semibold text-navy shadow-2xs">
                  <Mail className="h-3.5 w-3.5 text-emerald-600" />
                  <span>{studentGmail}</span>
                  <button
                    type="button"
                    onClick={handleStudentGmailSignOut}
                    className="ml-1 rounded-md bg-paper px-2 py-1 text-[11px] font-bold text-slate-600 hover:bg-slate-200 hover:text-navy"
                  >
                    Sign out
                  </button>
                </div>
              )}
            </div>

            {!canViewVideos ? (
              <div
                className={`${cardRadiusClass} border border-dashed border-[#c7d9e8] bg-white px-6 py-12 text-center shadow-[0_10px_30px_rgba(7,27,53,0.04)]`}
              >
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#dff8fa] text-[#078da7]">
                  <Lock className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-navy">
                  Approved Gmail Access Only
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                  Training videos and course lesson rooms are hidden from the public. Only students whose Gmail address has been approved by {site.brandName} can view them.
                </p>
                <form
                  onSubmit={handleStudentGmailSubmit}
                  className="mx-auto mt-6 flex max-w-md flex-col gap-2.5 sm:flex-row"
                >
                  <input
                    type="email"
                    required
                    value={studentGmailInput}
                    onChange={(e) => setStudentGmailInput(e.target.value)}
                    placeholder="Enter your approved Gmail"
                    className="flex-1 rounded-xl border border-[#dce5ed] bg-paper px-4 py-2.5 text-sm text-navy outline-none focus:border-cyan"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-navy px-5 py-2.5 text-sm font-bold text-white transition hover:bg-navy-mid"
                  >
                    <Mail className="h-4 w-4 text-cyan" />
                    <span>Unlock Videos</span>
                  </button>
                </form>
                {studentGmailError && (
                  <p className="mx-auto mt-3 max-w-md rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {studentGmailError}
                  </p>
                )}
              </div>
            ) : visibleVideos.length === 0 ? (
              <div
                className={`${cardRadiusClass} border border-dashed border-[#c7d9e8] bg-white px-6 py-12 text-center shadow-[0_10px_30px_rgba(7,27,53,0.04)]`}
              >
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-[#dff8fa] text-[#078da7]">
                  <Video className="h-7 w-7" />
                </div>
                <h3 className="mt-4 font-display text-xl font-bold text-navy">
                  {isAdminUnlocked
                    ? 'Your Academy Video Library is Ready'
                    : 'No Videos Unlocked Yet'}
                </h3>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-muted">
                  {isAdminUnlocked
                    ? 'Upload up to 50 MP4, WebM, or MOV videos inside any course and enter student Gmails to grant access.'
                    : 'Your Gmail is approved, and our instructors will unlock your course lessons soon.'}
                </p>
                {isAdminUnlocked && (
                  <button
                    type="button"
                    onClick={() => handleOpenEditor('courses')}
                    className="mt-6 inline-flex items-center gap-2 rounded-xl bg-cyan px-5 py-3 text-sm font-bold text-[#06203b] transition hover:-translate-y-0.5 hover:brightness-105"
                  >
                    <Upload className="h-4 w-4" />
                    <span>Upload Course Videos (Up to 50)</span>
                  </button>
                )}
              </div>
            ) : (
              <>
                {videoCategories.length > 2 && (
                  <div className="mb-7 flex flex-wrap gap-2">
                    {videoCategories.map((cat) => (
                      <button
                        key={cat}
                        type="button"
                        onClick={() => setVideoCategoryFilter(cat)}
                        className={`rounded-xl border px-3.5 py-2 text-xs font-bold transition ${
                          activeCategoryFilter === cat
                            ? 'border-navy bg-navy text-white'
                            : 'border-line bg-white text-slate-600 hover:border-cyan hover:text-navy'
                        }`}
                      >
                        {cat}
                      </button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
                  {filteredVideos.map((video) => {
                    const ytId = video.url ? extractYouTubeId(video.url) : null;
                    const thumbUrl = videoThumbUrls[video.id];
                    const externalMediaUrl =
                      !ytId && video.sourceType === 'url' && video.url
                        ? normalizeUrl(video.url)
                        : '';
                    const isPlayable = Boolean(
                      ytId || video.sourceType === 'upload' || externalMediaUrl,
                    );

                    return (
                      <article
                        key={video.id}
                        className={`group flex flex-col overflow-hidden ${cardRadiusClass} border border-line bg-white transition duration-200 hover:-translate-y-1 hover:shadow-[0_18px_50px_rgba(7,27,53,0.09)]`}
                      >
                        <button
                          type="button"
                          onClick={() => setActiveVideo(video)}
                          className="relative aspect-video w-full overflow-hidden bg-navy text-left"
                        >
                          {ytId ? (
                            <img
                              src={`https://img.youtube.com/vi/${ytId}/hqdefault.jpg`}
                              alt={video.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : thumbUrl ? (
                            <img
                              src={thumbUrl}
                              alt={video.title}
                              referrerPolicy="no-referrer"
                              className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                            />
                          ) : (
                            <div className="grid h-full w-full place-items-center bg-[linear-gradient(135deg,#0b294a,#087f9e)]">
                              <Video className="h-12 w-12 text-cyan-soft" />
                            </div>
                          )}
                          {isAdminUnlocked && (
                            <span
                              className={`absolute left-3 top-3 inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold uppercase tracking-wider shadow-sm ${
                                video.isUnlocked
                                  ? 'bg-emerald-500 text-white'
                                  : 'bg-slate-900/90 text-amber-300'
                              }`}
                            >
                              {video.isUnlocked ? (
                                <>
                                  <Unlock className="h-3 w-3" />
                                  <span>Gmail List</span>
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3 w-3" />
                                  <span>Only Me</span>
                                </>
                              )}
                            </span>
                          )}
                          <span className="absolute inset-0 grid place-items-center bg-[#06172d]/30 transition group-hover:bg-[#06172d]/15">
                            <span className="grid h-13 w-13 place-items-center rounded-2xl bg-cyan text-[#06203b] shadow-lg transition group-hover:scale-105">
                              <Play className="ml-0.5 h-6 w-6 fill-current" />
                            </span>
                          </span>
                        </button>

                        <div className="flex flex-1 flex-col p-6">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-extrabold uppercase tracking-[0.12em] text-[#087d91]">
                              {video.category}
                            </p>
                            <span
                              className={`text-[11px] font-bold ${
                                video.access === 'Free Preview'
                                  ? 'text-emerald-700'
                                  : 'text-[#9d1250]'
                              }`}
                            >
                              {video.access}
                            </span>
                          </div>
                          <h3 className="mt-2 font-display text-lg font-bold text-navy">
                            {video.title}
                          </h3>
                          {video.description && (
                            <p className="mt-2 flex-1 text-sm leading-relaxed text-muted">
                              {video.description}
                            </p>
                          )}
                          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 border-t border-line pt-4 text-xs font-bold">
                            <span className="text-slate-500">
                              {video.sourceType === 'upload'
                                ? `Uploaded${video.fileSize ? ` · ${formatFileSize(video.fileSize)}` : ''}`
                                : ytId
                                  ? 'YouTube Lesson'
                                  : 'External Video'}
                            </span>
                            <div className="flex items-center gap-3">
                              {isAdminUnlocked && (
                                <button
                                  type="button"
                                  onClick={() => handleToggleVideoUnlock(video.id)}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                                    video.isUnlocked
                                      ? 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                                      : 'bg-amber-50 text-amber-800 hover:bg-amber-100'
                                  }`}
                                >
                                  {video.isUnlocked ? (
                                    <>
                                      <Unlock className="h-3 w-3" />
                                      <span>Unlocked</span>
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="h-3 w-3" />
                                      <span>Unlock</span>
                                    </>
                                  )}
                                </button>
                              )}
                              <button
                                type="button"
                                disabled={!isPlayable}
                                onClick={() => setActiveVideo(video)}
                                className="inline-flex items-center gap-1.5 text-[#078da7] transition hover:text-navy disabled:opacity-50"
                              >
                                <Play className="h-3.5 w-3.5" />
                                <span>Watch Video</span>
                              </button>
                            </div>
                          </div>
                        </div>
                      </article>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </section>

        {/* About Academy Section */}
        <section id="about" className="bg-white py-20">
          <div className="mx-auto grid w-[min(1140px,92%)] grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div className="relative grid min-h-[340px] place-items-center overflow-hidden rounded-3xl bg-[radial-gradient(circle_at_50%_40%,var(--color-navy-mid),var(--color-navy-deep)_72%)] p-10 text-white">
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-60 w-60 rounded-full border border-white/15"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute h-[340px] w-[340px] rounded-full border border-white/10"
              />
              <div className="relative z-10 flex flex-col items-center text-center">
                <div className="grid h-24 w-24 place-items-center rounded-2xl border border-white/20 bg-white/10 backdrop-blur-xs">
                  <Wrench className="h-11 w-11 text-cyan-soft stroke-[1.6]" />
                </div>
                <p className="mt-5 font-display text-xs font-bold uppercase tracking-[0.2em] text-cyan-soft">
                  {site.brandTagline}
                </p>
              </div>
            </div>

            <div>
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#078da7]">
                {site.aboutKicker}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight text-navy sm:text-4xl">
                {site.aboutHeading}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-muted">
                {site.aboutDescription}
              </p>
              <div className="mt-7 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {site.aboutFeatures.map((feature, idx) => (
                  <div
                    key={`${feature}-${idx}`}
                    className="flex items-center gap-3 text-sm font-bold text-navy"
                  >
                    <span className="grid h-6 w-6 shrink-0 place-items-center rounded-lg bg-[#dff8fa] text-[#078da7]">
                      <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                    </span>
                    <span>{feature}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Admission SMS Payment Section */}
        <section
          id="admission"
          className="bg-[linear-gradient(120deg,var(--color-navy-deep),var(--color-navy-mid))] py-20 text-white"
        >
          <div className="mx-auto grid w-[min(1140px,92%)] grid-cols-1 items-center gap-12 lg:grid-cols-2">
            <div>
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-cyan-soft">
                {site.admissionEyebrow}
              </p>
              <h2 className="mt-3 font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl">
                {site.admissionHeading}
              </h2>
              <p className="mt-4 text-base leading-relaxed text-[#b8cada]">
                {site.admissionBody1}
              </p>
              <p className="mt-4 text-base leading-relaxed text-[#b8cada]">
                {site.admissionBody2}
              </p>

              {(site.bkashNumber.trim() || site.adminSmsNumber.trim()) && (
                <div className="mt-6 rounded-2xl border border-[#E2136E]/45 bg-navy-deep/85 p-5 shadow-lg">
                  <div className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-[0.14em] text-[#ff7ab4]">
                    <Wallet className="h-4 w-4 text-[#E2136E]" />
                    <span>{site.bkashType}</span>
                  </div>
                  <div className="mt-2.5 flex flex-wrap items-center justify-between gap-3">
                    <span className="font-display text-2xl font-extrabold tracking-wide text-white tabular-nums">
                      {site.bkashNumber || site.adminSmsNumber}
                    </span>
                    <button
                      type="button"
                      onClick={handleCopyBkash}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-[#E2136E] px-3.5 py-2 text-xs font-bold text-white transition hover:brightness-110"
                    >
                      {bkashCopied ? (
                        <>
                          <Check className="h-3.5 w-3.5" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="h-3.5 w-3.5" />
                          <span>Copy Number</span>
                        </>
                      )}
                    </button>
                  </div>
                  <p className="mt-2.5 text-xs leading-relaxed text-[#c7d8e8]">
                    {site.bkashInstruction}
                  </p>
                  {site.adminSmsNumber.trim() && (
                    <p className="mt-2 text-[11px] font-bold text-cyan-soft">
                      Admin Payment SMS SIM: {site.adminSmsNumber}
                    </p>
                  )}
                </div>
              )}
            </div>

            <form
              onSubmit={handleAdmissionSubmit}
              className={`${cardRadiusClass} bg-white p-7 text-ink shadow-[0_20px_55px_rgba(0,0,0,0.2)]`}
            >
              <h3 className="font-display text-xl font-bold text-navy">
                {site.admissionFormTitle}
              </h3>

              {formError && (
                <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {formError}
                </p>
              )}

              <div className="mt-4 space-y-3.5">
                <div>
                  <label
                    htmlFor="studentName"
                    className="mb-1.5 block text-xs font-bold text-[#40536a]"
                  >
                    Full name
                  </label>
                  <input
                    id="studentName"
                    type="text"
                    required
                    value={studentName}
                    onChange={(e) => setStudentName(e.target.value)}
                    placeholder="Enter your name"
                    className="w-full rounded-xl border border-[#dce5ed] px-3.5 py-3 text-sm outline-none transition focus:border-[#18b9cc] focus:ring-3 focus:ring-[#18c6d9]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="studentPhone"
                    className="mb-1.5 block text-xs font-bold text-[#40536a]"
                  >
                    Phone number
                  </label>
                  <input
                    id="studentPhone"
                    type="tel"
                    inputMode="tel"
                    required
                    value={studentPhone}
                    onChange={(e) => setStudentPhone(e.target.value)}
                    placeholder="01XXXXXXXXX"
                    className="w-full rounded-xl border border-[#dce5ed] px-3.5 py-3 text-sm outline-none transition focus:border-[#18b9cc] focus:ring-3 focus:ring-[#18c6d9]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="studentAdmissionGmail"
                    className="mb-1.5 block text-xs font-bold text-[#40536a]"
                  >
                    Your Gmail (for video access, optional)
                  </label>
                  <input
                    id="studentAdmissionGmail"
                    type="email"
                    value={studentAdmissionGmail}
                    onChange={(e) => setStudentAdmissionGmail(e.target.value)}
                    placeholder="yourname@gmail.com"
                    className="w-full rounded-xl border border-[#dce5ed] px-3.5 py-3 text-sm outline-none transition focus:border-[#18b9cc] focus:ring-3 focus:ring-[#18c6d9]/15"
                  />
                </div>

                <div>
                  <label
                    htmlFor="courseChoice"
                    className="mb-1.5 block text-xs font-bold text-[#40536a]"
                  >
                    Choose a course
                  </label>
                  <select
                    id="courseChoice"
                    required
                    value={courseChoice}
                    onChange={(e) => handleCourseDropdownChange(e.target.value)}
                    className="w-full rounded-xl border border-[#dce5ed] bg-white px-3.5 py-3 text-sm outline-none transition focus:border-[#18b9cc] focus:ring-3 focus:ring-[#18c6d9]/15"
                  >
                    <option value="">Select a course</option>
                    {site.allCoursesEnabled && (
                      <option value={site.allCoursesTitle}>
                        {site.allCoursesTitle} ({site.allCoursesFee})
                      </option>
                    )}
                    {site.courses.map((course) => (
                      <option key={course.id} value={course.title}>
                        {course.title} {course.fee ? `(${course.fee})` : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="rounded-xl border border-[#E2136E]/20 bg-[#fdf2f7] p-3.5">
                  <p className="text-xs font-bold text-[#9d1250]">
                    bKash Transfer Details (if you sent money)
                  </p>
                  <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                    <input
                      id="bkashSender"
                      type="tel"
                      inputMode="tel"
                      value={bkashSender}
                      onChange={(e) => setBkashSender(e.target.value)}
                      placeholder="Sender bKash No."
                      className="w-full rounded-lg border border-[#e7c5d5] bg-white px-3 py-2 text-xs outline-none transition focus:border-[#E2136E]"
                    />
                    <input
                      id="bkashTrxId"
                      type="text"
                      value={bkashTrxId}
                      onChange={(e) => setBkashTrxId(e.target.value)}
                      placeholder="TrxID (e.g. BL9...)"
                      className="w-full rounded-lg border border-[#e7c5d5] bg-white px-3 py-2 text-xs uppercase outline-none transition focus:border-[#E2136E]"
                    />
                    <input
                      id="bkashAmount"
                      type="text"
                      inputMode="numeric"
                      value={bkashAmount}
                      onChange={(e) => setBkashAmount(e.target.value)}
                      placeholder="Amount (BDT)"
                      className="w-full rounded-lg border border-[#e7c5d5] bg-white px-3 py-2 text-xs outline-none transition focus:border-[#E2136E]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="studentMessage"
                    className="mb-1.5 block text-xs font-bold text-[#40536a]"
                  >
                    Message (optional)
                  </label>
                  <textarea
                    id="studentMessage"
                    rows={3}
                    value={studentMessage}
                    onChange={(e) => setStudentMessage(e.target.value)}
                    placeholder="Tell us what you want to learn"
                    className="w-full rounded-xl border border-[#dce5ed] px-3.5 py-3 text-sm outline-none transition focus:border-[#18b9cc] focus:ring-3 focus:ring-[#18c6d9]/15"
                  />
                </div>

                <button
                  type="submit"
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-cyan px-5 py-3.5 text-sm font-bold text-[#06203b] transition hover:-translate-y-0.5 hover:brightness-105"
                >
                  <span>{site.admissionButtonLabel}</span>
                  <ArrowUpRight className="h-4 w-4" />
                </button>
              </div>

              <p className="mt-3 text-[11px] leading-relaxed text-[#718096]">
                {site.admissionNote}
              </p>
            </form>
          </div>
        </section>

        {/* Contact Section */}
        <section id="contact" className="py-20">
          <div className="mx-auto w-[min(1140px,92%)]">
            <div className="mx-auto mb-12 max-w-[650px] text-center">
              <p className="font-display text-xs font-extrabold uppercase tracking-[0.18em] text-[#078da7]">
                {site.contactKicker}
              </p>
              <h2 className="mt-3 font-display text-[clamp(1.85rem,3.6vw,2.65rem)] font-extrabold tracking-tight text-navy">
                {site.contactHeading}
              </h2>
              <p className="mt-3 text-base leading-relaxed text-muted">
                {site.contactSubheading}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {site.contactCards.map((card) => {
                const hasUrl = Boolean(card.url.trim());
                const iconBoxClass = getContactIconBoxClass(card.icon);
                if (hasUrl) {
                  return (
                    <a
                      key={card.id}
                      href={normalizeUrl(card.url)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${cardRadiusClass} border border-line bg-white p-6 text-center transition hover:-translate-y-0.5 hover:border-cyan hover:shadow-[0_12px_32px_rgba(7,27,53,0.06)]`}
                    >
                      <div className={iconBoxClass}>
                        <ContactIcon icon={card.icon} />
                      </div>
                      <h3 className="font-display text-base font-bold text-navy">
                        {card.title}
                      </h3>
                      <p className="mt-1.5 text-sm text-muted">{card.description}</p>
                    </a>
                  );
                }
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => handlePlaceholderLink(card.title)}
                    className={`${cardRadiusClass} border border-line bg-white p-6 text-center transition hover:-translate-y-0.5 hover:border-cyan hover:shadow-[0_12px_32px_rgba(7,27,53,0.06)]`}
                  >
                    <div className={iconBoxClass}>
                      <ContactIcon icon={card.icon} />
                    </div>
                    <h3 className="font-display text-base font-bold text-navy">
                      {card.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-muted">{card.description}</p>
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-navy-deep py-10 text-[#b6c8d9]">
        <div className="mx-auto w-[min(1140px,92%)]">
          <div className="flex flex-col items-start justify-between gap-6 border-b border-white/10 pb-7 sm:flex-row sm:items-center">
            <a href="#home" className="flex items-center gap-3 text-white">
              <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl border border-[#d5edf0] bg-white p-0.5">
                <img
                  src="/assets/gsm-icon-logo.png"
                  alt={`${site.brandName} logo`}
                  referrerPolicy="no-referrer"
                  className="h-full w-full rounded-lg object-contain"
                />
              </span>
              <div>
                <span className="block font-display text-sm font-extrabold tracking-wide">
                  {site.brandName}
                </span>
                <small className="block text-[10px] font-semibold tracking-[0.16em] text-[#9fb8d1]">
                  {site.brandTagline}
                </small>
              </div>
            </a>

            <div className="flex flex-wrap gap-2.5">
              {site.socialLinks.map((social) => {
                const theme = getSocialTheme(social.label);
                const isWhatsApp = social.label.trim().toLowerCase().includes('whatsapp');
                const cleanDigits = site.whatsappNumber.replace(/[^0-9]/g, '');
                const autoWhatsAppUrl =
                  isWhatsApp &&
                  !social.url.trim() &&
                  site.whatsappNumber.trim() &&
                  !site.whatsappNumber.includes('X') &&
                  cleanDigits.length >= 7
                    ? `https://wa.me/${cleanDigits}`
                    : '';
                const resolvedUrl = social.url.trim()
                  ? normalizeUrl(social.url)
                  : autoWhatsAppUrl;

                if (resolvedUrl) {
                  return (
                    <a
                      key={social.id}
                      href={resolvedUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition duration-200 hover:-translate-y-0.5 ${theme.classes}`}
                    >
                      {theme.icon}
                      <span>{social.label}</span>
                    </a>
                  );
                }

                return (
                  <button
                    key={social.id}
                    type="button"
                    onClick={() => handlePlaceholderLink(social.label)}
                    className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition duration-200 hover:-translate-y-0.5 ${theme.classes}`}
                  >
                    {theme.icon}
                    <span>{social.label}</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center justify-between pt-5 text-xs text-[#8096aa]">
            <span className="flex-1 text-center">
              © {currentYear} {site.copyrightHolder}. All rights reserved.
            </span>
            <button
              type="button"
              onClick={() => {
                if (isAdminUnlocked) {
                  setEditorOpen(true);
                } else {
                  setPinError(null);
                  setPinInput('');
                  setPinModalOpen(true);
                }
              }}
              aria-label="Owner access"
              className="rounded-lg p-1.5 text-[#8096aa] opacity-40 transition hover:bg-white/10 hover:opacity-90"
            >
              <Lock className="h-3.5 w-3.5" />
            </button>
          </div>
        </div>
      </footer>

      {/* Private Owner Admin Dock — Hidden from public visitors */}
      {isAdminUnlocked && (
        <div className="fixed bottom-4 right-4 z-40 flex items-center gap-2 rounded-2xl border border-[#dce8ef] bg-white/95 p-1.5 shadow-[0_14px_40px_rgba(7,27,53,0.22)] backdrop-blur-md">
          {exportNotice && (
            <span className="hidden pl-2.5 text-xs font-semibold text-emerald-700 sm:inline">
              {exportNotice}
            </span>
          )}
          <button
            type="button"
            onClick={() => handleOpenEditor('design')}
            className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-3.5 py-2 text-xs font-bold text-white transition hover:bg-navy-mid"
          >
            <Palette className="h-3.5 w-3.5 text-cyan" />
            <span>Admin & Design</span>
          </button>
          <button
            type="button"
            disabled={isExporting}
            onClick={handleExportHtml}
            className="inline-flex items-center gap-1.5 rounded-xl bg-cyan px-3.5 py-2 text-xs font-bold text-[#06203b] transition hover:brightness-105 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">
              {isExporting ? 'Exporting...' : 'Download HTML'}
            </span>
          </button>
          <button
            type="button"
            onClick={handleLockAdmin}
            aria-label="Lock and hide admin panel"
            className="inline-flex items-center justify-center rounded-xl border border-line bg-paper p-2 text-slate-600 transition hover:bg-slate-200 hover:text-navy"
          >
            <Lock className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Owner Admin PIN Lock Modal */}
      {pinModalOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#041326]/80 p-5 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPinModalOpen(false);
          }}
        >
          <form
            onSubmit={handleUnlockSubmit}
            role="dialog"
            aria-modal="true"
            aria-label="Owner Admin Login"
            className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setPinModalOpen(false)}
              aria-label="Close login modal"
              className="absolute right-4 top-4 rounded-lg bg-[#eef3f7] p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5 text-navy">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-navy text-cyan">
                <Lock className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold">Owner Admin Access</h3>
                <p className="text-xs text-muted">Private website studio & video manager</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Enter your owner PIN to unlock website themes, video uploads, and SMS payment settings. Public visitors cannot access this panel.
            </p>
            {pinError && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {pinError}
              </p>
            )}
            <input
              type="password"
              inputMode="numeric"
              autoFocus
              value={pinInput}
              onChange={(e) => setPinInput(e.target.value)}
              placeholder="Enter Owner PIN"
              className="mt-4 w-full rounded-xl border border-[#dce5ed] px-3.5 py-2.5 text-center font-mono text-base tracking-[0.35em] text-navy outline-none focus:border-cyan"
            />
            <button
              type="submit"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-navy-mid"
            >
              <span>Unlock Admin Panel</span>
            </button>
          </form>
        </div>
      )}

      {/* Approved Student Gmail Verification Modal */}
      {studentLoginModalOpen && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#041326]/80 p-5 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setStudentLoginModalOpen(false);
          }}
        >
          <form
            onSubmit={handleStudentGmailSubmit}
            role="dialog"
            aria-modal="true"
            aria-label="Approved Student Gmail Access"
            className="relative w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setStudentLoginModalOpen(false)}
              aria-label="Close Gmail login modal"
              className="absolute right-4 top-4 rounded-lg bg-[#eef3f7] p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2.5 text-navy">
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-emerald-700 text-white">
                <Mail className="h-5 w-5" />
              </span>
              <div>
                <h3 className="font-display text-base font-bold">Student Gmail Access</h3>
                <p className="text-xs text-muted">Private course video verification</p>
              </div>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-muted">
              Only Gmail addresses added by {site.brandName} can open course videos. Enter your approved Gmail address below.
            </p>
            {studentGmailError && (
              <p className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                {studentGmailError}
              </p>
            )}
            <input
              type="email"
              required
              autoFocus
              value={studentGmailInput}
              onChange={(e) => setStudentGmailInput(e.target.value)}
              placeholder="yourname@gmail.com"
              className="mt-4 w-full rounded-xl border border-[#dce5ed] px-3.5 py-2.5 text-sm text-navy outline-none focus:border-cyan"
            />
            <button
              type="submit"
              className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-navy-mid"
            >
              <span>Verify & Unlock Videos</span>
            </button>
          </form>
        </div>
      )}

      {/* Course Lessons Modal (supports up to 50 lessons per course) */}
      {activeCourse && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#041326]/85 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveCourseId(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${activeCourse.title} Lessons`}
            className="relative flex max-h-[88vh] w-full max-w-2xl flex-col rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <button
              type="button"
              onClick={() => setActiveCourseId(null)}
              aria-label="Close course lessons"
              className="absolute right-4 top-4 rounded-lg bg-[#eef3f7] p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>

            {(() => {
              const modalVideos = getCourseVideos(activeCourse);
              const unlockedCount = modalVideos.filter((v) => v.isUnlocked).length;

              return (
                <>
                  <div className="pr-10">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#087d91]">
                        {activeCourse.level}
                      </span>
                      {activeCourse.fee && (
                        <span className="rounded-md bg-paper px-2 py-0.5 text-xs font-extrabold text-navy">
                          {activeCourse.fee}
                        </span>
                      )}
                      {isAdminUnlocked ? (
                        <span className="rounded-md bg-[#dff8fa] px-2 py-0.5 text-[11px] font-bold text-[#07768d]">
                          {modalVideos.length} / {MAX_VIDEOS_PER_COURSE} Videos · {unlockedCount} Gmail List
                        </span>
                      ) : (
                        <span className="rounded-md bg-[#dff8fa] px-2 py-0.5 text-[11px] font-bold text-[#07768d]">
                          {modalVideos.length} Lessons
                        </span>
                      )}
                    </div>
                    <h3 className="mt-1 font-display text-lg font-bold text-navy sm:text-xl">
                      {activeCourse.title}
                    </h3>
                  </div>

                  {isAdminUnlocked && (
                    <div className="mt-3 space-y-2.5 border-b border-line pb-3.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border-2 border-dashed border-cyan/60 bg-[#f2fbfd] px-3.5 py-2 text-xs font-bold text-navy transition hover:border-cyan hover:bg-[#e7f8fc]">
                          <Film className="h-4 w-4 text-[#078da7]" />
                          <span>
                            {courseUploadBusyId === activeCourse.id
                              ? courseUploadProgress || 'Saving videos...'
                              : `Upload Videos to Course (Up to ${MAX_VIDEOS_PER_COURSE})`}
                          </span>
                          <input
                            type="file"
                            accept="video/*"
                            multiple
                            disabled={Boolean(courseUploadBusyId)}
                            onChange={(e) => {
                              void handleUploadCourseFiles(activeCourse, e.target.files);
                              e.target.value = '';
                            }}
                            className="hidden"
                          />
                        </label>
                        {modalVideos.length > 0 && (
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleSetCourseVideosUnlock(activeCourse, true)}
                              className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-700"
                            >
                              <Unlock className="h-3.5 w-3.5" />
                              <span>Unlock All</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => handleSetCourseVideosUnlock(activeCourse, false)}
                              className="inline-flex items-center gap-1 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs font-bold text-slate-700 transition hover:bg-slate-200"
                            >
                              <Lock className="h-3.5 w-3.5" />
                              <span>Lock All</span>
                            </button>
                          </div>
                        )}
                      </div>

                      <form
                        onSubmit={(e) => handleAddCourseVideoUrl(activeCourse, e)}
                        className="flex flex-col gap-1.5 sm:flex-row"
                      >
                        <div className="relative flex-1">
                          <Link2 className="pointer-events-none absolute left-2.5 top-2.5 h-3.5 w-3.5 text-slate-400" />
                          <input
                            type="url"
                            value={courseQuickUrl}
                            onChange={(e) => setCourseQuickUrl(e.target.value)}
                            placeholder="Or paste YouTube / .mp4 link"
                            className="w-full rounded-lg border border-line bg-paper py-1.5 pl-8 pr-2.5 text-xs text-ink outline-none focus:border-cyan"
                          />
                        </div>
                        <input
                          type="text"
                          value={courseQuickTitle}
                          onChange={(e) => setCourseQuickTitle(e.target.value)}
                          placeholder="Lesson title (optional)"
                          className="sm:w-36 rounded-lg border border-line bg-paper px-2.5 py-1.5 text-xs text-ink outline-none focus:border-cyan"
                        />
                        <button
                          type="submit"
                          className="inline-flex items-center justify-center gap-1 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white transition hover:bg-navy-mid"
                        >
                          <Plus className="h-3.5 w-3.5" />
                          <span>Add Link</span>
                        </button>
                      </form>

                      <p className="text-[11px] text-slate-600">
                        Uploaded videos stay <strong>Private (Only Me)</strong> until you click <strong>Unlock</strong>.
                      </p>

                      {courseUploadError && (
                        <p className="rounded-lg bg-red-50 px-3 py-1.5 text-xs font-medium text-red-700">
                          {courseUploadError}
                        </p>
                      )}
                    </div>
                  )}

                  <div className="mt-4 flex-1 space-y-2 overflow-y-auto pr-1">
                    {modalVideos.length === 0 ? (
                      <div className="rounded-xl border border-dashed border-[#c7d9e8] bg-paper p-6 text-center">
                        <p className="text-sm font-semibold text-navy">
                          {isAdminUnlocked
                            ? 'No videos uploaded to this course yet.'
                            : 'Lessons for this course will appear here once unlocked.'}
                        </p>
                        {isAdminUnlocked && (
                          <p className="mt-1 text-xs text-muted">
                            Click &quot;Upload Videos to Course&quot; above to pick up to {MAX_VIDEOS_PER_COURSE} videos at once. Only you can see them until unlocked.
                          </p>
                        )}
                      </div>
                    ) : (
                      modalVideos.map((vid, idx) => (
                        <div
                          key={vid.id}
                          className="flex items-center justify-between gap-3 rounded-xl border border-line bg-paper px-3.5 py-2.5 transition hover:border-cyan"
                        >
                          <button
                            type="button"
                            onClick={() => setActiveVideo(vid)}
                            className="flex min-w-0 flex-1 items-center gap-3 text-left"
                          >
                            <span className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-navy text-xs font-bold text-cyan">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-bold text-navy">{vid.title}</p>
                              <p className="truncate text-[11px] text-muted">
                                {vid.access}
                                {vid.fileSize ? ` · ${formatFileSize(vid.fileSize)}` : ''}
                              </p>
                            </div>
                          </button>
                          <div className="flex shrink-0 items-center gap-2">
                            {isAdminUnlocked && (
                              <>
                                <button
                                  type="button"
                                  onClick={() => handleToggleVideoUnlock(vid.id)}
                                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-bold transition ${
                                    vid.isUnlocked
                                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                      : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                                  }`}
                                >
                                  {vid.isUnlocked ? (
                                    <>
                                      <Unlock className="h-3 w-3" />
                                      <span>Gmail List</span>
                                    </>
                                  ) : (
                                    <>
                                      <Lock className="h-3 w-3" />
                                      <span>Private</span>
                                    </>
                                  )}
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    void handleDeleteCourseVideo(vid);
                                  }}
                                  aria-label={`Delete ${vid.title}`}
                                  className="rounded-lg p-1.5 text-red-600 transition hover:bg-red-50"
                                >
                                  <Trash2 className="h-3.5 w-3.5" />
                                </button>
                              </>
                            )}
                            <button
                              type="button"
                              onClick={() => setActiveVideo(vid)}
                              className="inline-flex items-center gap-1 rounded-lg bg-cyan px-2.5 py-1.5 text-xs font-bold text-[#06203b] transition hover:brightness-105"
                            >
                              <Play className="h-3 w-3 fill-current" />
                              <span>Play</span>
                            </button>
                          </div>
                        </div>
                      ))
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3">
                    <span className="text-xs text-muted">{activeCourse.footerLabel}</span>
                    <button
                      type="button"
                      onClick={() => {
                        const title = activeCourse.title;
                        const fee = activeCourse.fee;
                        setActiveCourseId(null);
                        handleSelectCourse(title, fee);
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl bg-cyan px-4 py-2 text-xs font-bold text-[#06203b] transition hover:brightness-105"
                    >
                      <span>Enroll via SMS</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </>
              );
            })()}
          </div>
        </div>
      )}

      {/* Video Player Modal */}
      {activeVideo && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#041326]/85 p-4 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setActiveVideo(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label={activeVideo.title}
            className="relative w-full max-w-3xl rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <button
              type="button"
              onClick={() => setActiveVideo(null)}
              aria-label="Close video player"
              className="absolute right-4 top-4 rounded-lg bg-[#eef3f7] p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex flex-wrap items-start justify-between gap-2 pr-10">
              <div>
                <p className="text-[11px] font-extrabold uppercase tracking-[0.14em] text-[#087d91]">
                  {activeVideo.category} · {activeVideo.access}
                </p>
                <h3 className="mt-1 font-display text-lg font-bold text-navy sm:text-xl">
                  {activeVideo.title}
                </h3>
              </div>
              {isAdminUnlocked && (
                <button
                  type="button"
                  onClick={() => handleToggleVideoUnlock(activeVideo.id)}
                  className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-1.5 text-xs font-bold transition ${
                    activeVideo.isUnlocked
                      ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                      : 'bg-amber-100 text-amber-900 hover:bg-amber-200'
                  }`}
                >
                  {activeVideo.isUnlocked ? (
                    <>
                      <Unlock className="h-3.5 w-3.5" />
                      <span>Gmail List (Unlocked)</span>
                    </>
                  ) : (
                    <>
                      <Lock className="h-3.5 w-3.5" />
                      <span>Private (Only Me)</span>
                    </>
                  )}
                </button>
              )}
            </div>

            <div className="mt-4 aspect-video w-full overflow-hidden rounded-xl bg-black">
              {(() => {
                const ytId = activeVideo.url ? extractYouTubeId(activeVideo.url) : null;
                if (ytId) {
                  return (
                    <iframe
                      src={`https://www.youtube.com/embed/${ytId}?autoplay=1`}
                      title={activeVideo.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="h-full w-full border-0"
                    />
                  );
                }
                if (activeVideo.sourceType === 'upload' && activeVideoLoading) {
                  return (
                    <div className="grid h-full w-full place-items-center p-6 text-center text-sm text-slate-300">
                      Loading video...
                    </div>
                  );
                }
                const src =
                  activeVideo.sourceType === 'upload'
                    ? activeVideoUrl
                    : activeVideo.url
                      ? normalizeUrl(activeVideo.url)
                      : '';
                if (src) {
                  return <video src={src} controls autoPlay className="h-full w-full" />;
                }
                return (
                  <div className="grid h-full w-full place-items-center p-6 text-center text-sm text-slate-300">
                    Video file is not available in this browser session. Please re-upload it in the Owner Admin Panel.
                  </div>
                );
              })()}
            </div>

            {activeVideo.description && (
              <p className="mt-3 text-sm leading-relaxed text-muted">
                {activeVideo.description}
              </p>
            )}
          </div>
        </div>
      )}

      {/* Info & SMS Payment Confirmation Modal */}
      {modal && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#041326]/75 p-5 backdrop-blur-xs"
          onClick={(e) => {
            if (e.target === e.currentTarget) setModal(null);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            className="relative w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={() => setModal(null)}
              aria-label="Close modal"
              className="absolute right-4 top-4 rounded-lg bg-[#eef3f7] p-1.5 text-slate-600 hover:bg-slate-200"
            >
              <X className="h-4 w-4" />
            </button>
            <h3 className="pr-8 font-display text-lg font-bold text-navy">
              {modal.title}
            </h3>
            <p className="mt-2 text-sm leading-relaxed text-muted">
              {modal.description}
            </p>

            {modal.messagePreview && (
              <pre className="mt-4 whitespace-pre-wrap rounded-xl border border-line bg-paper p-3.5 font-sans text-xs leading-relaxed text-ink">
                {modal.messagePreview}
              </pre>
            )}

            <div className="mt-5 flex flex-wrap gap-2.5">
              {modal.smsHref && (
                <a
                  href={modal.smsHref}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-[#E2136E] px-4 py-2.5 text-xs font-bold text-white transition hover:brightness-110"
                >
                  <Phone className="h-3.5 w-3.5" />
                  <span>
                    Send Payment SMS ({modal.smsTargetDisplay || site.adminSmsNumber})
                  </span>
                </a>
              )}
              {modal.messagePreview && (
                <button
                  type="button"
                  onClick={() => handleCopyMessage(modal.messagePreview!)}
                  className="inline-flex items-center gap-1.5 rounded-xl border border-line bg-white px-4 py-2.5 text-xs font-semibold text-navy hover:bg-paper"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      <span>Copy SMS Text</span>
                    </>
                  )}
                </button>
              )}
              {isAdminUnlocked && modal.editTab && (
                <button
                  type="button"
                  onClick={() => handleOpenEditor(modal.editTab)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-navy px-4 py-2.5 text-xs font-bold text-white transition hover:bg-navy-mid"
                >
                  <PencilLine className="h-3.5 w-3.5 text-cyan" />
                  <span>Open Admin Panel</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Private Slide-over Owner Admin & Design Studio */}
      {isAdminUnlocked && (
        <EditorDrawer
          isOpen={editorOpen}
          activeTab={editorTab}
          onTabChange={setEditorTab}
          onClose={() => setEditorOpen(false)}
          onLockAdmin={handleLockAdmin}
          adminAuthPin={adminAuthPin}
          site={site}
          onChange={setSite}
          onReset={handleReset}
          onExport={handleExportHtml}
          isExporting={isExporting}
        />
      )}
    </div>
  );
}
