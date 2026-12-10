import React, {useState} from 'react';
import {
  Check,
  Download,
  Film,
  Globe,
  Layers,
  LayoutTemplate,
  Link2,
  Lock,
  Mail,
  Palette,
  Plus,
  RotateCcw,
  Sparkles,
  Trash2,
  Unlock,
  Upload,
  Video,
  X,
} from 'lucide-react';
import {
  BUILT_IN_DESIGNS,
  adjustHex,
  type CardRadiusStyle,
  type ContactIconKey,
  type CourseIconKey,
  type DesignPreset,
  type FontPairingStyle,
  type HeroLayoutStyle,
  type SiteContent,
  type VideoItem,
} from '../data/defaultSite';
import {
  MAX_VIDEOS_PER_COURSE,
  captureVideoThumbnail,
  deleteServerVideo,
  deleteVideoBlob,
  extractYouTubeId,
  formatFileSize,
  saveVideoBlob,
  saveVideoThumbnail,
  uploadThumbnailToServer,
  uploadVideoToServer,
} from '../utils/videoStorage';

export type EditorTab = 'design' | 'videos' | 'brand' | 'courses' | 'about' | 'contact';

type UploadVisibilityMode = 'approved' | 'selected' | 'private';

interface EditorDrawerProps {
  isOpen: boolean;
  activeTab: EditorTab;
  onTabChange: (tab: EditorTab) => void;
  onClose: () => void;
  onLockAdmin: () => void;
  adminAuthPin: string;
  site: SiteContent;
  onChange: (next: SiteContent) => void;
  onReset: () => void;
  onExport: () => Promise<void>;
  isExporting: boolean;
}

const COURSE_ICONS: {value: CourseIconKey; label: string}[] = [
  {value: 'smartphone', label: 'Smartphone'},
  {value: 'wrench', label: 'Repair Tools'},
  {value: 'laptop', label: 'Software / Laptop'},
  {value: 'cpu', label: 'Microchip / IC'},
  {value: 'shield', label: 'Diagnostics'},
  {value: 'zap', label: 'Power / Charging'},
];

const CONTACT_ICONS: {value: ContactIconKey; label: string}[] = [
  {value: 'whatsapp', label: 'WhatsApp'},
  {value: 'youtube', label: 'YouTube'},
  {value: 'globe', label: 'Website / Social'},
  {value: 'phone', label: 'Phone'},
  {value: 'mail', label: 'Email'},
];

const HERO_LAYOUTS: {value: HeroLayoutStyle; label: string}[] = [
  {value: 'ocean-glow', label: 'Radial Glow'},
  {value: 'diagonal-split', label: 'Diagonal Split'},
  {value: 'midnight-minimal', label: 'Midnight Minimal'},
  {value: 'tech-grid', label: 'Circuit Grid'},
];

const CARD_RADII: {value: CardRadiusStyle; label: string}[] = [
  {value: 'sharp', label: 'Sharp (10px)'},
  {value: 'rounded', label: 'Balanced (18px)'},
  {value: 'soft', label: 'Soft (26px)'},
];

const FONT_PAIRINGS: {value: FontPairingStyle; label: string}[] = [
  {value: 'jakarta-dm', label: 'Plus Jakarta + DM Sans'},
  {value: 'space-inter', label: 'Space Grotesk + Inter'},
  {value: 'outfit-dm', label: 'Outfit + DM Sans'},
];

const TABS: {id: EditorTab; label: string; icon: React.ComponentType<{className?: string}>}[] = [
  {id: 'design', label: 'Design', icon: Palette},
  {id: 'videos', label: 'Videos', icon: Video},
  {id: 'brand', label: 'Brand', icon: LayoutTemplate},
  {id: 'courses', label: 'Courses', icon: Layers},
  {id: 'about', label: 'SMS & About', icon: Sparkles},
  {id: 'contact', label: 'Contact', icon: Globe},
];

