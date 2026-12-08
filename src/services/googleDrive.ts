const DRIVE_CLIENT_ID = (import.meta.env.VITE_GOOGLE_DRIVE_CLIENT_ID || '').trim();
const DRIVE_FOLDER_ID = (import.meta.env.VITE_GOOGLE_DRIVE_FOLDER_ID || '1RlvISSTa-Cxyhgl1l2Lz16XRsuVa2mh-').trim();
const DRIVE_SCOPE = 'https://www.googleapis.com/auth/drive.readonly';
const TOKEN_STORAGE_KEY = 'bjj_gdrive_token';
const EXPIRY_STORAGE_KEY = 'bjj_gdrive_token_expiry';
const MAP_STORAGE_KEY = 'bjj_gdrive_file_map_v1';

declare global {
    interface Window {
        google?: {
            accounts?: {
                oauth2?: {
                    initTokenClient: (config: {
                        client_id: string;
                        scope: string;
                        callback: (response: {
                            access_token?: string;
                            expires_in?: number;
                            error?: string;
                            error_description?: string;
                        }) => void;
                        error_callback?: (error: { type?: string; message?: string }) => void;
                    }) => {
                        requestAccessToken: (overrideConfig?: { prompt?: string }) => void;
                    };
                    revoke?: (token: string, done?: () => void) => void;
                };
            };
        };
    }
}

let gisLoadPromise: Promise<void> | null = null;
let driveMapCache: Record<string, string> | null = null;
let driveMapPromise: Promise<Record<string, string>> | null = null;

// In-memory thumbnail blob URL cache + concurrency queue
const thumbBlobCache = new Map<string, string>();
const thumbInFlight = new Map<string, Promise<string | null>>();
let activeThumbFetches = 0;
const MAX_CONCURRENT_THUMBS = 6;
const thumbQueue: Array<() => void> = [];

export const isDriveConfigured = (): boolean => Boolean(DRIVE_CLIENT_ID);

export const extractRelativeMediaPath = (url?: string): string => {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://')) {
        try {
            return decodeURIComponent(new URL(url).pathname).replace(/^\/+/, '');
        } catch {
            return url.replace(/^https?:\/\/[^/]+\/?/, '');
        }
    }
    try {
        return decodeURIComponent(url).replace(/^\/+/, '');
    } catch {
        return url.replace(/^\/+/, '');
    }
};

export const getDriveAccessToken = (): string | null => {
    try {
        const token = sessionStorage.getItem(TOKEN_STORAGE_KEY);
        const expiryStr = sessionStorage.getItem(EXPIRY_STORAGE_KEY);
        if (!token || !expiryStr) return null;
        const expiry = Number(expiryStr);
        // Treat token as expired 60s before actual expiry
        if (Date.now() >= expiry - 60_000) {
            clearDriveAccessToken();
            return null;
        }
        return token;
    } catch {
        return null;
    }
};

export const clearDriveAccessToken = (): void => {
    try {
        sessionStorage.removeItem(TOKEN_STORAGE_KEY);
        sessionStorage.removeItem(EXPIRY_STORAGE_KEY);
    } catch {
        // Ignore storage errors
    }
};

export const disconnectGoogleDrive = (): void => {
    const token = getDriveAccessToken();
    clearDriveAccessToken();
    if (token && window.google?.accounts?.oauth2?.revoke) {
        try {
            window.google.accounts.oauth2.revoke(token);
        } catch {
            // Ignore revoke errors
        }
    }
};

const ensureGisLoaded = (): Promise<void> => {
    if (window.google?.accounts?.oauth2) {
        return Promise.resolve();
    }
    if (gisLoadPromise) return gisLoadPromise;

    gisLoadPromise = new Promise<void>((resolve, reject) => {
        const existing = document.querySelector<HTMLScriptElement>('script[src="https://accounts.google.com/gsi/client"]');
        if (existing) {
            existing.addEventListener('load', () => resolve(), { once: true });
            existing.addEventListener('error', () => reject(new Error('Failed to load Google Identity Services')), { once: true });
            return;
        }
        const script = document.createElement('script');
        script.src = 'https://accounts.google.com/gsi/client';
        script.async = true;
        script.defer = true;
        script.onload = () => resolve();
        script.onerror = () => reject(new Error('Failed to load Google Identity Services'));
        document.head.appendChild(script);
    });

    return gisLoadPromise;
};

