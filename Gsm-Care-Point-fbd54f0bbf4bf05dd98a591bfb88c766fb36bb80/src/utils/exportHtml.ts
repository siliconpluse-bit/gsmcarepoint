import type {SiteContent} from '../data/defaultSite';
import {extractYouTubeId} from './videoStorage';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsString(value: string): string {
  return value.replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/</g, '\\u003c');
}

function normalizeUrl(url: string): string {
  const trimmed = url.trim();
  if (!trimmed) return '#';
  if (/^(https?:|mailto:|tel:)/i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function designCardRadiusPx(radius: string): string {
  if (radius === 'sharp') return '10px';
  if (radius === 'soft') return '26px';
  return '18px';
}

function designHeroCss(layout: string): string {
  switch (layout) {
    case 'diagonal-split':
      return 'background:linear-gradient(135deg,var(--navy-deep) 0%,var(--navy) 55%,var(--navy2) 100%)';
    case 'midnight-minimal':
    case 'tech-grid':
      return 'background:var(--navy-deep)';
    default:
      return 'background:radial-gradient(circle at 80% 25%,var(--navy2) 0,transparent 38%),linear-gradient(120deg,var(--navy-deep),var(--navy) 65%,var(--navy2))';
  }
}

async function assetToDataUri(assetPath: string): Promise<string> {
  const response = await fetch(assetPath);
  if (!response.ok) {
    throw new Error(`Could not load logo asset: ${assetPath}`);
  }
  const blob = await response.blob();
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Failed to encode asset as data URI'));
      }
    };
    reader.onerror = () => reject(reader.error ?? new Error('FileReader error'));
    reader.readAsDataURL(blob);
  });
}

function courseEmoji(icon: string): string {
  switch (icon) {
    case 'smartphone':
      return '📲';
    case 'wrench':
      return '🧰';
    case 'laptop':
      return '💻';
    case 'cpu':
      return '🔌';
    case 'shield':
      return '🛡️';
    case 'zap':
      return '⚡';
    default:
      return '📱';
  }
}

function contactEmoji(icon: string): string {
  switch (icon) {
    case 'whatsapp':
      return '💬';
    case 'youtube':
      return '▶️';
    case 'phone':
      return '📞';
    case 'mail':
      return '✉️';
    default:
      return '🌐';
  }
}