export function EditorDrawer({
  isOpen,
  activeTab,
  onTabChange,
  onClose,
  onLockAdmin,
  adminAuthPin,
  site,
  onChange,
  onReset,
  onExport,
  isExporting,
}: EditorDrawerProps) {
  const [confirmReset, setConfirmReset] = useState(false);
  const [videoUrlInput, setVideoUrlInput] = useState('');
  const [videoTitleInput, setVideoTitleInput] = useState('');
  const [videoCourseTargetId, setVideoCourseTargetId] = useState<string>(
    () => site.courses[0]?.id ?? 'general',
  );
  const [videoAccessInput, setVideoAccessInput] = useState<'Free Preview' | 'Enrolled Students'>('Enrolled Students');
  const [uploadVisibility, setUploadVisibility] = useState<UploadVisibilityMode>('approved');
  const [uploadSelectedGmails, setUploadSelectedGmails] = useState<string[]>([]);
  const [videoDescInput, setVideoDescInput] = useState('');
  const [uploadBusy, setUploadBusy] = useState(false);
  const [uploadProgress, setUploadProgress] = useState<string | null>(null);
  const [videoError, setVideoError] = useState<string | null>(null);
  const [courseUrlInputs, setCourseUrlInputs] = useState<
    Record<string, {url: string; title: string}>
  >({});
  const [gmailInput, setGmailInput] = useState('');
  const [gmailError, setGmailError] = useState<string | null>(null);
  const [designNameInput, setDesignNameInput] = useState('');

  if (!isOpen) return null;

  const isPlaceholderSms = !site.adminSmsNumber.trim() || site.adminSmsNumber.includes('X');

  const updateField = <K extends keyof SiteContent>(key: K, value: SiteContent[K]) => {
    onChange({...site, [key]: value});
  };

  const updateDesign = (patch: Partial<DesignPreset>) => {
    updateField('activeDesign', {...site.activeDesign, ...patch});
  };

  const handleSaveCustomDesign = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedName =
      designNameInput.trim() || `Custom Design ${site.savedDesigns.length + 1}`;
    const savedPreset: DesignPreset = {
      ...site.activeDesign,
      id: `custom-${Date.now()}`,
      name: trimmedName,
    };
    onChange({
      ...site,
      activeDesign: savedPreset,
      savedDesigns: [savedPreset, ...site.savedDesigns],
    });
    setDesignNameInput('');
  };

  const handleAddCourse = () => {
    const nextCourse = {
      id: `course-${Date.now()}`,
      level: 'Intermediate',
      title: 'New Training Module',
      description: 'Describe what learners will practice and master in this training module.',
      footerLabel: 'Hands-on training',
      fee: '৳2,000',
      icon: 'cpu' as CourseIconKey,
    };
    updateField('courses', [...site.courses, nextCourse]);
  };

  const handleAddFeature = () => {
    updateField('aboutFeatures', [...site.aboutFeatures, 'Hands-on guidance']);
  };

  const handleAddSocial = () => {
    updateField('socialLinks', [
      ...site.socialLinks,
      {id: `social-${Date.now()}`, label: 'Instagram', url: ''},
    ]);
  };

  const getTargetInfo = (targetId: string) => {
    const matchedCourse = site.courses.find((c) => c.id === targetId);
    if (matchedCourse) {
      return {courseId: matchedCourse.id, category: matchedCourse.title};
    }
    return {courseId: undefined, category: 'General Tutorial'};
  };

  const countVideosForTarget = (targetId: string, fallbackCategory: string) => {
    if (targetId === 'general') {
      return site.videos.filter((v) => !v.courseId && v.category === 'General Tutorial').length;
    }
    return site.videos.filter(
      (v) => v.courseId === targetId || (!v.courseId && v.category === fallbackCategory),
    ).length;
  };

  const getEffectiveUploadVisibility = () => {
    if (uploadVisibility === 'private') {
      return {isUnlocked: false, allowedGmails: [] as string[]};
    }
    if (uploadVisibility === 'selected') {
      return {
        isUnlocked: true,
        allowedGmails: uploadSelectedGmails.map((g) => g.trim().toLowerCase()).filter(Boolean),
      };
    }
    return {isUnlocked: true, allowedGmails: [] as string[]};
  };

  const handleUploadFilesToTarget = async (
    files: FileList | null,
    targetId: string,
    access: 'Free Preview' | 'Enrolled Students' = 'Enrolled Students',
  ) => {
    if (!files || files.length === 0) return;
    setVideoError(null);
    if (uploadVisibility === 'selected' && uploadSelectedGmails.length === 0) {
      setVideoError('Select at least one approved Gmail, or switch visibility to All Approved Gmails / Private.');
      return;
    }
    const {courseId, category} = getTargetInfo(targetId);
    const existingCount = countVideosForTarget(targetId, category);
    const remainingSlots = MAX_VIDEOS_PER_COURSE - existingCount;

    if (remainingSlots <= 0) {
      setVideoError(
        `This course already has the maximum ${MAX_VIDEOS_PER_COURSE} videos. Remove a video first to upload more.`,
      );
      return;
    }

    const selectedFiles = Array.from(files).slice(0, remainingSlots);
    if (files.length > remainingSlots) {
      setVideoError(
        `Only ${remainingSlots} slot(s) left (max ${MAX_VIDEOS_PER_COURSE} videos per course). Importing the first ${selectedFiles.length} video(s).`,
      );
    }

    const visibility = getEffectiveUploadVisibility();
    setUploadBusy(true);
    try {
      const uploadedItems: VideoItem[] = [];
      for (let i = 0; i < selectedFiles.length; i++) {
        const file = selectedFiles[i];
        if (!file.type.startsWith('video/')) {
          setVideoError(`"${file.name}" is not a supported video file.`);
          continue;
        }
        setUploadProgress(`Uploading video ${i + 1} of ${selectedFiles.length}...`);
        const id = `vid-${Date.now()}-${i}-${Math.random().toString(36).slice(2, 6)}`;
        const serverSaved = await uploadVideoToServer(id, file, file.name, adminAuthPin);
        await saveVideoBlob(id, file).catch(() => {});
        const thumb = await captureVideoThumbnail(file);
        if (thumb) {
          await saveVideoThumbnail(id, thumb).catch(() => {});
          await uploadThumbnailToServer(id, thumb, adminAuthPin);
        }
        if (!serverSaved) {
          setVideoError(`"${file.name}" saved locally only — server upload did not complete.`);
        }
        const cleanTitle = file.name.replace(/\.[^.]+$/, '').replace(/[-_]+/g, ' ').trim();
        uploadedItems.push({
          id,
          courseId,
          title: cleanTitle || `Lesson ${existingCount + i + 1}`,
          description: 'Uploaded practical repair lesson.',
          category,
          access,
          isUnlocked: visibility.isUnlocked,
          allowedGmails: visibility.allowedGmails,
          sourceType: 'upload',
          fileName: file.name,
          fileSize: file.size,
          createdAt: new Date().toISOString(),
        });
      }
      if (uploadedItems.length > 0) {
        updateField('videos', [...site.videos, ...uploadedItems]);
      }
    } catch {
      setVideoError('Could not upload video file.');
    } finally {
      setUploadBusy(false);
      setUploadProgress(null);
    }
  };

  const handleAddVideoUrlToTarget = (
    targetId: string,
    rawUrl: string,
    rawTitle: string,
    rawDesc: string,
    access: 'Free Preview' | 'Enrolled Students',
  ): boolean => {
    setVideoError(null);
    const url = rawUrl.trim();
    if (!url) {
      setVideoError('Enter a YouTube link or direct video URL.');
      return false;
    }
    if (uploadVisibility === 'selected' && uploadSelectedGmails.length === 0) {
      setVideoError('Select at least one approved Gmail, or switch visibility to All Approved Gmails / Private.');
      return false;
    }
    const {courseId, category} = getTargetInfo(targetId);
    const existingCount = countVideosForTarget(targetId, category);
    if (existingCount >= MAX_VIDEOS_PER_COURSE) {
      setVideoError(`Maximum ${MAX_VIDEOS_PER_COURSE} videos reached for this course.`);
      return false;
    }
    const visibility = getEffectiveUploadVisibility();
    const id = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const newVideo: VideoItem = {
      id,
      courseId,
      title: rawTitle.trim() || `Lesson ${existingCount + 1}`,
      description:
        rawDesc.trim() || 'Step-by-step mobile servicing and repair walkthrough.',
      category,
      access,
      isUnlocked: visibility.isUnlocked,
      allowedGmails: visibility.allowedGmails,
      sourceType: 'url',
      url,
      createdAt: new Date().toISOString(),
    };
    updateField('videos', [...site.videos, newVideo]);
    return true;
  };

  const handleAddVideoUrl = (e: React.FormEvent) => {
    e.preventDefault();
    const ok = handleAddVideoUrlToTarget(
      videoCourseTargetId,
      videoUrlInput,
      videoTitleInput,
      videoDescInput,
      videoAccessInput,
    );
    if (ok) {
      setVideoUrlInput('');
      setVideoTitleInput('');
      setVideoDescInput('');
    }
  };

  const handleToggleVideoUnlock = (videoId: string) => {
    updateField(
      'videos',
      site.videos.map((v) => (v.id === videoId ? {...v, isUnlocked: !v.isUnlocked} : v)),
    );
  };

  const handleToggleVideoSpecificGmail = (videoId: string, gmail: string) => {
    const normalized = gmail.trim().toLowerCase();
    updateField(
      'videos',
      site.videos.map((v) => {
        if (v.id !== videoId) return v;
        const current = (v.allowedGmails || []).map((g) => g.trim().toLowerCase());
        const next = current.includes(normalized)
          ? current.filter((g) => g !== normalized)
          : [...current, normalized];
        return {...v, isUnlocked: true, allowedGmails: next};
      }),
    );
  };

  const handleSetAllCourseVideosUnlock = (
    courseId: string,
    courseTitle: string,
    unlocked: boolean,
  ) => {
    updateField(
      'videos',
      site.videos.map((v) =>
        v.courseId === courseId || (!v.courseId && v.category === courseTitle)
          ? {...v, isUnlocked: unlocked}
          : v,
      ),
    );
  };

  const handleDeleteVideo = async (video: VideoItem) => {
    if (video.sourceType === 'upload') {
      await deleteServerVideo(video.id, adminAuthPin);
      try {
        await deleteVideoBlob(video.id);
      } catch {
        // Ignore missing blob cleanup errors
      }
    }
    updateField(
      'videos',
      site.videos.filter((v) => v.id !== video.id),
    );
  };

  const handleAddAllowedGmails = (e: React.FormEvent) => {
    e.preventDefault();
    setGmailError(null);
    const candidates = gmailInput
      .split(/[\s,;]+/)
      .map((item) => item.trim().toLowerCase())
      .filter(Boolean);
    if (candidates.length === 0) {
      setGmailError('Enter a student Gmail address (e.g. student@gmail.com).');
      return;
    }
    const invalid = candidates.filter((email) => !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email));
    if (invalid.length > 0) {
      setGmailError(`Invalid email address: ${invalid[0]}`);
      return;
    }
    const merged = Array.from(
      new Set([...site.allowedGmails.map((g) => g.trim().toLowerCase()), ...candidates]),
    );
    updateField('allowedGmails', merged);
    setGmailInput('');
  };

  const handleRemoveAllowedGmail = (emailToRemove: string) => {
    const target = emailToRemove.trim().toLowerCase();
    updateField(
      'allowedGmails',
      site.allowedGmails.filter((g) => g.trim().toLowerCase() !== target),
    );
  };

  const renderGmailAllowlistBox = () => (
    <div className="rounded-xl border border-emerald-200 bg-emerald-50/60 p-4">
      <div className="flex items-center justify-between gap-2">
        <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy">
          <Mail className="h-4 w-4 text-emerald-700" />
          <span>Approved Student Gmails ({site.allowedGmails.length})</span>
        </h3>
        <span className="rounded-md bg-white px-2 py-0.5 text-[10px] font-bold text-emerald-800 shadow-2xs">
          Gmail Access Only
        </span>
      </div>
      <p className="mt-1 text-xs text-slate-600">
        Only people whose Gmail you add here can see unlocked course lessons and videos. Anyone else cannot see the videos.
      </p>
      <form onSubmit={handleAddAllowedGmails} className="mt-2.5 flex gap-2">
        <input
          type="text"
          value={gmailInput}
          onChange={(e) => setGmailInput(e.target.value)}
          placeholder="student@gmail.com (comma separated)"
          className="flex-1 rounded-lg border border-emerald-200 bg-white px-3 py-1.5 text-xs text-ink outline-none focus:border-emerald-500"
        />
        <button
          type="submit"
          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-emerald-700 px-3 py-1.5 text-xs font-bold text-white transition hover:bg-emerald-800"
        >
          <Plus className="h-3.5 w-3.5" /> Add Gmail
        </button>
      </form>
      {gmailError && (
        <p className="mt-2 rounded-lg bg-red-50 px-2.5 py-1.5 text-xs font-medium text-red-700">
          {gmailError}
        </p>
      )}
      {site.allowedGmails.length > 0 ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {site.allowedGmails.map((email) => (
            <span
              key={email}
              className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-navy"
            >
              <span>{email}</span>
              <button
                type="button"
                onClick={() => handleRemoveAllowedGmail(email)}
                aria-label={`Remove ${email}`}
                className="rounded p-0.5 text-red-600 hover:bg-red-50"
              >
                <X className="h-3 w-3" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-2.5 text-[11px] font-medium text-amber-800">
          No student Gmails added yet — currently only you (Owner) can see any videos.
        </p>
      )}
    </div>
  );

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-[#041326]/70 backdrop-blur-xs">
      <div
        className="flex h-full w-full max-w-xl flex-col bg-white shadow-2xl"
        role="dialog"
        aria-modal="true"
        aria-label="Website Admin Panel"
      >
        {/* Drawer Header */}
        <div className="flex items-center justify-between border-b border-line bg-navy px-6 py-4 text-white">
          <div>
            <h2 className="font-display text-lg font-bold tracking-tight">
              Owner Admin Panel
            </h2>
            <p className="text-xs text-slate-300">
              Private studio: design unlimited themes, upload videos, and manage SMS payments.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onLockAdmin}
              className="inline-flex items-center gap-1 rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-white/20"
              title="Lock and hide admin controls from public view"
            >
              <Lock className="h-3.5 w-3.5 text-cyan-soft" />
              <span>Lock</span>
            </button>
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-white/20 p-2 text-slate-200 transition hover:bg-white/10 hover:text-white"
              aria-label="Close admin panel"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="grid grid-cols-6 gap-1 border-b border-line bg-paper p-2">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onTabChange(tab.id)}
                className={`flex flex-col items-center justify-center gap-1 rounded-lg px-1.5 py-2 text-[11px] font-semibold transition ${
                  active
                    ? 'bg-navy text-white shadow-xs'
                    : 'text-slate-600 hover:bg-white hover:text-navy'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span className="truncate">{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Tab Form Body */}
        <div className="flex-1 space-y-5 overflow-y-auto p-6 text-sm">
          {activeTab === 'design' && (
            <>
              <div className="rounded-xl border border-line bg-paper p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-navy">
                    Theme Presets & Saved Designs
                  </h3>
                  <span className="text-[11px] font-semibold text-slate-500">
                    Active: {site.activeDesign.name}
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {[...BUILT_IN_DESIGNS, ...site.savedDesigns].map((preset) => {
                    const isCustom = site.savedDesigns.some((d) => d.id === preset.id);
                    const isSelected = site.activeDesign.id === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className={`flex items-center justify-between rounded-xl border p-2.5 transition ${
                          isSelected
                            ? 'border-navy bg-white shadow-xs'
                            : 'border-slate-200 bg-white/75 hover:border-slate-300'
                        }`}
                      >
                        <button
                          type="button"
                          onClick={() => updateField('activeDesign', preset)}
                          className="flex min-w-0 flex-1 items-center gap-2.5 text-left"
                        >
                          <svg
                            viewBox="0 0 32 24"
                            className="h-6 w-8 shrink-0 rounded-lg border border-slate-200"
                            aria-hidden="true"
                          >
                            <rect x="0" y="0" width="16" height="24" fill={preset.primaryColor} />
                            <rect x="16" y="0" width="16" height="24" fill={preset.accentColor} />
                          </svg>
                          <span className="truncate text-xs font-bold text-navy">
                            {preset.name}
                          </span>
                        </button>
                        {isCustom && (
                          <button
                            type="button"
                            onClick={() =>
                              updateField(
                                'savedDesigns',
                                site.savedDesigns.filter((d) => d.id !== preset.id),
                              )
                            }
                            aria-label={`Delete ${preset.name}`}
                            className="ml-1 rounded-md p-1 text-red-600 hover:bg-red-50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>

                <form onSubmit={handleSaveCustomDesign} className="mt-4 flex gap-2">
                  <input
                    type="text"
                    value={designNameInput}
                    onChange={(e) => setDesignNameInput(e.target.value)}
                    placeholder="Save current design name (e.g. Workshop Red)"
                    className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-ink"
                  />
                  <button
                    type="submit"
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-navy px-3 py-2 text-xs font-bold text-white hover:bg-navy-mid"
                  >
                    <Plus className="h-3.5 w-3.5" /> Save Design
                  </button>
                </form>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <div className="mb-3 flex items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-navy">
                    Custom Colors
                  </h3>
                  <button
                    type="button"
                    onClick={() => updateField('activeDesign', BUILT_IN_DESIGNS[0])}
                    className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-bold text-navy transition hover:border-cyan"
                  >
                    <RotateCcw className="h-3 w-3" />
                    <span>Restore Original</span>
                  </button>
                </div>
                <div className="grid grid-cols-3 gap-3">
                  <label className="block rounded-lg border border-slate-200 bg-white p-2.5 text-center">
                    <span className="block text-[11px] font-semibold text-slate-600">
                      Primary Dark
                    </span>
                    <input
                      type="color"
                      value={site.activeDesign.primaryColor}
                      onChange={(e) => {
                        const base = e.target.value;
                        updateDesign({
                          name: 'Custom Theme',
                          primaryColor: base,
                          deepColor: adjustHex(base, -0.18),
                          midColor: adjustHex(base, 0.14),
                        });
                      }}
                      className="mx-auto mt-1.5 h-8 w-full cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="mt-1 block font-mono text-[10px] uppercase text-slate-500">
                      {site.activeDesign.primaryColor}
                    </span>
                  </label>

                  <label className="block rounded-lg border border-slate-200 bg-white p-2.5 text-center">
                    <span className="block text-[11px] font-semibold text-slate-600">
                      Accent Highlight
                    </span>
                    <input
                      type="color"
                      value={site.activeDesign.accentColor}
                      onChange={(e) => {
                        const accent = e.target.value;
                        updateDesign({
                          name: 'Custom Theme',
                          accentColor: accent,
                          accentSoftColor: adjustHex(accent, 0.45),
                        });
                      }}
                      className="mx-auto mt-1.5 h-8 w-full cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="mt-1 block font-mono text-[10px] uppercase text-slate-500">
                      {site.activeDesign.accentColor}
                    </span>
                  </label>

                  <label className="block rounded-lg border border-slate-200 bg-white p-2.5 text-center">
                    <span className="block text-[11px] font-semibold text-slate-600">
                      Section Surface
                    </span>
                    <input
                      type="color"
                      value={site.activeDesign.surfaceColor}
                      onChange={(e) =>
                        updateDesign({
                          name: 'Custom Theme',
                          surfaceColor: e.target.value,
                        })
                      }
                      className="mx-auto mt-1.5 h-8 w-full cursor-pointer rounded border-0 bg-transparent"
                    />
                    <span className="mt-1 block font-mono text-[10px] uppercase text-slate-500">
                      {site.activeDesign.surfaceColor}
                    </span>
                  </label>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Layout, Corners & Typography
                </h3>
                <div className="space-y-3">
                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Hero Background Style
                    </span>
                    <div className="grid grid-cols-2 gap-2">
                      {HERO_LAYOUTS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateDesign({heroLayout: opt.value})}
                          className={`rounded-lg border px-3 py-2 text-xs font-bold transition ${
                            site.activeDesign.heroLayout === opt.value
                              ? 'border-navy bg-navy text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <span className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Card Corner Style
                    </span>
                    <div className="grid grid-cols-3 gap-2">
                      {CARD_RADII.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => updateDesign({cardRadius: opt.value})}
                          className={`rounded-lg border px-2.5 py-2 text-xs font-bold transition ${
                            site.activeDesign.cardRadius === opt.value
                              ? 'border-navy bg-navy text-white'
                              : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300'
                          }`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold text-slate-600">
                      Font Pairing
                    </label>
                    <select
                      value={site.activeDesign.fontPairing}
                      onChange={(e) =>
                        updateDesign({fontPairing: e.target.value as FontPairingStyle})
                      }
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-ink"
                    >
                      {FONT_PAIRINGS.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                          {opt.label}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'videos' && (
            <>
              {renderGmailAllowlistBox()}

              <div className="rounded-xl border border-cyan/35 bg-[#f2fbfd] p-4">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy">
                    <Upload className="h-4 w-4 text-[#078da7]" />
                    <span>Upload Course Videos (Up to {MAX_VIDEOS_PER_COURSE} / Course)</span>
                  </h3>
                  <span className="rounded-md bg-white px-2 py-0.5 text-[11px] font-bold text-navy shadow-2xs">
                    {countVideosForTarget(
                      videoCourseTargetId,
                      getTargetInfo(videoCourseTargetId).category,
                    )}{' '}
                    / {MAX_VIDEOS_PER_COURSE}
                  </span>
                </div>
                <p className="mt-1 text-xs text-slate-600">
                  Uploaded videos sync to the server so approved Gmail users can watch on any device, while public visitors see nothing.
                </p>

                <div className="mt-3 grid grid-cols-2 gap-2">
                  <select
                    value={videoCourseTargetId}
                    onChange={(e) => setVideoCourseTargetId(e.target.value)}
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-ink"
                  >
                    {site.courses.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.title} ({countVideosForTarget(c.id, c.title)}/{MAX_VIDEOS_PER_COURSE})
                      </option>
                    ))}
                    <option value="general">
                      General Tutorial ({countVideosForTarget('general', 'General Tutorial')}/{MAX_VIDEOS_PER_COURSE})
                    </option>
                  </select>
                  <select
                    value={videoAccessInput}
                    onChange={(e) =>
                      setVideoAccessInput(
                        e.target.value as 'Free Preview' | 'Enrolled Students',
                      )
                    }
                    className="rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-medium text-ink"
                  >
                    <option value="Enrolled Students">Course Lesson</option>
                    <option value="Free Preview">Free Preview</option>
                  </select>
                </div>

                <div className="mt-2.5 rounded-lg border border-slate-200 bg-white p-2.5">
                  <label className="mb-1 block text-[11px] font-bold text-navy">
                    Who can see newly uploaded videos?
                  </label>
                  <select
                    value={uploadVisibility}
                    onChange={(e) => setUploadVisibility(e.target.value as UploadVisibilityMode)}
                    className="w-full rounded-lg border border-slate-200 bg-paper px-2.5 py-1.5 text-xs font-semibold text-navy"
                  >
                    <option value="approved">All Approved Gmails (Hidden from Public)</option>
                    <option value="selected">Selected Gmails Only (Pick Specific Users)</option>
                    <option value="private">Private (Only Me / Admin)</option>
                  </select>
                  {uploadVisibility === 'selected' && (
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {site.allowedGmails.length === 0 ? (
                        <span className="text-[11px] text-amber-800">
                          Add approved student Gmails above first.
                        </span>
                      ) : (
                        site.allowedGmails.map((email) => {
                          const checked = uploadSelectedGmails.includes(email);
                          return (
                            <button
                              key={email}
                              type="button"
                              onClick={() =>
                                setUploadSelectedGmails((prev) =>
                                  checked ? prev.filter((g) => g !== email) : [...prev, email],
                                )
                              }
                              className={`inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-semibold ${
                                checked
                                  ? 'border-emerald-500 bg-emerald-50 text-emerald-800'
                                  : 'border-slate-200 bg-white text-slate-600'
                              }`}
                            >
                              <Check className={`h-3 w-3 ${checked ? 'opacity-100' : 'opacity-25'}`} />
                              <span>{email}</span>
                            </button>
                          );
                        })
                      )}
                    </div>
                  )}
                </div>

                <label className="mt-3 flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#18c6d9]/50 bg-white px-4 py-5 text-center transition hover:border-cyan hover:bg-[#f9feff]">
                  <Film className="h-7 w-7 text-[#078da7]" />
                  <span className="text-xs font-bold text-navy">
                    {uploadBusy
                      ? uploadProgress || 'Uploading videos...'
                      : 'Click to select up to 50 video files at once'}
                  </span>
                  <span className="text-[11px] text-slate-500">
                    MP4, WebM, MOV supported · Synced for approved users
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    multiple
                    disabled={uploadBusy}
                    onChange={(e) => {
                      void handleUploadFilesToTarget(
                        e.target.files,
                        videoCourseTargetId,
                        videoAccessInput,
                      );
                      e.target.value = '';
                    }}
                    className="hidden"
                  />
                </label>

                {videoError && (
                  <p className="mt-2 rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                    {videoError}
                  </p>
                )}
              </div>

              <form
                onSubmit={handleAddVideoUrl}
                className="rounded-xl border border-line bg-paper p-4"
              >
                <h3 className="flex items-center gap-2 font-display text-sm font-bold text-navy">
                  <Link2 className="h-4 w-4 text-[#078da7]" />
                  <span>Or Add YouTube / Video Link</span>
                </h3>
                <p className="mt-1 text-xs text-slate-600">
                  Added to the selected course above as Private until you unlock it for the public.
                </p>
                <div className="mt-3 space-y-2.5">
                  <input
                    type="url"
                    value={videoUrlInput}
                    onChange={(e) => setVideoUrlInput(e.target.value)}
                    placeholder="https://youtube.com/watch?v=... or .mp4 link"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-ink"
                  />
                  <input
                    type="text"
                    value={videoTitleInput}
                    onChange={(e) => setVideoTitleInput(e.target.value)}
                    placeholder="Lesson title (e.g. Charging IC Replacement)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-ink"
                  />
                  <textarea
                    rows={2}
                    value={videoDescInput}
                    onChange={(e) => setVideoDescInput(e.target.value)}
                    placeholder="Short lesson description (optional)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-ink"
                  />
                  <button
                    type="submit"
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white transition hover:bg-navy-mid"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Video Link
                  </button>
                </div>
              </form>

              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Videos Section Heading
                </h3>
                <div className="space-y-2.5">
                  <input
                    type="text"
                    value={site.videosKicker}
                    onChange={(e) => updateField('videosKicker', e.target.value)}
                    placeholder="Section kicker"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <input
                    type="text"
                    value={site.videosHeading}
                    onChange={(e) => updateField('videosHeading', e.target.value)}
                    placeholder="Section heading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                  />
                  <textarea
                    rows={2}
                    value={site.videosSubheading}
                    onChange={(e) => updateField('videosSubheading', e.target.value)}
                    placeholder="Section subheading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h3 className="font-display text-sm font-bold text-navy">
                    All Videos ({site.videos.length})
                  </h3>
                  {site.videos.length > 0 && (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'videos',
                            site.videos.map((v) => ({...v, isUnlocked: true})),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1 text-[11px] font-bold text-white hover:bg-emerald-700"
                      >
                        <Unlock className="h-3 w-3" /> Unlock All
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          updateField(
                            'videos',
                            site.videos.map((v) => ({...v, isUnlocked: false})),
                          )
                        }
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                      >
                        <Lock className="h-3 w-3" /> Lock All
                      </button>
                    </div>
                  )}
                </div>

                {site.videos.length === 0 ? (
                  <p className="rounded-xl border border-dashed border-slate-300 p-4 text-center text-xs text-slate-500">
                    No videos added yet. Upload videos into any course above.
                  </p>
                ) : (
                  site.videos.map((video, idx) => {
                    const ytId =
                      video.sourceType === 'url' && video.url
                        ? extractYouTubeId(video.url)
                        : null;
                    return (
                      <div
                        key={video.id}
                        className={`space-y-2.5 rounded-xl border p-3.5 shadow-xs ${
                          video.isUnlocked
                            ? 'border-emerald-200 bg-white'
                            : 'border-amber-200 bg-amber-50/40'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-[#078da7]">
                            #{idx + 1} ·{' '}
                            {video.sourceType === 'upload'
                              ? `File ${formatFileSize(video.fileSize) ? `(${formatFileSize(video.fileSize)})` : ''}`
                              : ytId
                                ? 'YouTube'
                                : 'Link'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleToggleVideoUnlock(video.id)}
                              className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1 text-[11px] font-bold transition ${
                                video.isUnlocked
                                  ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                                  : 'bg-amber-500 text-white hover:bg-amber-600'
                              }`}
                            >
                              {video.isUnlocked ? (
                                <>
                                  <Unlock className="h-3 w-3" /> Unlocked (Gmail List)
                                </>
                              ) : (
                                <>
                                  <Lock className="h-3 w-3" /> Private (Only Me)
                                </>
                              )}
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                void handleDeleteVideo(video);
                              }}
                              className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        </div>
                        <input
                          type="text"
                          value={video.title}
                          onChange={(e) => {
                            const next = [...site.videos];
                            next[idx] = {...video, title: e.target.value};
                            updateField('videos', next);
                          }}
                          className="w-full rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-ink"
                        />
                        <div className="grid grid-cols-2 gap-2">
                          <select
                            value={video.courseId ?? 'general'}
                            onChange={(e) => {
                              const {courseId, category} = getTargetInfo(e.target.value);
                              const next = [...site.videos];
                              next[idx] = {...video, courseId, category};
                              updateField('videos', next);
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-ink"
                          >
                            {site.courses.map((c) => (
                              <option key={c.id} value={c.id}>
                                {c.title}
                              </option>
                            ))}
                            <option value="general">General Tutorial</option>
                          </select>
                          <select
                            value={video.access}
                            onChange={(e) => {
                              const next = [...site.videos];
                              next[idx] = {
                                ...video,
                                access: e.target.value as 'Free Preview' | 'Enrolled Students',
                              };
                              updateField('videos', next);
                            }}
                            className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-ink"
                          >
                            <option value="Enrolled Students">Course Lesson</option>
                            <option value="Free Preview">Free Preview</option>
                          </select>
                        </div>
                        <textarea
                          rows={2}
                          value={video.description}
                          onChange={(e) => {
                            const next = [...site.videos];
                            next[idx] = {...video, description: e.target.value};
                            updateField('videos', next);
                          }}
                          className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-xs text-ink"
                        />
                        {video.isUnlocked && site.allowedGmails.length > 0 && (
                          <div className="rounded-lg border border-slate-200 bg-paper p-2">
                            <div className="mb-1.5 flex items-center justify-between gap-2">
                              <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">
                                {video.allowedGmails && video.allowedGmails.length > 0
                                  ? `Visible to ${video.allowedGmails.length} Selected Gmail(s)`
                                  : 'Visible to All Approved Gmails'}
                              </span>
                              {video.allowedGmails && video.allowedGmails.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateField(
                                      'videos',
                                      site.videos.map((item) =>
                                        item.id === video.id
                                          ? {...item, allowedGmails: []}
                                          : item,
                                      ),
                                    )
                                  }
                                  className="text-[10px] font-bold text-[#078da7] hover:underline"
                                >
                                  Allow All Approved
                                </button>
                              )}
                            </div>
                            <div className="flex flex-wrap gap-1">
                              {site.allowedGmails.map((email) => {
                                const specificList = video.allowedGmails || [];
                                const isChecked = specificList.includes(email);
                                return (
                                  <button
                                    key={email}
                                    type="button"
                                    onClick={() => handleToggleVideoSpecificGmail(video.id, email)}
                                    className={`inline-flex items-center gap-1 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${
                                      specificList.length === 0 || isChecked
                                        ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                                        : 'border-slate-200 bg-white text-slate-500'
                                    }`}
                                  >
                                    <span>{email}</span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </>
          )}

          {activeTab === 'brand' && (
            <>
              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Academy Identity, Admin SMS & Security
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Brand Name
                    </label>
                    <input
                      type="text"
                      value={site.brandName}
                      onChange={(e) => updateField('brandName', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Tagline (Footer & Hero Caption)
                    </label>
                    <input
                      type="text"
                      value={site.brandTagline}
                      onChange={(e) => updateField('brandTagline', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                  </div>
                  <div>
                    <div className="mb-1 flex items-center justify-between">
                      <label className="text-xs font-semibold text-slate-600">
                        Admin Payment SMS Number (SIM)
                      </label>
                      {isPlaceholderSms ? (
                        <span className="text-[11px] font-semibold text-amber-600">
                          Set your SIM number
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700">
                          <Check className="h-3 w-3" /> Receiving SMS
                        </span>
                      )}
                    </div>
                    <input
                      type="text"
                      value={site.adminSmsNumber}
                      onChange={(e) => updateField('adminSmsNumber', e.target.value)}
                      placeholder="e.g. 01301883851"
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Owner Admin PIN
                      </label>
                      <input
                        type="text"
                        value={site.adminPin}
                        onChange={(e) => updateField('adminPin', e.target.value)}
                        placeholder="e.g. 3851"
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono font-semibold text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Top Bar Button Label
                      </label>
                      <input
                        type="text"
                        value={site.navCtaLabel}
                        onChange={(e) => updateField('navCtaLabel', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Hero Content
                </h3>
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Hero Eyebrow
                    </label>
                    <input
                      type="text"
                      value={site.heroEyebrow}
                      onChange={(e) => updateField('heroEyebrow', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Line 1
                      </label>
                      <input
                        type="text"
                        value={site.heroHeadlineLine1}
                        onChange={(e) => updateField('heroHeadlineLine1', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Accent Line 2
                      </label>
                      <input
                        type="text"
                        value={site.heroHeadlineAccent}
                        onChange={(e) => updateField('heroHeadlineAccent', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Line 3
                      </label>
                      <input
                        type="text"
                        value={site.heroHeadlineLine3}
                        onChange={(e) => updateField('heroHeadlineLine3', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Hero Description
                    </label>
                    <textarea
                      rows={3}
                      value={site.heroDescription}
                      onChange={(e) => updateField('heroDescription', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Primary CTA
                      </label>
                      <input
                        type="text"
                        value={site.heroPrimaryCta}
                        onChange={(e) => updateField('heroPrimaryCta', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Secondary CTA
                      </label>
                      <input
                        type="text"
                        value={site.heroSecondaryCta}
                        onChange={(e) => updateField('heroSecondaryCta', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-semibold text-slate-600">
                      Bottom Highlight Line
                    </label>
                    <input
                      type="text"
                      value={site.heroNote}
                      onChange={(e) => updateField('heroNote', e.target.value)}
                      className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Logo Card Top Badge
                      </label>
                      <input
                        type="text"
                        value={site.heroBadgeTitle}
                        onChange={(e) => updateField('heroBadgeTitle', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Top Badge Subtext
                      </label>
                      <input
                        type="text"
                        value={site.heroBadgeSubtitle}
                        onChange={(e) => updateField('heroBadgeSubtitle', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Bottom Card Title
                      </label>
                      <input
                        type="text"
                        value={site.heroFloatingLabel}
                        onChange={(e) => updateField('heroFloatingLabel', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-semibold text-slate-600">
                        Bottom Card Subtitle
                      </label>
                      <input
                        type="text"
                        value={site.heroFloatingCaption}
                        onChange={(e) => updateField('heroFloatingCaption', e.target.value)}
                        className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'courses' && (
            <>
              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Highlight Strip (3 Columns)
                </h3>
                <div className="space-y-3">
                  {site.stats.map((stat, idx) => (
                    <div key={stat.id} className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={stat.title}
                        onChange={(e) => {
                          const next = [...site.stats];
                          next[idx] = {...stat, title: e.target.value};
                          updateField('stats', next);
                        }}
                        placeholder="Heading"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                      />
                      <input
                        type="text"
                        value={stat.subtitle}
                        onChange={(e) => {
                          const next = [...site.stats];
                          next[idx] = {...stat, subtitle: e.target.value};
                          updateField('stats', next);
                        }}
                        placeholder="Subtitle"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Courses Section Heading
                </h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    value={site.coursesKicker}
                    onChange={(e) => updateField('coursesKicker', e.target.value)}
                    placeholder="Kicker"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <input
                    type="text"
                    value={site.coursesHeading}
                    onChange={(e) => updateField('coursesHeading', e.target.value)}
                    placeholder="Section heading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                  />
                  <textarea
                    rows={2}
                    value={site.coursesSubheading}
                    onChange={(e) => updateField('coursesSubheading', e.target.value)}
                    placeholder="Subheading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                </div>
              </div>

              {renderGmailAllowlistBox()}

              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-navy">
                    Training Courses ({site.courses.length})
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddCourse}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-navy-mid"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Course
                  </button>
                </div>

                {site.courses.map((course, idx) => (
                  <div
                    key={course.id}
                    className="space-y-2.5 rounded-xl border border-line bg-white p-4 shadow-xs"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold uppercase tracking-wider text-cyan">
                        Course {idx + 1}
                      </span>
                      {site.courses.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'courses',
                              site.courses.filter((c) => c.id !== course.id),
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-md px-2 py-1 text-xs font-medium text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="h-3.5 w-3.5" /> Remove
                        </button>
                      )}
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={course.level}
                        onChange={(e) => {
                          const next = [...site.courses];
                          next[idx] = {...course, level: e.target.value};
                          updateField('courses', next);
                        }}
                        placeholder="Level (e.g. Beginner Level)"
                        className="rounded-lg border border-slate-200 px-3 py-2 text-ink"
                      />
                      <select
                        value={course.icon}
                        onChange={(e) => {
                          const next = [...site.courses];
                          next[idx] = {
                            ...course,
                            icon: e.target.value as CourseIconKey,
                          };
                          updateField('courses', next);
                        }}
                        className="rounded-lg border border-slate-200 px-3 py-2 text-ink"
                      >
                        {COURSE_ICONS.map((opt) => (
                          <option key={opt.value} value={opt.value}>
                            {opt.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <input
                      type="text"
                      value={course.title}
                      onChange={(e) => {
                        const next = [...site.courses];
                        next[idx] = {...course, title: e.target.value};
                        updateField('courses', next);
                      }}
                      placeholder="Course title"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 font-semibold text-ink"
                    />
                    <textarea
                      rows={2}
                      value={course.description}
                      onChange={(e) => {
                        const next = [...site.courses];
                        next[idx] = {...course, description: e.target.value};
                        updateField('courses', next);
                      }}
                      placeholder="Course description"
                      className="w-full rounded-lg border border-slate-200 px-3 py-2 text-ink"
                    />
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={course.footerLabel}
                        onChange={(e) => {
                          const next = [...site.courses];
                          next[idx] = {...course, footerLabel: e.target.value};
                          updateField('courses', next);
                        }}
                        placeholder="Footer label"
                        className="rounded-lg border border-slate-200 px-3 py-2 text-ink"
                      />
                      <input
                        type="text"
                        value={course.fee}
                        onChange={(e) => {
                          const next = [...site.courses];
                          next[idx] = {...course, fee: e.target.value};
                          updateField('courses', next);
                        }}
                        placeholder="Fee (e.g. ৳2,000)"
                        className="rounded-lg border border-slate-200 px-3 py-2 font-semibold text-ink"
                      />
                    </div>

                    {/* Direct Course Video Uploader (Up to 50 Videos per Course) */}
                    {(() => {
                      const courseVideos = site.videos.filter(
                        (v) =>
                          v.courseId === course.id ||
                          (!v.courseId && v.category === course.title),
                      );
                      const unlockedCount = courseVideos.filter((v) => v.isUnlocked).length;
                      const draftUrl = courseUrlInputs[course.id] ?? {url: '', title: ''};
                      return (
                        <div className="mt-3 rounded-xl border border-cyan/35 bg-[#f4fbfd] p-3">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-xs font-bold text-navy">
                              <Video className="h-3.5 w-3.5 text-[#078da7]" />
                              <span>
                                Course Videos ({courseVideos.length} / {MAX_VIDEOS_PER_COURSE})
                              </span>
                            </span>
                            <span className="text-[11px] font-semibold text-slate-600">
                              {unlockedCount} public · {courseVideos.length - unlockedCount} private
                            </span>
                          </div>

                          <div className="mt-2.5 flex flex-wrap items-center gap-2">
                            <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-navy px-3 py-1.5 text-xs font-bold text-white transition hover:bg-navy-mid">
                              <Upload className="h-3.5 w-3.5 text-cyan" />
                              <span>
                                {uploadBusy
                                  ? uploadProgress || 'Uploading...'
                                  : 'Upload Videos (Max 50)'}
                              </span>
                              <input
                                type="file"
                                accept="video/*"
                                multiple
                                disabled={uploadBusy}
                                onChange={(e) => {
                                  void handleUploadFilesToTarget(
                                    e.target.files,
                                    course.id,
                                    'Enrolled Students',
                                  );
                                  e.target.value = '';
                                }}
                                className="hidden"
                              />
                            </label>
                            {courseVideos.length > 0 && (
                              <>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetAllCourseVideosUnlock(course.id, course.title, true)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg bg-emerald-600 px-2.5 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-700"
                                >
                                  <Unlock className="h-3 w-3" /> Unlock All
                                </button>
                                <button
                                  type="button"
                                  onClick={() =>
                                    handleSetAllCourseVideosUnlock(course.id, course.title, false)
                                  }
                                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-[11px] font-bold text-slate-700 hover:bg-slate-50"
                                >
                                  <Lock className="h-3 w-3" /> Lock All
                                </button>
                              </>
                            )}
                          </div>

                          <div className="mt-2.5 flex flex-col gap-1.5 sm:flex-row">
                            <input
                              type="url"
                              value={draftUrl.url}
                              onChange={(e) =>
                                setCourseUrlInputs((prev) => ({
                                  ...prev,
                                  [course.id]: {...draftUrl, url: e.target.value},
                                }))
                              }
                              placeholder="Or paste YouTube / .mp4 link"
                              className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-ink"
                            />
                            <input
                              type="text"
                              value={draftUrl.title}
                              onChange={(e) =>
                                setCourseUrlInputs((prev) => ({
                                  ...prev,
                                  [course.id]: {...draftUrl, title: e.target.value},
                                }))
                              }
                              placeholder="Lesson title"
                              className="sm:w-32 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-ink"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const added = handleAddVideoUrlToTarget(
                                  course.id,
                                  draftUrl.url,
                                  draftUrl.title,
                                  '',
                                  'Enrolled Students',
                                );
                                if (added) {
                                  setCourseUrlInputs((prev) => ({
                                    ...prev,
                                    [course.id]: {url: '', title: ''},
                                  }));
                                }
                              }}
                              className="inline-flex items-center justify-center gap-1 rounded-lg border border-navy bg-white px-2.5 py-1.5 text-xs font-bold text-navy hover:bg-navy hover:text-white"
                            >
                              <Plus className="h-3.5 w-3.5" /> Add
                            </button>
                          </div>

                          {courseVideos.length > 0 && (
                            <div className="mt-3 max-h-52 space-y-1.5 overflow-y-auto pr-1">
                              {courseVideos.map((vid, vIdx) => (
                                <div
                                  key={vid.id}
                                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                                >
                                  <span className="font-mono text-[10px] font-bold text-slate-400">
                                    {String(vIdx + 1).padStart(2, '0')}
                                  </span>
                                  <input
                                    type="text"
                                    value={vid.title}
                                    onChange={(e) =>
                                      updateField(
                                        'videos',
                                        site.videos.map((item) =>
                                          item.id === vid.id
                                            ? {...item, title: e.target.value}
                                            : item,
                                        ),
                                      )
                                    }
                                    className="min-w-0 flex-1 border-0 bg-transparent px-1 py-0.5 text-xs font-semibold text-ink outline-none focus:bg-slate-50"
                                  />
                                  <button
                                    type="button"
                                    onClick={() => handleToggleVideoUnlock(vid.id)}
                                    className={`inline-flex shrink-0 items-center gap-1 rounded px-2 py-0.5 text-[10px] font-bold ${
                                      vid.isUnlocked
                                        ? 'bg-emerald-100 text-emerald-800 hover:bg-emerald-200'
                                        : 'bg-amber-100 text-amber-800 hover:bg-amber-200'
                                    }`}
                                  >
                                    {vid.isUnlocked ? (
                                      <>
                                        <Unlock className="h-2.5 w-2.5" /> Gmail
                                      </>
                                    ) : (
                                      <>
                                        <Lock className="h-2.5 w-2.5" /> Private
                                      </>
                                    )}
                                  </button>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      void handleDeleteVideo(vid);
                                    }}
                                    aria-label={`Delete ${vid.title}`}
                                    className="rounded p-1 text-red-600 hover:bg-red-50"
                                  >
                                    <Trash2 className="h-3 w-3" />
                                  </button>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })()}
                  </div>
                ))}
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-navy">
                    All Courses Bundle
                  </h3>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-slate-700">
                    <input
                      type="checkbox"
                      checked={site.allCoursesEnabled}
                      onChange={(e) => updateField('allCoursesEnabled', e.target.checked)}
                      className="rounded border-slate-300"
                    />
                    <span>Show bundle</span>
                  </label>
                </div>
                <div className="space-y-2.5">
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={site.allCoursesTitle}
                      onChange={(e) => updateField('allCoursesTitle', e.target.value)}
                      placeholder="Bundle title"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                    />
                    <input
                      type="text"
                      value={site.allCoursesFee}
                      onChange={(e) => updateField('allCoursesFee', e.target.value)}
                      placeholder="Bundle fee (e.g. ৳3,000)"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                    />
                  </div>
                  <input
                    type="text"
                    value={site.allCoursesAccess}
                    onChange={(e) => updateField('allCoursesAccess', e.target.value)}
                    placeholder="Access note (e.g. Long-term learning access)"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <textarea
                    rows={2}
                    value={site.allCoursesDescription}
                    onChange={(e) => updateField('allCoursesDescription', e.target.value)}
                    placeholder="Bundle description"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                </div>
              </div>
            </>
          )}

          {activeTab === 'about' && (
            <>
              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  About Section
                </h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    value={site.aboutKicker}
                    onChange={(e) => updateField('aboutKicker', e.target.value)}
                    placeholder="Kicker"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <input
                    type="text"
                    value={site.aboutHeading}
                    onChange={(e) => updateField('aboutHeading', e.target.value)}
                    placeholder="Heading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                  />
                  <textarea
                    rows={3}
                    value={site.aboutDescription}
                    onChange={(e) => updateField('aboutDescription', e.target.value)}
                    placeholder="Description"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <span className="text-xs font-semibold text-slate-600">
                        Key Highlights
                      </span>
                      <button
                        type="button"
                        onClick={handleAddFeature}
                        className="inline-flex items-center gap-1 rounded-md bg-white px-2 py-1 text-xs font-semibold text-navy shadow-xs hover:bg-slate-50"
                      >
                        <Plus className="h-3 w-3" /> Add Item
                      </button>
                    </div>
                    <div className="space-y-2">
                      {site.aboutFeatures.map((feat, idx) => (
                        <div key={idx} className="flex items-center gap-2">
                          <input
                            type="text"
                            value={feat}
                            onChange={(e) => {
                              const next = [...site.aboutFeatures];
                              next[idx] = e.target.value;
                              updateField('aboutFeatures', next);
                            }}
                            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-ink"
                          />
                          {site.aboutFeatures.length > 1 && (
                            <button
                              type="button"
                              onClick={() =>
                                updateField(
                                  'aboutFeatures',
                                  site.aboutFeatures.filter((_, i) => i !== idx),
                                )
                              }
                              className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                              aria-label="Delete feature"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                  </div>
                </div>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Admission Enquiry Section
                </h3>
                <div className="space-y-3">
                  <input
                    type="text"
                    value={site.admissionEyebrow}
                    onChange={(e) => updateField('admissionEyebrow', e.target.value)}
                    placeholder="Eyebrow"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <input
                    type="text"
                    value={site.admissionHeading}
                    onChange={(e) => updateField('admissionHeading', e.target.value)}
                    placeholder="Heading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                  />
                  <textarea
                    rows={2}
                    value={site.admissionBody1}
                    onChange={(e) => updateField('admissionBody1', e.target.value)}
                    placeholder="Primary paragraph"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <textarea
                    rows={2}
                    value={site.admissionBody2}
                    onChange={(e) => updateField('admissionBody2', e.target.value)}
                    placeholder="Helper paragraph"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <div className="grid grid-cols-2 gap-2">
                    <input
                      type="text"
                      value={site.admissionFormTitle}
                      onChange={(e) => updateField('admissionFormTitle', e.target.value)}
                      placeholder="Form title"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                    <input
                      type="text"
                      value={site.admissionButtonLabel}
                      onChange={(e) => updateField('admissionButtonLabel', e.target.value)}
                      placeholder="Submit button text"
                      className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                  </div>
                  <input
                    type="text"
                    value={site.admissionNote}
                    onChange={(e) => updateField('admissionNote', e.target.value)}
                    placeholder="Privacy note"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <div className="border-t border-slate-200 pt-3">
                    <p className="mb-2 text-xs font-bold text-[#E2136E]">
                      bKash Send Money Settings
                    </p>
                    <div className="grid grid-cols-2 gap-2">
                      <input
                        type="text"
                        value={site.bkashNumber}
                        onChange={(e) => updateField('bkashNumber', e.target.value)}
                        placeholder="bKash number (e.g. 01301883851)"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                      />
                      <input
                        type="text"
                        value={site.bkashType}
                        onChange={(e) => updateField('bkashType', e.target.value)}
                        placeholder="Account label"
                        className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                      />
                    </div>
                    <textarea
                      rows={2}
                      value={site.bkashInstruction}
                      onChange={(e) => updateField('bkashInstruction', e.target.value)}
                      placeholder="bKash payment instruction"
                      className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                    />
                  </div>
                </div>
              </div>
            </>
          )}

          {activeTab === 'contact' && (
            <>
              <div className="rounded-xl border border-line bg-paper p-4">
                <h3 className="mb-3 font-display text-sm font-bold text-navy">
                  Contact Section & Cards
                </h3>
                <div className="mb-4 space-y-2.5">
                  <input
                    type="text"
                    value={site.contactKicker}
                    onChange={(e) => updateField('contactKicker', e.target.value)}
                    placeholder="Kicker"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                  <input
                    type="text"
                    value={site.contactHeading}
                    onChange={(e) => updateField('contactHeading', e.target.value)}
                    placeholder="Heading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-semibold text-ink"
                  />
                  <input
                    type="text"
                    value={site.contactSubheading}
                    onChange={(e) => updateField('contactSubheading', e.target.value)}
                    placeholder="Subheading"
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                </div>

                <div className="space-y-3">
                  {site.contactCards.map((card, idx) => (
                    <div
                      key={card.id}
                      className="space-y-2 rounded-lg border border-slate-200 bg-white p-3"
                    >
                      <div className="grid grid-cols-2 gap-2">
                        <input
                          type="text"
                          value={card.title}
                          onChange={(e) => {
                            const next = [...site.contactCards];
                            next[idx] = {...card, title: e.target.value};
                            updateField('contactCards', next);
                          }}
                          placeholder="Card title"
                          className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-ink"
                        />
                        <select
                          value={card.icon}
                          onChange={(e) => {
                            const next = [...site.contactCards];
                            next[idx] = {
                              ...card,
                              icon: e.target.value as ContactIconKey,
                            };
                            updateField('contactCards', next);
                          }}
                          className="rounded-lg border border-slate-200 px-3 py-1.5 text-ink"
                        >
                          {CONTACT_ICONS.map((opt) => (
                            <option key={opt.value} value={opt.value}>
                              {opt.label}
                            </option>
                          ))}
                        </select>
                      </div>
                      <input
                        type="text"
                        value={card.description}
                        onChange={(e) => {
                          const next = [...site.contactCards];
                          next[idx] = {...card, description: e.target.value};
                          updateField('contactCards', next);
                        }}
                        placeholder="Short description"
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-ink"
                      />
                      <input
                        type="url"
                        value={card.url}
                        onChange={(e) => {
                          const next = [...site.contactCards];
                          next[idx] = {...card, url: e.target.value};
                          updateField('contactCards', next);
                        }}
                        placeholder="Optional link URL (https://...)"
                        className="w-full rounded-lg border border-slate-200 px-3 py-1.5 text-ink"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-xl border border-line bg-paper p-4">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-display text-sm font-bold text-navy">
                    Footer Social Links
                  </h3>
                  <button
                    type="button"
                    onClick={handleAddSocial}
                    className="inline-flex items-center gap-1 rounded-md bg-white px-2.5 py-1 text-xs font-semibold text-navy shadow-xs hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" /> Add Link
                  </button>
                </div>
                <div className="space-y-2.5">
                  {site.socialLinks.map((social, idx) => (
                    <div key={social.id} className="flex items-center gap-2">
                      <input
                        type="text"
                        value={social.label}
                        onChange={(e) => {
                          const next = [...site.socialLinks];
                          next[idx] = {...social, label: e.target.value};
                          updateField('socialLinks', next);
                        }}
                        placeholder="Label"
                        className="w-28 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-medium text-ink"
                      />
                      <input
                        type="url"
                        value={social.url}
                        onChange={(e) => {
                          const next = [...site.socialLinks];
                          next[idx] = {...social, url: e.target.value};
                          updateField('socialLinks', next);
                        }}
                        placeholder="https://..."
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-ink"
                      />
                      {site.socialLinks.length > 1 && (
                        <button
                          type="button"
                          onClick={() =>
                            updateField(
                              'socialLinks',
                              site.socialLinks.filter((s) => s.id !== social.id),
                            )
                          }
                          className="rounded-md p-1.5 text-red-600 hover:bg-red-50"
                          aria-label="Remove social link"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
                <div className="mt-4">
                  <label className="mb-1 block text-xs font-semibold text-slate-600">
                    Copyright Holder
                  </label>
                  <input
                    type="text"
                    value={site.copyrightHolder}
                    onChange={(e) => updateField('copyrightHolder', e.target.value)}
                    className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-ink"
                  />
                </div>
              </div>
            </>
          )}
        </div>

        {/* Drawer Footer */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-line bg-paper px-6 py-4">
          {confirmReset ? (
            <div className="flex items-center gap-2">
              <span className="text-xs font-semibold text-slate-700">
                Restore original site?
              </span>
              <button
                type="button"
                onClick={() => {
                  onReset();
                  setConfirmReset(false);
                }}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Yes, Reset
              </button>
              <button
                type="button"
                onClick={() => setConfirmReset(false)}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700"
              >
                Cancel
              </button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => setConfirmReset(true)}
              className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset Default
            </button>
          )}

          <button
            type="button"
            disabled={isExporting}
            onClick={onExport}
            className="inline-flex items-center gap-2 rounded-xl bg-cyan px-4 py-2.5 text-xs font-bold text-[#06203b] shadow-sm transition hover:brightness-105 disabled:opacity-60"
          >
            <Download className="h-4 w-4" />
            {isExporting ? 'Preparing HTML...' : 'Download Updated HTML'}
          </button>
        </div>
      </div>
    </div>
  );
}