export const connectGoogleDrive = async (prompt: '' | 'consent' | 'select_account' = ''): Promise<string> => {
    if (!DRIVE_CLIENT_ID) {
        throw new Error('VITE_GOOGLE_DRIVE_CLIENT_ID is not configured.');
    }

    await ensureGisLoaded();

    return new Promise<string>((resolve, reject) => {
        const oauth2 = window.google?.accounts?.oauth2;
        if (!oauth2) {
            reject(new Error('Google OAuth client failed to initialize.'));
            return;
        }

        const tokenClient = oauth2.initTokenClient({
            client_id: DRIVE_CLIENT_ID,
            scope: DRIVE_SCOPE,
            callback: (resp) => {
                if (resp.error || !resp.access_token) {
                    reject(new Error(resp.error_description || resp.error || 'Google Drive authorization failed.'));
                    return;
                }
                const expiresInSec = resp.expires_in || 3600;
                const expiryMs = Date.now() + expiresInSec * 1000;
                try {
                    sessionStorage.setItem(TOKEN_STORAGE_KEY, resp.access_token);
                    sessionStorage.setItem(EXPIRY_STORAGE_KEY, String(expiryMs));
                } catch {
                    // Ignore storage errors
                }
                resolve(resp.access_token);
            },
            error_callback: (err) => {
                reject(new Error(err.message || err.type || 'Google Drive sign-in popup was closed.'));
            }
        });

        tokenClient.requestAccessToken({ prompt });
    });
};

export const loadDriveFileMap = async (): Promise<Record<string, string>> => {
    if (driveMapCache && Object.keys(driveMapCache).length > 0) return driveMapCache;

    // 1. Check cached index in localStorage first
    try {
        const cachedRaw = localStorage.getItem(MAP_STORAGE_KEY);
        if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw) as Record<string, string>;
            if (parsed && Object.keys(parsed).length > 0) {
                driveMapCache = parsed;
                return parsed;
            }
        }
    } catch {
        // Ignore storage errors
    }

    if (driveMapPromise) return driveMapPromise;

    const baseUrl = import.meta.env.BASE_URL.endsWith('/')
        ? import.meta.env.BASE_URL
        : `${import.meta.env.BASE_URL}/`;

    // 2. Fallback to static drive_file_map.json if present
    driveMapPromise = fetch(`${baseUrl}data/drive_file_map.json`)
        .then(async (res) => {
            if (!res.ok) return {};
            const data = (await res.json()) as Record<string, string>;
            if (data && Object.keys(data).length > 0) {
                driveMapCache = data;
            }
            return data || {};
        })
        .catch(() => ({}))
        .finally(() => {
            driveMapPromise = null;
        });

    return driveMapPromise;
};

interface DriveListItem {
    id: string;
    name: string;
    mimeType: string;
}

const listDriveChildren = async (folderId: string, token: string): Promise<DriveListItem[]> => {
    const items: DriveListItem[] = [];
    let pageToken = '';

    while (true) {
        const params = new URLSearchParams({
            q: `'${folderId}' in parents and trashed = false`,
            fields: 'nextPageToken,files(id,name,mimeType)',
            pageSize: '1000'
        });
        if (pageToken) params.set('pageToken', pageToken);

        const res = await fetch(`https://www.googleapis.com/drive/v3/files?${params.toString()}`, {
            headers: { Authorization: `Bearer ${token}` }
        });

        if (res.status === 401) {
            clearDriveAccessToken();
            throw new Error('DRIVE_AUTH_EXPIRED');
        }
        if (!res.ok) {
            throw new Error(`Google Drive folder listing failed (HTTP ${res.status})`);
        }

        const data = (await res.json()) as { files?: DriveListItem[]; nextPageToken?: string };
        if (data.files) items.push(...data.files);
        if (!data.nextPageToken) break;
        pageToken = data.nextPageToken;
    }

    return items;
};

