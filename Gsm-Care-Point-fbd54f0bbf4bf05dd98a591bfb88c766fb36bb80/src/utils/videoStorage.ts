const DB_NAME = 'gsm_care_point_media_v1';
const DB_VERSION = 2;
const STORE_NAME = 'uploaded_videos';
const THUMB_STORE_NAME = 'video_thumbnails';

export const MAX_VIDEOS_PER_COURSE = 50;

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
      if (!db.objectStoreNames.contains(THUMB_STORE_NAME)) {
        db.createObjectStore(THUMB_STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error ?? new Error('Could not open media database'));
  });
}

export async function saveVideoBlob(id: string, blob: Blob): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readwrite');
    tx.objectStore(STORE_NAME).put(blob, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to store video'));
    };
  });
}

export async function getVideoBlob(id: string): Promise<Blob | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, 'readonly');
    const req = tx.objectStore(STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as Blob | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to read video'));
    };
  });
}

export async function saveVideoThumbnail(id: string, dataUrl: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(THUMB_STORE_NAME, 'readwrite');
    tx.objectStore(THUMB_STORE_NAME).put(dataUrl, id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to store thumbnail'));
    };
  });
}

export async function getVideoThumbnail(id: string): Promise<string | null> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(THUMB_STORE_NAME, 'readonly');
    const req = tx.objectStore(THUMB_STORE_NAME).get(id);
    req.onsuccess = () => {
      db.close();
      resolve((req.result as string | undefined) ?? null);
    };
    req.onerror = () => {
      db.close();
      reject(req.error ?? new Error('Failed to read thumbnail'));
    };
  });
}

export async function deleteVideoBlob(id: string): Promise<void> {
  const db = await openMediaDb();
  return new Promise((resolve, reject) => {
    const tx = db.transaction([STORE_NAME, THUMB_STORE_NAME], 'readwrite');
    tx.objectStore(STORE_NAME).delete(id);
    tx.objectStore(THUMB_STORE_NAME).delete(id);
    tx.oncomplete = () => {
      db.close();
      resolve();
    };
    tx.onerror = () => {
      db.close();
      reject(tx.error ?? new Error('Failed to delete video'));
    };
  });
}

export function captureVideoThumbnail(blob: Blob): Promise<string | null> {
  return new Promise((resolve) => {
    const objectUrl = URL.createObjectURL(blob);
    const video = document.createElement('video');
    video.preload = 'metadata';
    video.muted = true;
    video.playsInline = true;

    let settled = false;
    const finish = (result: string | null) => {
      if (settled) return;
      settled = true;
      window.clearTimeout(timer);
      video.removeAttribute('src');
      video.load();
      URL.revokeObjectURL(objectUrl);
      resolve(result);
    };

    const timer = window.setTimeout(() => finish(null), 4000);

    video.onloadeddata = () => {
      try {
        const targetTime =
          Number.isFinite(video.duration) && video.duration > 1 ? 0.5 : 0;
        if (targetTime > 0) {
          video.currentTime = targetTime;
        } else {
          drawFrame();
        }
      } catch {
        drawFrame();
      }
    };

    const drawFrame = () => {
      try {
        const width = 320;
        const height =
          video.videoWidth && video.videoHeight
            ? Math.max(120, Math.round((width * video.videoHeight) / video.videoWidth))
            : 180;
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          finish(null);
          return;
        }
        ctx.drawImage(video, 0, 0, width, height);
        finish(canvas.toDataURL('image/jpeg', 0.68));
      } catch {
        finish(null);
      }
    };

    video.onseeked = drawFrame;
    video.onerror = () => finish(null);
    video.src = objectUrl;
  });
}

export function extractYouTubeId(url: string): string | null {
  const trimmed = url.trim();
  if (!trimmed) return null;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/)([A-Za-z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

export function formatFileSize(bytes?: number): string {
  if (!bytes || bytes <= 0) return '';
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export async function uploadVideoToServer(
  id: string,
  file: Blob,
  fileName: string,
  adminPin: string,
): Promise<boolean> {
  try {
    const res = await fetch(`/api/videos/upload?id=${encodeURIComponent(id)}`, {
      method: 'POST',
      headers: {
        'Content-Type': file.type || 'application/octet-stream',
        'x-admin-pin': adminPin,
        'x-file-name': encodeURIComponent(fileName),
        'x-mime-type': file.type || 'video/mp4',
      },
      body: file,
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as {ok?: boolean} | null;
    return data?.ok === true;
  } catch {
    return false;
  }
}

export async function uploadThumbnailToServer(
  id: string,
  dataUrl: string,
  adminPin: string,
): Promise<boolean> {
  try {
    const res = await fetch(`/api/videos/${encodeURIComponent(id)}/thumb`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-admin-pin': adminPin,
      },
      body: JSON.stringify({dataUrl}),
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as {ok?: boolean} | null;
    return data?.ok === true;
  } catch {
    return false;
  }
}

export async function deleteServerVideo(id: string, adminPin: string): Promise<void> {
  try {
    await fetch(`/api/videos/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: {
        'x-admin-pin': adminPin,
      },
    });
  } catch {
    // Ignore cleanup errors
  }
}

export function buildProtectedMediaUrl(
  kind: 'videos' | 'thumbs',
  id: string,
  auth: {adminPin?: string; gmail?: string},
): string {
  const params = new URLSearchParams();
  if (auth.adminPin) {
    params.set('adminPin', auth.adminPin);
  } else if (auth.gmail) {
    params.set('gmail', auth.gmail.trim().toLowerCase());
  }
  const qs = params.toString();
  return `/api/${kind}/${encodeURIComponent(id)}${qs ? `?${qs}` : ''}`;
}