export async function generateStandaloneHtml(site: SiteContent): Promise<string> {
  const [iconLogoUri, heroLogoUri] = await Promise.all([
    assetToDataUri('/assets/gsm-icon-logo.png'),
    assetToDataUri('/assets/gsm-hero-logo.jpg'),
  ]);

  const statsMarkup = site.stats
    .map(
      (stat) =>
        `<div class="stat"><strong>${escapeHtml(stat.title)}</strong><span>${escapeHtml(stat.subtitle)}</span></div>`,
    )
    .join('');

  const coursesMarkup = site.courses
    .map(
      (course) => `<article class="course">
        <div class="course-art" aria-hidden="true">${courseEmoji(course.icon)}</div>
        <div class="course-body">
          <div class="course-top"><span class="kicker">${escapeHtml(course.level)}</span>${
            course.fee ? `<span class="course-fee">${escapeHtml(course.fee)}</span>` : ''
          }</div>
          <h3>${escapeHtml(course.title)}</h3>
          <p>${escapeHtml(course.description)}</p>
          <div class="course-foot">
            <span>${escapeHtml(course.footerLabel)}</span>
            <a href="#admission" data-select-course="${escapeHtml(course.title)}" data-course-fee="${escapeHtml(course.fee.replace(/[^0-9]/g, ''))}">Enquire →</a>
          </div>
        </div>
      </article>`,
    )
    .join('\n');

  const allCoursesOption = site.allCoursesEnabled
    ? `<option value="${escapeHtml(site.allCoursesTitle)}" data-fee="${escapeHtml(site.allCoursesFee.replace(/[^0-9]/g, ''))}">${escapeHtml(site.allCoursesTitle)} (${escapeHtml(site.allCoursesFee)})</option>`
    : '';

  const courseOptionsMarkup =
    allCoursesOption +
    site.courses
      .map(
        (course) =>
          `<option value="${escapeHtml(course.title)}" data-fee="${escapeHtml(course.fee.replace(/[^0-9]/g, ''))}">${escapeHtml(course.title)}${course.fee ? ` (${escapeHtml(course.fee)})` : ''}</option>`,
      )
      .join('');

  const featuresMarkup = site.aboutFeatures
    .map((feat) => `<div class="feature"><span class="check">✓</span><span>${escapeHtml(feat)}</span></div>`)
    .join('');

  // Videos are restricted exclusively to owner-approved Gmail accounts in the live app
  const exportableVideos: typeof site.videos = [];

  const videosMarkup = exportableVideos
    .map((video) => {
      const rawUrl = video.url?.trim() || '';
      const ytId = extractYouTubeId(rawUrl);
      const mediaUrl = normalizeUrl(rawUrl);
      const thumbHtml = ytId
        ? `<img src="https://img.youtube.com/vi/${escapeHtml(ytId)}/hqdefault.jpg" alt="${escapeHtml(video.title)}" referrerpolicy="no-referrer">`
        : `<div class="video-fallback">▶</div>`;
      const sourceLabel = ytId ? 'YouTube Lesson' : 'Video Lesson';
      return `<article class="video-card">
        <button type="button" class="video-thumb" data-video-title="${escapeHtml(video.title)}" data-video-meta="${escapeHtml(`${video.category} · ${video.access}`)}" data-video-desc="${escapeHtml(video.description || '')}" data-video-yt="${escapeHtml(ytId || '')}" data-video-url="${escapeHtml(mediaUrl)}">
          ${thumbHtml}
          <span class="video-play" aria-hidden="true">▶</span>
        </button>
        <div class="video-body">
          <div class="course-top"><span class="kicker">${escapeHtml(video.category)}</span><span class="video-access">${escapeHtml(video.access)}</span></div>
          <h3>${escapeHtml(video.title)}</h3>
          ${video.description ? `<p>${escapeHtml(video.description)}</p>` : '<p></p>'}
          <div class="course-foot">
            <span>${sourceLabel}</span>
            <button type="button" class="video-watch-btn" data-video-title="${escapeHtml(video.title)}" data-video-meta="${escapeHtml(`${video.category} · ${video.access}`)}" data-video-desc="${escapeHtml(video.description || '')}" data-video-yt="${escapeHtml(ytId || '')}" data-video-url="${escapeHtml(mediaUrl)}">Watch Video →</button>
          </div>
        </div>
      </article>`;
    })
    .join('\n');

  const contactCardsMarkup = site.contactCards
    .map((card) => {
      const hasUrl = Boolean(card.url.trim());
      const tagOpen = hasUrl
        ? `<a class="contact-card contact-link" href="${escapeHtml(normalizeUrl(card.url))}" target="_blank" rel="noopener noreferrer">`
        : `<button type="button" class="contact-card contact-link" data-placeholder="${escapeHtml(card.title)}">`;
      const tagClose = hasUrl ? '</a>' : '</button>';
      return `${tagOpen}<div class="contact-icon" aria-hidden="true">${contactEmoji(card.icon)}</div><h3>${escapeHtml(card.title)}</h3><p>${escapeHtml(card.description)}</p>${tagClose}`;
    })
    .join('');

  const socialsMarkup = site.socialLinks
    .map((item) => {
      const hasUrl = Boolean(item.url.trim());
      if (hasUrl) {
        return `<a href="${escapeHtml(normalizeUrl(item.url))}" target="_blank" rel="noopener noreferrer">${escapeHtml(item.label)}</a>`;
      }
      return `<a href="#" data-placeholder="${escapeHtml(item.label)}">${escapeHtml(item.label)}</a>`;
    })
    .join('');

  const adminSmsRaw = site.adminSmsNumber.trim() || site.bkashNumber.trim() || '01301883851';
  const design = site.activeDesign;
  const radiusPx = designCardRadiusPx(design.cardRadius);
  const heroBgCss = designHeroCss(design.heroLayout);
  const displayFont =
    design.fontPairing === 'space-inter'
      ? '"Space Grotesk",system-ui,sans-serif'
      : design.fontPairing === 'outfit-dm'
        ? '"Outfit",system-ui,sans-serif'
        : '"Plus Jakarta Sans",system-ui,sans-serif';
  const bodyFont =
    design.fontPairing === 'space-inter'
      ? '"Inter",system-ui,-apple-system,sans-serif'
      : '"DM Sans",system-ui,-apple-system,sans-serif';

  return `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<meta name="theme-color" content="${escapeHtml(design.primaryColor)}">
<link rel="icon" type="image/png" href="${iconLogoUri}">
<title>${escapeHtml(site.brandName)} | Mobile Repair Academy</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;700&family=Inter:wght@400;500;600;700&family=Outfit:wght@500;600;700;800&family=Plus+Jakarta+Sans:wght@600;700;800&family=Space+Grotesk:wght@500;600;700&display=swap" rel="stylesheet">
<style>
:root{--navy:${escapeHtml(design.primaryColor)};--navy-deep:${escapeHtml(design.deepColor)};--navy2:${escapeHtml(design.midColor)};--cyan:${escapeHtml(design.accentColor)};--cyan2:${escapeHtml(design.accentSoftColor)};--ink:#14243a;--muted:#617187;--paper:${escapeHtml(design.surfaceColor)};--white:#fff;--line:#e2eaf2;--radius:${radiusPx};--shadow:0 18px 50px #071b3514}
*{box-sizing:border-box}
html{scroll-behavior:smooth}
body{margin:0;font-family:${bodyFont};color:var(--ink);background:#fff}
h1,h2,h3{font-family:${displayFont}}
a{text-decoration:none;color:inherit}
.wrap{width:min(1140px,92%);margin:auto}
header{position:sticky;top:0;z-index:20;background:color-mix(in srgb,var(--navy) 95%,transparent);backdrop-filter:blur(12px);border-bottom:1px solid #ffffff18}
.nav{height:76px;display:flex;align-items:center;justify-content:space-between;gap:32px}
.brand{display:flex;align-items:center;gap:12px;color:white;font-weight:800;letter-spacing:.3px;white-space:nowrap;flex-shrink:0}
.logo-image{width:42px;height:42px;border-radius:12px;background:#fff;padding:2px;overflow:hidden;border:1px solid #d5edf0;flex-shrink:0}
.logo-image img{display:block;width:100%;height:100%;object-fit:contain;border-radius:8px}
.links{display:flex;align-items:center;gap:28px;color:#d5e4f2;font-size:14px;font-weight:600}
.links a{white-space:nowrap;flex-shrink:0}
.links a:hover{color:var(--cyan2)}
.nav-cta,.btn{border:0;border-radius:12px;padding:13px 20px;background:var(--cyan);color:#06203b;font-weight:700;cursor:pointer;display:inline-flex;align-items:center;justify-content:center;gap:8px;transition:.2s;white-space:nowrap;flex-shrink:0}
.nav-cta:hover,.btn:hover{transform:translateY(-2px);filter:brightness(1.05)}
.menu{display:none;background:none;border:1px solid #ffffff44;color:white;padding:8px 11px;border-radius:9px;font-size:20px;cursor:pointer}
.hero{${heroBgCss};color:white;overflow:hidden;position:relative}
.hero-grid{min-height:560px;display:grid;grid-template-columns:1.08fr .92fr;align-items:center;gap:40px;padding:70px 0;position:relative;z-index:1}
.eyebrow{color:var(--cyan2);font-size:12px;letter-spacing:2px;font-weight:800;text-transform:uppercase}
h1{font-size:clamp(36px,5vw,60px);line-height:1.06;letter-spacing:-1.5px;margin:18px 0}
.hero h1 span{color:var(--cyan)}
.hero p{max-width:560px;color:#c0d0df;font-size:16px;line-height:1.75}
.actions{display:flex;gap:12px;flex-wrap:wrap;margin-top:28px}
.btn-outline{border:1px solid #ffffff50;color:white;border-radius:12px;padding:13px 19px;font-weight:700;white-space:nowrap}
.hero-note{font-size:11px!important;color:#92abc3!important;margin-top:22px;letter-spacing:1.2px;font-weight:700}
.visual{min-height:370px;display:grid;place-items:center;position:relative}
.full-logo-card{width:min(380px,90%);aspect-ratio:29/30;background:#f4f5f6;border:1px solid #dce8ef;border-radius:28px;display:grid;place-items:center;box-shadow:0 28px 75px #0005;position:relative;z-index:2;overflow:hidden}
.full-logo-card img{display:block;width:100%;height:100%;object-fit:cover;object-position:center}
.stats{background:white;border-bottom:1px solid var(--line);position:relative;z-index:3}
.stats-grid{display:grid;grid-template-columns:repeat(3,1fr);padding:26px 0;text-align:center;gap:16px}
.stat strong{display:block;font-size:25px;color:var(--navy);font-family:${displayFont}}
.stat span{font-size:11px;color:var(--muted);font-weight:700;letter-spacing:1px;text-transform:uppercase}
section{padding:82px 0}
.section-head{text-align:center;max-width:650px;margin:0 auto 42px}
.kicker{font-size:11px;color:#078da7;font-weight:800;letter-spacing:2px;text-transform:uppercase}
.section-head h2{font-size:clamp(29px,4vw,42px);letter-spacing:-1px;color:var(--navy);margin:12px 0}
.section-head p{color:var(--muted);line-height:1.7;font-size:15px}
.course-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}
.course{border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;background:white;transition:.2s;display:flex;flex-direction:column}
.course:hover{transform:translateY(-4px);box-shadow:var(--shadow)}
.course-art{height:150px;background:linear-gradient(135deg,var(--navy),var(--navy2));display:grid;place-items:center;color:white;font-size:52px;position:relative}
.course-art:after{content:"${escapeJsString(site.brandName)}";position:absolute;bottom:13px;right:15px;font-size:9px;letter-spacing:2px;color:var(--cyan2);font-weight:800}
.course-body{padding:22px;display:flex;flex-direction:column;flex:1}
.course-top{display:flex;align-items:baseline;justify-content:space-between;gap:8px}
.course-fee{font-family:${displayFont};font-weight:800;font-size:16px;color:var(--navy)}
.course h3{margin:10px 0 8px;color:var(--navy);font-size:18px}
.course p{font-size:14px;color:var(--muted);line-height:1.65;flex:1}
.course-foot{border-top:1px solid var(--line);padding-top:14px;margin-top:16px;display:flex;justify-content:space-between;align-items:center;font-size:13px;font-weight:700}
.course-foot a{color:#078da7}
.bundle-card{margin-top:28px;border-radius:var(--radius);padding:28px 32px;background:linear-gradient(120deg,var(--navy-deep),var(--navy2));border:1px solid #18c6d94d;color:#fff;display:flex;align-items:center;justify-content:space-between;gap:24px;flex-wrap:wrap;box-shadow:0 18px 45px #071b3524}
.bundle-copy{max-width:650px}
.bundle-copy h3{margin:8px 0;font-size:24px;color:#fff}
.bundle-copy p{margin:0;color:#c0d0df;font-size:14px;line-height:1.7}
.bundle-action{display:flex;flex-direction:column;align-items:flex-end;gap:10px}
.bundle-price{font-family:${displayFont};font-size:28px;font-weight:800;color:var(--cyan)}
.videos-sec{background:var(--paper);border-top:1px solid var(--line)}
.video-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:20px}
.video-card{border:1px solid var(--line);border-radius:var(--radius);overflow:hidden;background:#fff;display:flex;flex-direction:column;transition:.2s}
.video-card:hover{transform:translateY(-4px);box-shadow:var(--shadow)}
.video-thumb{position:relative;aspect-ratio:16/9;width:100%;border:0;padding:0;background:var(--navy);cursor:pointer;overflow:hidden;display:block}
.video-thumb img{width:100%;height:100%;object-fit:cover;display:block}
.video-fallback{width:100%;height:100%;display:grid;place-items:center;background:linear-gradient(135deg,var(--navy),var(--navy2));color:var(--cyan2);font-size:40px}
.video-play{position:absolute;inset:0;display:grid;place-items:center;background:#06172d44;color:#06203b;font-size:20px}
.video-play:after{content:"▶";width:52px;height:52px;border-radius:14px;background:var(--cyan);display:grid;place-items:center;box-shadow:0 10px 25px #0004}
.video-body{padding:22px;display:flex;flex-direction:column;flex:1}
.video-body h3{margin:10px 0 8px;color:var(--navy);font-size:18px}
.video-body p{font-size:14px;color:var(--muted);line-height:1.65;flex:1}
.video-access{font-size:11px;font-weight:700;color:#087d91}
.video-watch-btn{border:0;background:none;padding:0;font:inherit;font-weight:700;color:#078da7;cursor:pointer}
.video-modal-box{max-width:740px!important}
.video-frame-wrap{margin-top:14px;aspect-ratio:16/9;width:100%;background:#000;border-radius:12px;overflow:hidden}
.video-frame-wrap iframe,.video-frame-wrap video{width:100%;height:100%;border:0;display:block}
.why{background:#fff}
.why-grid{display:grid;grid-template-columns:1fr 1fr;gap:50px;align-items:center}
.why-art{border-radius:24px;min-height:360px;background:radial-gradient(circle at 50% 40%,var(--navy2),var(--navy-deep) 72%);display:grid;place-items:center;color:white;font-size:110px}
.why-copy h2{font-size:38px;color:var(--navy);line-height:1.1;margin:12px 0 18px}
.why-copy p{color:var(--muted);line-height:1.75;font-size:15px}
.features{display:grid;grid-template-columns:1fr 1fr;gap:16px;margin-top:25px}
.feature{display:flex;align-items:center;gap:10px;font-size:14px;font-weight:700;color:var(--navy)}
.check{width:24px;height:24px;flex:none;border-radius:7px;background:#dff8fa;color:#078da7;display:grid;place-items:center}
.admission{background:linear-gradient(120deg,var(--navy-deep),var(--navy2));color:white}
.admission-grid{display:grid;grid-template-columns:1fr 1fr;gap:50px;align-items:center}
.admission h2{font-size:40px;line-height:1.1;margin:13px 0}
.admission p{color:#b8cada;line-height:1.75;font-size:15px}
.bkash-box{margin-top:22px;padding:18px 20px;border-radius:16px;border:1px solid #e2136e66;background:#071b35cc}
.bkash-label{font-size:11px;font-weight:800;letter-spacing:1.4px;text-transform:uppercase;color:#ff84b8}
.bkash-row{display:flex;align-items:center;justify-content:space-between;gap:12px;margin:8px 0;flex-wrap:wrap}
.bkash-num{font-size:24px;font-weight:800;letter-spacing:.6px;color:#fff;font-family:${displayFont}}
.bkash-copy{border:0;border-radius:10px;padding:8px 13px;background:#e2136e;color:#fff;font-weight:700;font-size:12px;cursor:pointer}
.bkash-note{font-size:13px!important;color:#c7d8e8!important;margin:0;line-height:1.6}
.admission-form{background:white;color:var(--ink);padding:28px;border-radius:var(--radius);box-shadow:0 20px 55px #0003}
.admission-form h3{margin:0 0 18px;color:var(--navy)}
.field{margin:12px 0}
.field label{display:block;font-size:12px;font-weight:700;margin-bottom:6px;color:#40536a}
.field input,.field select,.field textarea{width:100%;padding:12px 14px;border:1px solid #dce5ed;border-radius:10px;font:inherit;font-size:14px;outline:none}
.field input:focus,.field select:focus,.field textarea:focus{border-color:var(--cyan);box-shadow:0 0 0 3px #18c6d91c}
.transfer-box{margin:12px 0;padding:12px;border-radius:12px;border:1px solid #e2136e33;background:#fdf2f7}
.transfer-title{font-size:12px;font-weight:700;color:#9d1250;margin:0 0 8px}
.transfer-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:8px}
.transfer-grid input{width:100%;padding:9px 10px;border:1px solid #e7c5d5;border-radius:8px;font:inherit;font-size:12px;outline:none}
.transfer-grid input:focus{border-color:#e2136e}
.btn-sms{background:#e2136e!important;color:#fff!important}
@media(max-width:560px){.transfer-grid{grid-template-columns:1fr}}
.admission-form .btn{width:100%;margin-top:8px}
.form-note{font-size:11px;color:#718096;margin:12px 0 0;line-height:1.5}
.contact-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:18px}
.contact-card{padding:24px;border:1px solid var(--line);border-radius:var(--radius);text-align:center;background:white;font:inherit;cursor:pointer;display:block;width:100%;transition:.2s}
.contact-card:hover{border-color:var(--cyan);transform:translateY(-2px)}
.contact-icon{width:48px;height:48px;margin:0 auto 13px;border-radius:14px;background:#e5f9fb;display:grid;place-items:center;font-size:22px}
.contact-card h3{font-size:16px;color:var(--navy);margin:7px}
.contact-card p{font-size:13px;color:var(--muted);margin:0}
footer{background:var(--navy-deep);color:#b6c8d9;padding:38px 0 22px}
.footer-top{display:flex;justify-content:space-between;gap:30px;align-items:center;padding-bottom:25px;border-bottom:1px solid #ffffff1c}
.footer-brand small{display:block;color:#9fb8d1;font-size:10px;letter-spacing:1.6px;font-weight:700;margin-top:2px}
.socials{display:flex;gap:10px;flex-wrap:wrap}
.socials a{border:1px solid #ffffff35;padding:9px 12px;border-radius:9px;font-size:12px}
.copyright{padding-top:20px;text-align:center;color:#8096aa;font-size:12px}
.modal{display:none;position:fixed;inset:0;background:#041326c9;z-index:50;place-items:center;padding:20px}
.modal.show{display:grid}
.modal-box{background:white;border-radius:18px;padding:27px;max-width:430px;width:100%;position:relative}
.modal-box h3{color:var(--navy);margin-top:0}
.close{position:absolute;right:15px;top:12px;border:0;background:#eef3f7;border-radius:8px;padding:6px 10px;cursor:pointer}
.modal-box p{font-size:14px;color:var(--muted);line-height:1.7}
@media(max-width:850px){
  .links{display:none;position:absolute;top:76px;left:0;right:0;background:#071b35;padding:22px 5%;flex-direction:column;align-items:flex-start}
  .links.open{display:flex}
  .menu{display:block}
  .nav-cta{margin-left:auto}
  .hero-grid,.why-grid,.admission-grid{grid-template-columns:1fr}
  .hero-grid{padding:54px 0}
  .why-art{min-height:260px}
}
@media(max-width:560px){
  .stats-grid,.features{grid-template-columns:1fr}
  .footer-top{align-items:flex-start;flex-direction:column}
  .float-card{position:static;margin-top:12px;width:100%;text-align:center}
}
</style>
</head>
<body>
<header>
  <div class="wrap nav">
    <a class="brand" href="#home">
      <span class="logo-image"><img src="${iconLogoUri}" alt="${escapeHtml(site.brandName)} logo"></span>
      <span>${escapeHtml(site.brandName)}</span>
    </a>
    <nav class="links" id="navLinks">
      <a href="#home">Home</a>
      <a href="#courses">Courses</a>
      ${exportableVideos.length > 0 ? '<a href="#videos">Videos</a>' : ''}
      <a href="#about">About</a>
      <a href="#contact">Contact</a>
    </nav>
    <a class="nav-cta" href="#admission">${escapeHtml(site.navCtaLabel)} ↗</a>
    <button class="menu" id="menuBtn" aria-label="Open menu">☰</button>
  </div>
</header>
<main>
  <section class="hero" id="home">
    <div class="wrap hero-grid">
      <div>
        <div class="eyebrow">${escapeHtml(site.heroEyebrow)}</div>
        <h1>${escapeHtml(site.heroHeadlineLine1)}<br><span>${escapeHtml(site.heroHeadlineAccent)}</span><br>${escapeHtml(site.heroHeadlineLine3)}</h1>
        <p>${escapeHtml(site.heroDescription)}</p>
        <div class="actions">
          <a class="btn" href="#courses">${escapeHtml(site.heroPrimaryCta)} →</a>
          <a class="btn-outline" href="#about">${escapeHtml(site.heroSecondaryCta)}</a>
        </div>
        <p class="hero-note">${escapeHtml(site.heroNote)}</p>
      </div>
      <div class="visual">
        <div class="full-logo-card">
          <img src="${heroLogoUri}" alt="${escapeHtml(site.brandName)} logo">
        </div>
      </div>
    </div>
  </section>
  <div class="stats">
    <div class="wrap stats-grid">${statsMarkup}</div>
  </div>
  <section id="courses">
    <div class="wrap">
      <div class="section-head">
        <div class="kicker">${escapeHtml(site.coursesKicker)}</div>
        <h2>${escapeHtml(site.coursesHeading)}</h2>
        <p>${escapeHtml(site.coursesSubheading)}</p>
      </div>
      <div class="course-grid">${coursesMarkup}</div>
      ${
        site.allCoursesEnabled
          ? `<div class="bundle-card">
        <div class="bundle-copy">
          <div class="eyebrow">${escapeHtml(site.allCoursesAccess)}</div>
          <h3>${escapeHtml(site.allCoursesTitle)}</h3>
          <p>${escapeHtml(site.allCoursesDescription)}</p>
        </div>
        <div class="bundle-action">
          <span class="bundle-price">${escapeHtml(site.allCoursesFee)}</span>
          <a class="btn" href="#admission" data-select-course="${escapeHtml(site.allCoursesTitle)}" data-course-fee="${escapeHtml(site.allCoursesFee.replace(/[^0-9]/g, ''))}">Take All Courses →</a>
        </div>
      </div>`
          : ''
      }
    </div>
  </section>
  ${
    exportableVideos.length > 0
      ? `<section class="videos-sec" id="videos">
    <div class="wrap">
      <div class="section-head">
        <div class="kicker">${escapeHtml(site.videosKicker)}</div>
        <h2>${escapeHtml(site.videosHeading)}</h2>
        <p>${escapeHtml(site.videosSubheading)}</p>
      </div>
      <div class="video-grid">${videosMarkup}</div>
    </div>
  </section>`
      : ''
  }
  <section class="why" id="about">
    <div class="wrap why-grid">
      <div class="why-art" aria-hidden="true">🛠️</div>
      <div class="why-copy">
        <div class="kicker">${escapeHtml(site.aboutKicker)}</div>
        <h2>${escapeHtml(site.aboutHeading)}</h2>
        <p>${escapeHtml(site.aboutDescription)}</p>
        <div class="features">${featuresMarkup}</div>
      </div>
    </div>
  </section>
  <section class="admission" id="admission">
    <div class="wrap admission-grid">
      <div>
        <div class="eyebrow">${escapeHtml(site.admissionEyebrow)}</div>
        <h2>${escapeHtml(site.admissionHeading)}</h2>
        <p>${escapeHtml(site.admissionBody1)}</p>
        <p>${escapeHtml(site.admissionBody2)}</p>
        ${
          site.bkashNumber.trim()
            ? `<div class="bkash-box">
          <div class="bkash-label">${escapeHtml(site.bkashType)}</div>
          <div class="bkash-row">
            <span class="bkash-num" id="bkashNum">${escapeHtml(site.bkashNumber)}</span>
            <button type="button" class="bkash-copy" id="copyBkashBtn">Copy Number</button>
          </div>
          <p class="bkash-note">${escapeHtml(site.bkashInstruction)}</p>
        </div>`
            : ''
        }
      </div>
      <form class="admission-form" id="admissionForm">
        <h3>${escapeHtml(site.admissionFormTitle)}</h3>
        <div class="field">
          <label for="studentName">Full name</label>
          <input id="studentName" required placeholder="Enter your name">
        </div>
        <div class="field">
          <label for="studentPhone">Phone number</label>
          <input id="studentPhone" required inputmode="tel" placeholder="01XXXXXXXXX">
        </div>
        <div class="field">
          <label for="courseChoice">Choose a course</label>
          <select id="courseChoice" required>
            <option value="">Select a course</option>
            ${courseOptionsMarkup}
          </select>
        </div>
        <div class="transfer-box">
          <p class="transfer-title">bKash Transfer Details (if you sent money)</p>
          <div class="transfer-grid">
            <input id="bkashSender" type="tel" inputmode="tel" placeholder="Sender bKash No.">
            <input id="bkashTrxId" type="text" placeholder="TrxID (e.g. BL9...)" style="text-transform:uppercase">
            <input id="bkashAmount" type="text" inputmode="numeric" placeholder="Amount (BDT)">
          </div>
        </div>
        <div class="field">
          <label for="studentMessage">Message (optional)</label>
          <textarea id="studentMessage" rows="3" placeholder="Tell us what you want to learn"></textarea>
        </div>
        <button class="btn" type="submit">${escapeHtml(site.admissionButtonLabel)} ↗</button>
        <p class="form-note">${escapeHtml(site.admissionNote)}</p>
      </form>
    </div>
  </section>
  <section id="contact">
    <div class="wrap">
      <div class="section-head">
        <div class="kicker">${escapeHtml(site.contactKicker)}</div>
        <h2>${escapeHtml(site.contactHeading)}</h2>
        <p>${escapeHtml(site.contactSubheading)}</p>
      </div>
      <div class="contact-grid">${contactCardsMarkup}</div>
    </div>
  </section>
</main>
<footer>
  <div class="wrap">
    <div class="footer-top">
      <a class="brand footer-brand" href="#home">
        <span class="logo-image"><img src="${iconLogoUri}" alt="${escapeHtml(site.brandName)} logo"></span>
        <span>${escapeHtml(site.brandName)}<small>${escapeHtml(site.brandTagline)}</small></span>
      </a>
      <div class="socials">${socialsMarkup}</div>
    </div>
    <div class="copyright">© <span id="year"></span> ${escapeHtml(site.copyrightHolder)}. All rights reserved.</div>
  </div>
</footer>
<div class="modal" id="infoModal">
  <div class="modal-box">
    <button class="close" id="closeModal" aria-label="Close modal">✕</button>
    <h3 id="modalTitle">Information</h3>
    <p id="modalText"></p>
    <div id="modalAction" style="margin-top:16px"></div>
  </div>
</div>
<div class="modal" id="videoModal">
  <div class="modal-box video-modal-box">
    <button class="close" id="closeVideoModal" aria-label="Close video player">✕</button>
    <div class="kicker" id="videoModalMeta"></div>
    <h3 id="videoModalTitle" style="margin:6px 0 0"></h3>
    <div class="video-frame-wrap" id="videoFrameWrap"></div>
    <p id="videoModalDesc" style="margin-bottom:0"></p>
  </div>
</div>
<script>
const ADMIN_SMS_NUMBER = "${escapeJsString(adminSmsRaw)}";
const menuBtn = document.getElementById('menuBtn');
const navLinks = document.getElementById('navLinks');
menuBtn.addEventListener('click', () => navLinks.classList.toggle('open'));
navLinks.querySelectorAll('a').forEach(a => a.addEventListener('click', () => navLinks.classList.remove('open')));
document.getElementById('year').textContent = new Date().getFullYear();
document.querySelectorAll('[data-select-course]').forEach(a => {
  a.addEventListener('click', () => {
    const select = document.getElementById('courseChoice');
    const amountInput = document.getElementById('bkashAmount');
    if (select) select.value = a.getAttribute('data-select-course') || '';
    const fee = a.getAttribute('data-course-fee') || '';
    if (amountInput && fee) amountInput.value = fee;
  });
});
const courseSelectEl = document.getElementById('courseChoice');
if (courseSelectEl) {
  courseSelectEl.addEventListener('change', () => {
    const selectedOpt = courseSelectEl.options[courseSelectEl.selectedIndex];
    const amountInput = document.getElementById('bkashAmount');
    const fee = selectedOpt ? selectedOpt.getAttribute('data-fee') : '';
    if (amountInput && fee) amountInput.value = fee;
  });
}
function showInfo(title, text, smsHref, smsLabel, rawBody) {
  document.getElementById('modalTitle').textContent = title;
  document.getElementById('modalText').textContent = text;
  const actionWrap = document.getElementById('modalAction');
  actionWrap.innerHTML = '';
  actionWrap.style.display = 'flex';
  actionWrap.style.flexWrap = 'wrap';
  actionWrap.style.gap = '8px';
  if (smsHref && smsLabel) {
    const sms = document.createElement('a');
    sms.href = smsHref;
    sms.className = 'btn btn-sms';
    sms.textContent = smsLabel;
    actionWrap.appendChild(sms);
  }
  if (rawBody) {
    const cp = document.createElement('button');
    cp.type = 'button';
    cp.className = 'btn';
    cp.style.background = '#eef3f7';
    cp.style.color = '#14243a';
    cp.textContent = 'Copy SMS Text';
    cp.addEventListener('click', async () => {
      try {
        await navigator.clipboard.writeText(rawBody);
        cp.textContent = 'Copied';
        setTimeout(() => { cp.textContent = 'Copy SMS Text'; }, 2000);
      } catch {}
    });
    actionWrap.appendChild(cp);
  }
  document.getElementById('infoModal').classList.add('show');
}
document.getElementById('admissionForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = document.getElementById('studentName').value.trim();
  const phone = document.getElementById('studentPhone').value.trim();
  const course = document.getElementById('courseChoice').value;
  const sender = document.getElementById('bkashSender').value.trim();
  const trx = document.getElementById('bkashTrxId').value.trim().toUpperCase();
  const amount = document.getElementById('bkashAmount').value.trim();
  const message = document.getElementById('studentMessage').value.trim();
  if ((sender || amount) && !trx) {
    showInfo('Transaction ID required', 'Please enter your bKash Transaction ID (TrxID) to confirm the transfer.');
    return;
  }
  const simDigits = ADMIN_SMS_NUMBER.replace(/[^0-9]/g, '');
  if (!simDigits || simDigits.length < 7) {
    showInfo('Admin SMS SIM missing', 'No admin SIM number is configured to receive payment SMS messages.');
    return;
  }
  const bkashTarget = "${escapeJsString(site.bkashNumber.trim())}";
  const hasTransfer = Boolean(sender || trx || amount);
  const lines = [
    \`${escapeJsString(site.brandName)} - Payment & Admission\`,
    \`Name: \${name}\`,
    \`Phone: \${phone}\`,
    \`Course: \${course}\`,
    hasTransfer ? 'bKash Send Money Transfer:' : '',
    hasTransfer && bkashTarget ? \`bKash To: \${bkashTarget}\` : '',
    sender ? \`Sender No: \${sender}\` : '',
    trx ? \`TrxID: \${trx}\` : '',
    amount ? \`Amount: BDT \${amount}\` : '',
    message ? \`Note: \${message}\` : ''
  ].filter(Boolean).join('\\n');
  const encoded = encodeURIComponent(lines);
  const smsTarget = simDigits.startsWith('88') ? '+' + simDigits : (simDigits.startsWith('0') ? '+88' + simDigits : '+' + simDigits);
  const smsUrl = \`sms:\${smsTarget}?body=\${encoded}\`;
  showInfo(hasTransfer ? 'Payment & Admission SMS Ready' : 'Admission SMS Ready', 'Tap Send Payment SMS below to deliver your details straight to our admin SIM (' + ADMIN_SMS_NUMBER + ').', smsUrl, 'Send Payment SMS (' + ADMIN_SMS_NUMBER + ')', lines);
});
document.getElementById('closeModal').addEventListener('click', () => document.getElementById('infoModal').classList.remove('show'));
document.getElementById('infoModal').addEventListener('click', e => { if (e.target.id === 'infoModal') e.currentTarget.classList.remove('show'); });
document.querySelectorAll('[data-placeholder]').forEach(el => el.addEventListener('click', e => {
  e.preventDefault();
  const label = el.getAttribute('data-placeholder') || 'Link';
  showInfo(label + ' link coming soon', 'Our ' + label + ' link is being updated. For admission payments or enquiries, send an SMS to ' + ADMIN_SMS_NUMBER + '.');
}));
const copyBkashBtn = document.getElementById('copyBkashBtn');
const bkashNumEl = document.getElementById('bkashNum');
if (copyBkashBtn && bkashNumEl) {
  copyBkashBtn.addEventListener('click', async () => {
    try {
      await navigator.clipboard.writeText(bkashNumEl.textContent.trim());
      copyBkashBtn.textContent = 'Copied';
      setTimeout(() => { copyBkashBtn.textContent = 'Copy Number'; }, 2000);
    } catch {}
  });
}
const videoModal = document.getElementById('videoModal');
const videoFrameWrap = document.getElementById('videoFrameWrap');
function closeVideoPlayer() {
  if (videoModal) videoModal.classList.remove('show');
  if (videoFrameWrap) videoFrameWrap.innerHTML = '';
}
document.querySelectorAll('[data-video-title]').forEach(btn => {
  btn.addEventListener('click', () => {
    const title = btn.getAttribute('data-video-title') || '';
    const meta = btn.getAttribute('data-video-meta') || '';
    const desc = btn.getAttribute('data-video-desc') || '';
    const ytId = btn.getAttribute('data-video-yt') || '';
    const mediaUrl = btn.getAttribute('data-video-url') || '';
    document.getElementById('videoModalMeta').textContent = meta;
    document.getElementById('videoModalTitle').textContent = title;
    document.getElementById('videoModalDesc').textContent = desc;
    videoFrameWrap.innerHTML = '';
    if (ytId) {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube.com/embed/' + encodeURIComponent(ytId) + '?autoplay=1';
      iframe.allow = 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture';
      iframe.allowFullscreen = true;
      videoFrameWrap.appendChild(iframe);
    } else if (mediaUrl) {
      const vid = document.createElement('video');
      vid.src = mediaUrl;
      vid.controls = true;
      vid.autoplay = true;
      videoFrameWrap.appendChild(vid);
    }
    videoModal.classList.add('show');
  });
});
const closeVideoBtn = document.getElementById('closeVideoModal');
if (closeVideoBtn) closeVideoBtn.addEventListener('click', closeVideoPlayer);
if (videoModal) videoModal.addEventListener('click', e => { if (e.target.id === 'videoModal') closeVideoPlayer(); });
</script>
</body>
</html>`;
}