export const indexDriveFolder = async (
    onProgress?: (indexedCount: number) => void,
    folderId: string = DRIVE_FOLDER_ID
): Promise<Record<string, string>> => {
    const token = getDriveAccessToken();
    if (!token) throw new Error('DRIVE_AUTH_REQUIRED');
    if (!folderId) throw new Error('Google Drive folder ID is not configured.');

    const fileMap: Record<string, string> = {};
    let totalFiles = 0;

    // Fetch top-level entries first, then scan subfolders with bounded concurrency
    const topItems = await listDriveChildren(folderId, token);
    const subfolders: Array<{ id: string; prefix: string }> = [];

    for (const item of topItems) {
        if (item.mimeType === 'application/vnd.google-apps.folder') {
            subfolders.push({ id: item.id, prefix: item.name });
        } else {
            fileMap[item.name] = item.id;
            totalFiles++;
        }
    }
    onProgress?.(totalFiles);

    // Process subfolders in batches of 6
    const CONCURRENCY = 6;
    let cursor = 0;
    const worker = async () => {
        while (cursor < subfolders.length) {
            const current = subfolders[cursor++];
            const children = await listDriveChildren(current.id, token);
            for (const child of children) {
                const rel = `${current.prefix}/${child.name}`;
                if (child.mimeType === 'application/vnd.google-apps.folder') {
                    subfolders.push({ id: child.id, prefix: rel });
                } else {
                    fileMap[rel] = child.id;
                    // Also index by last 2 segments (<Folder>/<Filename>) in case of an extra wrapper folder
                    const parts = rel.split('/');
                    if (parts.length > 2) {
                        const shortRel = `${parts[parts.length - 2]}/${parts[parts.length - 1]}`;
                        if (!fileMap[shortRel]) {
                            fileMap[shortRel] = child.id;
                        }
                    }
                    totalFiles++;
                }
            }
            onProgress?.(totalFiles);
        }
    };

    await Promise.all(Array.from({ length: Math.min(CONCURRENCY, Math.max(1, subfolders.length)) }, () => worker()));

    driveMapCache = fileMap;
    try {
        localStorage.setItem(MAP_STORAGE_KEY, JSON.stringify(fileMap));
    } catch {
        // Ignore quota errors if localStorage is full; in-memory cache still works
    }
    return fileMap;
};

export const fetchDriveVideoBlobUrl = async (
    fileId: string,
    onProgress?: (percent: number) => void,
    signal?: AbortSignal
): Promise<string> => {
    const token = getDriveAccessToken();
    if (!token) {
        throw new Error('DRIVE_AUTH_REQUIRED');
    }

    const res = await fetch(
        `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
        {
            headers: {
                Authorization: `Bearer ${token}`
            },
            signal
        }
    );

    if (res.status === 401) {
        clearDriveAccessToken();
        throw new Error('DRIVE_AUTH_EXPIRED');
    }

    if (!res.ok) {
        throw new Error(`Google Drive download failed (HTTP ${res.status})`);
    }

    const totalHeader = res.headers.get('Content-Length');
    const totalBytes = totalHeader ? parseInt(totalHeader, 10) : 0;

    if (!res.body || !totalBytes) {
        const blob = await res.blob();
        onProgress?.(100);
        return URL.createObjectURL(blob);
    }

    const reader = res.body.getReader();
    const chunks: Uint8Array<ArrayBuffer>[] = [];
    let loaded = 0;

    while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
            chunks.push(value as Uint8Array<ArrayBuffer>);
            loaded += value.byteLength;
            onProgress?.(Math.min(99, Math.round((loaded / totalBytes) * 100)));
        }
    }

    onProgress?.(100);
    const blob = new Blob(chunks, { type: 'video/mp4' });
    return URL.createObjectURL(blob);
};

const runNextThumb = () => {
    if (activeThumbFetches >= MAX_CONCURRENT_THUMBS || thumbQueue.length === 0) return;
    const task = thumbQueue.shift();
    if (task) task();
};

export const fetchDriveThumbBlobUrl = (fileId: string): Promise<string | null> => {
    const cached = thumbBlobCache.get(fileId);
    if (cached) return Promise.resolve(cached);

    const existing = thumbInFlight.get(fileId);
    if (existing) return existing;

    const token = getDriveAccessToken();
    if (!token) return Promise.resolve(null);

    const promise = new Promise<string | null>((resolve) => {
        const execute = async () => {
            activeThumbFetches++;
            try {
                const res = await fetch(
                    `https://www.googleapis.com/drive/v3/files/${encodeURIComponent(fileId)}?alt=media`,
                    {
                        headers: { Authorization: `Bearer ${token}` }
                    }
                );
                if (res.status === 401) {
                    clearDriveAccessToken();
                    resolve(null);
                    return;
                }
                if (!res.ok) {
                    resolve(null);
                    return;
                }
                const blob = await res.blob();
                const objUrl = URL.createObjectURL(blob);
                thumbBlobCache.set(fileId, objUrl);
                resolve(objUrl);
            } catch {
                resolve(null);
            } finally {
                activeThumbFetches--;
                thumbInFlight.delete(fileId);
                runNextThumb();
            }
        };

        thumbQueue.push(execute);
        runNextThumb();
    });

    thumbInFlight.set(fileId, promise);
    return promise;
};
