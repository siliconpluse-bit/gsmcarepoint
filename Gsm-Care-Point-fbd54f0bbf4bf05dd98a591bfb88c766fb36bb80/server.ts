import express, {type Request, type Response} from 'express';
import fs from 'fs';
import path from 'path';

const __dirname = import.meta.dirname;
const PORT = Number(process.env.PORT) || 3000;
const distDir = path.resolve(__dirname, 'dist');
const indexHtmlPath = path.join(distDir, 'index.html');
const SAFE_ID_RE = /^[a-zA-Z0-9_-]{3,80}$/;
const MAX_VIDEO_UPLOAD_BYTES = 500 * 1024 * 1024; // 500 MB per video

interface StoredVideoItem {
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

interface StoredSiteContent {
  adminPin?: string;
  allowedGmails?: string[];
  videos?: StoredVideoItem[];
  [key: string]: unknown;
}

function resolveDataDirs() {
  const preferred = process.env.DATA_DIR
    ? path.resolve(process.env.DATA_DIR)
    : path.resolve(__dirname, '.data');
  const candidates = [preferred, '/tmp/gsm-care-point-data'];
  for (const base of candidates) {
    try {
      const videosDir = path.join(base, 'videos');
      const thumbsDir = path.join(base, 'thumbs');
      fs.mkdirSync(videosDir, {recursive: true});
      fs.mkdirSync(thumbsDir, {recursive: true});
      return {
        baseDir: base,
        siteFile: path.join(base, 'site.json'),
        videosDir,
        thumbsDir,
      };
    } catch {
      // Try next writable directory
    }
  }
  throw new Error('Could not initialize writable server data directory');
}

const dirs = resolveDataDirs();

function readServerSite(): StoredSiteContent | null {
  try {
    if (!fs.existsSync(dirs.siteFile)) return null;
    const raw = fs.readFileSync(dirs.siteFile, 'utf8');
    const parsed = JSON.parse(raw) as StoredSiteContent;
    return parsed && typeof parsed === 'object' ? parsed : null;
  } catch {
    return null;
  }
}

function writeServerSite(site: StoredSiteContent): void {
  const tmpFile = `${dirs.siteFile}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(site), 'utf8');
  fs.renameSync(tmpFile, dirs.siteFile);
}

function getExpectedAdminPin(site: StoredSiteContent | null): string {
  const pin = typeof site?.adminPin === 'string' ? site.adminPin.trim() : '';
  return pin || '3851';
}

function getRequestPin(req: Request): string {
  const headerPin = req.header('x-admin-pin');
  if (typeof headerPin === 'string' && headerPin.trim()) return headerPin.trim();
  const queryPin = req.query.adminPin;
  if (typeof queryPin === 'string' && queryPin.trim()) return queryPin.trim();
  return '';
}

function getRequestGmail(req: Request): string {
  const headerGmail = req.header('x-student-gmail');
  if (typeof headerGmail === 'string' && headerGmail.trim()) {
    return headerGmail.trim().toLowerCase();
  }
  const queryGmail = req.query.gmail;
  if (typeof queryGmail === 'string' && queryGmail.trim()) {
    return queryGmail.trim().toLowerCase();
  }
  return '';
}

function isAuthorizedAdmin(req: Request, site: StoredSiteContent | null): boolean {
  const provided = getRequestPin(req);
  if (!provided) return false;
  return provided === getExpectedAdminPin(site);
}

function normalizeEmailList(list: unknown): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(
    new Set(
      list
        .map((item) => (typeof item === 'string' ? item.trim().toLowerCase() : ''))
        .filter(Boolean),
    ),
  );
}

function isStudentAllowedForSite(gmail: string, site: StoredSiteContent | null): boolean {
  if (!gmail || !site) return false;
  return normalizeEmailList(site.allowedGmails).includes(gmail);
}

function isStudentAllowedForVideo(gmail: string, video: StoredVideoItem): boolean {
  if (!video.isUnlocked) return false;
  const perVideoList = normalizeEmailList(video.allowedGmails);
  if (perVideoList.length === 0) return true;
  return perVideoList.includes(gmail);
}

function sanitizeSiteForRole(
  site: StoredSiteContent,
  role: 'admin' | 'student' | 'public',
  gmail: string,
): StoredSiteContent {
  if (role === 'admin') {
    return site;
  }
  const allVideos = Array.isArray(site.videos) ? site.videos : [];
  const visibleVideos =
    role === 'student'
      ? allVideos
          .filter((v) => isStudentAllowedForVideo(gmail, v))
          .map((v) => {
            const copy = {...v};
            delete copy.allowedGmails;
            return copy;
          })
      : [];

  return {
    ...site,
    adminPin: '',
    allowedGmails: [],
    videos: visibleVideos,
  };
}

function getMimeTypeFromExt(fileName: string): string {
  const ext = path.extname(fileName).toLowerCase();
  if (ext === '.webm') return 'video/webm';
  if (ext === '.mov') return 'video/quicktime';
  if (ext === '.m4v') return 'video/x-m4v';
  if (ext === '.mkv') return 'video/x-matroska';
  return 'video/mp4';
}

async function startServer(): Promise<void> {
  const app = express();
  const jsonParser = express.json({limit: '5mb'});

  app.get('/health', (_req, res) => {
    res.status(200).json({ok: true});
  });

  app.get('/api/health', (_req, res) => {
    res.status(200).json({ok: true});
  });

  app.post('/api/admin/verify', jsonParser, (req: Request, res: Response) => {
    const body = req.body as {pin?: unknown} | undefined;
    const pin = typeof body?.pin === 'string' ? body.pin.trim() : '';
    const site = readServerSite();
    if (!pin || pin !== getExpectedAdminPin(site)) {
      res.status(401).json({
        ok: false,
        error: 'Incorrect admin PIN. Public visitors cannot access this panel.',
      });
      return;
    }
    res.status(200).json({ok: true});
  });

  app.post('/api/student/verify', jsonParser, (req: Request, res: Response) => {
    const body = req.body as {gmail?: unknown} | undefined;
    const gmail = typeof body?.gmail === 'string' ? body.gmail.trim().toLowerCase() : '';
    if (!gmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(gmail)) {
      res.status(400).json({ok: false, error: 'Please enter a valid Gmail address.'});
      return;
    }
    const site = readServerSite();
    if (!isStudentAllowedForSite(gmail, site)) {
      res.status(403).json({
        ok: false,
        error: `Access denied for ${gmail}. Only Gmail addresses entered by the owner can view course videos.`,
      });
      return;
    }
    res.status(200).json({ok: true, gmail});
  });

  app.get('/api/site', (req: Request, res: Response) => {
    const site = readServerSite();
    if (!site) {
      const adminOk = isAuthorizedAdmin(req, null);
      res.status(200).json({
        exists: false,
        role: adminOk ? 'admin' : 'public',
        hasRestrictedVideos: false,
        site: null,
      });
      return;
    }

    const adminOk = isAuthorizedAdmin(req, site);
    const gmail = getRequestGmail(req);
    const studentOk = !adminOk && isStudentAllowedForSite(gmail, site);
    const role: 'admin' | 'student' | 'public' = adminOk
      ? 'admin'
      : studentOk
        ? 'student'
        : 'public';
    const hasRestrictedVideos = Array.isArray(site.videos)
      ? site.videos.some((v) => v.isUnlocked)
      : false;

    res.status(200).json({
      exists: true,
      role,
      gmail: studentOk ? gmail : undefined,
      hasRestrictedVideos,
      site: sanitizeSiteForRole(site, role, gmail),
    });
  });

  app.put('/api/site', jsonParser, (req: Request, res: Response) => {
    const currentSite = readServerSite();
    if (!isAuthorizedAdmin(req, currentSite)) {
      res.status(401).json({ok: false, error: 'Admin authorization required.'});
      return;
    }
    const body = req.body as StoredSiteContent | undefined;
    if (!body || typeof body !== 'object' || Array.isArray(body)) {
      res.status(400).json({ok: false, error: 'Invalid site payload.'});
      return;
    }

    const sanitizedVideos = Array.isArray(body.videos)
      ? body.videos.map((v) => ({
          ...v,
          isUnlocked: Boolean(v.isUnlocked),
          allowedGmails: normalizeEmailList(v.allowedGmails),
        }))
      : [];

    const nextSite: StoredSiteContent = {
      ...body,
      adminPin:
        typeof body.adminPin === 'string' && body.adminPin.trim()
          ? body.adminPin.trim()
          : getExpectedAdminPin(currentSite),
      allowedGmails: normalizeEmailList(body.allowedGmails),
      videos: sanitizedVideos,
    };

    writeServerSite(nextSite);
    res.status(200).json({ok: true});
  });

  app.get('/api/videos/exists', (req: Request, res: Response) => {
    const site = readServerSite();
    if (!isAuthorizedAdmin(req, site)) {
      res.status(401).json({ok: false, error: 'Admin authorization required.'});
      return;
    }
    const rawIds = typeof req.query.ids === 'string' ? req.query.ids : '';
    const requested = rawIds
      .split(',')
      .map((s) => s.trim())
      .filter((id) => SAFE_ID_RE.test(id));
    const existingIds = requested.filter((id) =>
      fs.existsSync(path.join(dirs.videosDir, `${id}.bin`)),
    );
    res.status(200).json({existingIds});
  });

  app.post('/api/videos/upload', (req: Request, res: Response) => {
    const site = readServerSite();
    if (!isAuthorizedAdmin(req, site)) {
      res.status(401).json({ok: false, error: 'Admin authorization required.'});
      return;
    }
    const id = typeof req.query.id === 'string' ? req.query.id.trim() : '';
    if (!SAFE_ID_RE.test(id)) {
      res.status(400).json({ok: false, error: 'Invalid video ID.'});
      return;
    }

    const rawFileName = req.header('x-file-name') || 'lesson.mp4';
    let fileName = 'lesson.mp4';
    try {
      fileName = decodeURIComponent(rawFileName);
    } catch {
      fileName = rawFileName;
    }
    const headerMime = req.header('x-mime-type');
    const mimeType =
      headerMime && headerMime.startsWith('video/')
        ? headerMime
        : getMimeTypeFromExt(fileName);

    const finalBinPath = path.join(dirs.videosDir, `${id}.bin`);
    const tmpBinPath = path.join(dirs.videosDir, `${id}.bin.tmp`);
    const metaPath = path.join(dirs.videosDir, `${id}.json`);
    const writeStream = fs.createWriteStream(tmpBinPath);

    let receivedBytes = 0;
    let aborted = false;

    const cleanupTmp = () => {
      try {
        if (fs.existsSync(tmpBinPath)) fs.unlinkSync(tmpBinPath);
      } catch {
        // Ignore cleanup errors
      }
    };

    req.on('data', (chunk: Buffer) => {
      receivedBytes += chunk.length;
      if (receivedBytes > MAX_VIDEO_UPLOAD_BYTES && !aborted) {
        aborted = true;
        writeStream.destroy();
        cleanupTmp();
        res.status(413).json({ok: false, error: 'Video exceeds 500MB limit.'});
      }
    });

    req.on('error', () => {
      if (!aborted) {
        aborted = true;
        writeStream.destroy();
        cleanupTmp();
        if (!res.headersSent) {
          res.status(500).json({ok: false, error: 'Upload stream failed.'});
        }
      }
    });

    writeStream.on('error', () => {
      if (!aborted) {
        aborted = true;
        cleanupTmp();
        if (!res.headersSent) {
          res.status(500).json({ok: false, error: 'Could not save uploaded video.'});
        }
      }
    });

    writeStream.on('finish', () => {
      if (aborted) return;
      try {
        fs.renameSync(tmpBinPath, finalBinPath);
        fs.writeFileSync(
          metaPath,
          JSON.stringify({mimeType, fileName, fileSize: receivedBytes}),
          'utf8',
        );
        res.status(200).json({ok: true, id, size: receivedBytes});
      } catch {
        cleanupTmp();
        if (!res.headersSent) {
          res.status(500).json({ok: false, error: 'Failed to finalize uploaded video.'});
        }
      }
    });

    req.pipe(writeStream);
  });

  app.post('/api/videos/:id/thumb', jsonParser, (req: Request, res: Response) => {
    const site = readServerSite();
    if (!isAuthorizedAdmin(req, site)) {
      res.status(401).json({ok: false, error: 'Admin authorization required.'});
      return;
    }
    const id = req.params.id?.trim() || '';
    if (!SAFE_ID_RE.test(id)) {
      res.status(400).json({ok: false, error: 'Invalid video ID.'});
      return;
    }
    const body = req.body as {dataUrl?: unknown} | undefined;
    const dataUrl = typeof body?.dataUrl === 'string' ? body.dataUrl : '';
    const match = dataUrl.match(/^data:image\/(?:jpeg|jpg|png|webp);base64,([A-Za-z0-9+/=]+)$/);
    if (!match) {
      res.status(400).json({ok: false, error: 'Invalid thumbnail image.'});
      return;
    }
    const buf = Buffer.from(match[1], 'base64');
    if (buf.length > 1024 * 1024) {
      res.status(413).json({ok: false, error: 'Thumbnail too large.'});
      return;
    }
    fs.writeFileSync(path.join(dirs.thumbsDir, `${id}.jpg`), buf);
    res.status(200).json({ok: true});
  });

  app.delete('/api/videos/:id', (req: Request, res: Response) => {
    const site = readServerSite();
    if (!isAuthorizedAdmin(req, site)) {
      res.status(401).json({ok: false, error: 'Admin authorization required.'});
      return;
    }
    const id = req.params.id?.trim() || '';
    if (!SAFE_ID_RE.test(id)) {
      res.status(400).json({ok: false, error: 'Invalid video ID.'});
      return;
    }
    for (const filePath of [
      path.join(dirs.videosDir, `${id}.bin`),
      path.join(dirs.videosDir, `${id}.json`),
      path.join(dirs.thumbsDir, `${id}.jpg`),
    ]) {
      try {
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
      } catch {
        // Ignore missing cleanup files
      }
    }
    res.status(200).json({ok: true});
  });

  function authorizeMediaRequest(req: Request, id: string): boolean {
    const site = readServerSite();
    if (isAuthorizedAdmin(req, site)) return true;
    if (!site) return false;
    const gmail = getRequestGmail(req);
    if (!isStudentAllowedForSite(gmail, site)) return false;
    const video = Array.isArray(site.videos)
      ? site.videos.find((v) => v.id === id)
      : undefined;
    if (!video) return false;
    return isStudentAllowedForVideo(gmail, video);
  }

  app.get('/api/thumbs/:id', (req: Request, res: Response) => {
    const id = req.params.id?.trim() || '';
    if (!SAFE_ID_RE.test(id)) {
      res.status(400).end();
      return;
    }
    if (!authorizeMediaRequest(req, id)) {
      res.status(403).end();
      return;
    }
    const thumbPath = path.join(dirs.thumbsDir, `${id}.jpg`);
    if (!fs.existsSync(thumbPath)) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', 'image/jpeg');
    res.setHeader('Cache-Control', 'private, max-age=3600');
    res.sendFile(thumbPath);
  });

  app.get('/api/videos/:id', (req: Request, res: Response) => {
    const id = req.params.id?.trim() || '';
    if (!SAFE_ID_RE.test(id)) {
      res.status(400).json({ok: false, error: 'Invalid video ID.'});
      return;
    }
    if (!authorizeMediaRequest(req, id)) {
      res.status(403).json({ok: false, error: 'Access denied.'});
      return;
    }
    const binPath = path.join(dirs.videosDir, `${id}.bin`);
    if (!fs.existsSync(binPath)) {
      res.status(404).json({ok: false, error: 'Video file not found on server.'});
      return;
    }
    const metaPath = path.join(dirs.videosDir, `${id}.json`);
    let mimeType = 'video/mp4';
    try {
      if (fs.existsSync(metaPath)) {
        const meta = JSON.parse(fs.readFileSync(metaPath, 'utf8')) as {mimeType?: string};
        if (meta.mimeType && meta.mimeType.startsWith('video/')) {
          mimeType = meta.mimeType;
        }
      }
    } catch {
      // Fallback to video/mp4
    }

    const stat = fs.statSync(binPath);
    const total = stat.size;
    const rangeHeader = req.headers.range;

    if (rangeHeader) {
      const match = rangeHeader.match(/bytes=(\d*)-(\d*)/);
      if (match) {
        const start = match[1] ? parseInt(match[1], 10) : 0;
        const end = match[2] ? Math.min(parseInt(match[2], 10), total - 1) : total - 1;
        if (Number.isNaN(start) || Number.isNaN(end) || start > end || start >= total) {
          res.status(416).setHeader('Content-Range', `bytes */${total}`).end();
          return;
        }
        const chunkSize = end - start + 1;
        res.writeHead(206, {
          'Content-Range': `bytes ${start}-${end}/${total}`,
          'Accept-Ranges': 'bytes',
          'Content-Length': chunkSize,
          'Content-Type': mimeType,
          'Cache-Control': 'private, no-store',
        });
        fs.createReadStream(binPath, {start, end}).pipe(res);
        return;
      }
    }

    res.writeHead(200, {
      'Content-Length': total,
      'Accept-Ranges': 'bytes',
      'Content-Type': mimeType,
      'Cache-Control': 'private, no-store',
    });
    fs.createReadStream(binPath).pipe(res);
  });

  const useDevVite =
    process.argv.includes('--dev') ||
    (process.env.NODE_ENV === 'development' && !fs.existsSync(indexHtmlPath));

  if (useDevVite) {
    const {createServer: createViteServer} = await import('vite');
    const vite = await createViteServer({
      server: {middlewareMode: true},
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
    }
    app.use((_req, res) => {
      if (fs.existsSync(indexHtmlPath)) {
        res.sendFile(indexHtmlPath);
        return;
      }
      res.status(200).send('OK');
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err: unknown) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
