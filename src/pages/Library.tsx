import { useState, useEffect, useMemo, useRef, useCallback, useDeferredValue } from 'react';
import {
    Box,
    Container,
    Typography,
    TextField,
    InputAdornment,
    MenuItem,
    Grid,
    Card,
    CardMedia,
    CardContent,
    Chip,
    Pagination,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    CircularProgress,
    LinearProgress,
    Alert,
    Button,
    Stack,
    Paper,
    Tooltip,
    Badge,
    Divider,
    Rating,
    ToggleButton,
    ToggleButtonGroup,
    List,
    Avatar,
    useTheme,
    useMediaQuery
} from '@mui/material';
import {
    Search as SearchIcon,
    Clear as ClearIcon,
    PlayArrow as PlayArrowIcon,
    Close as CloseIcon,
    School as SchoolIcon,
    SportsMartialArts as SportsMartialArtsIcon,
    FitnessCenter as FitnessCenterIcon,
    Timer as TimerIcon,
    FilterList as FilterListIcon,
    Fullscreen as FullscreenIcon,
    FullscreenExit as FullscreenExitIcon,
    Subject as SubjectIcon,
    Navigation as NavigationIcon,
    MenuBook as MenuBookIcon,
    LocalOffer as LocalOfferIcon,
    SkipPrevious as SkipPreviousIcon,
    SkipNext as SkipNextIcon,
    AccountTree as AccountTreeIcon,
    Favorite as FavoriteIcon,
    FavoriteBorder as FavoriteBorderIcon,
    History as HistoryIcon,
    Visibility as VisibilityIcon,
    EditNote as EditNoteIcon,
    DeleteOutline as DeleteOutlineIcon,
    BookmarkAdded as BookmarkAddedIcon,
    Flag as FlagIcon,
    CloudQueue as CloudQueueIcon,
    CloudDone as CloudDoneIcon
} from '@mui/icons-material';
import type { LibraryClip, UserProfile, LibraryWatchActivity } from '../types';
import { useAuth } from '../context/AuthContext';
import {
    getUserProfile,
    updateUserProfile,
    recordLibraryWatchActivity,
    clearLibraryWatchHistory,
    removeLibraryWatchHistoryItem
} from '../services/db';
import {
    isDriveConfigured,
    getDriveAccessToken,
    connectGoogleDrive,
    disconnectGoogleDrive,
    loadDriveFileMap,
    indexDriveFolder,
    extractRelativeMediaPath,
    fetchDriveVideoBlobUrl,
    fetchDriveThumbBlobUrl
} from '../services/googleDrive';
import MarkerIcons from '../components/techniques/MarkerIcons';
import { updateMarkedStatusMap } from '../utils/markedStatus';

type TranscriptSegment = [number, number, string]; // [startSec, endSec, text]
interface ClipDetailChunk {
    long_desc: string;
    cues: string[];
    transcript: TranscriptSegment[];
}
type MarkerStatusFilter = 'all' | 'favorite' | 'learning' | 'toLearn' | 'hasNotes';

const getClipBucketKey = (clipId: string): string => {
    const match = /(\d+)$/.exec(clipId);
    const num = match ? parseInt(match[1], 10) : 0;
    return String(Math.floor(num / 100)).padStart(2, '0');
};
const MAX_CACHED_CHUNKS = 6;
type SkillLevelFilter = 'all' | '1' | '2' | '3' | '4' | '5';
type WatchStatusFilter = 'all' | 'watched' | 'unwatched';
type SortByOption = 'curriculum' | 'title' | 'duration-asc' | 'duration-desc';

const getErrorMessage = (err: unknown, fallback: string): string =>
    err instanceof Error && err.message ? err.message : fallback;

const ITEMS_PER_PAGE = 24;
const MEDIA_BASE_URL = (import.meta.env.VITE_MEDIA_BASE_URL || '').replace(/\/+$/, '');

const resolveMediaUrl = (url?: string): string => {
    if (!url) return '';
    if (MEDIA_BASE_URL) {
        const relPath = extractRelativeMediaPath(url);
        const encodedPath = relPath
            .split('/')
            .map((seg) => encodeURIComponent(seg))
            .join('/');
        return `${MEDIA_BASE_URL}/${encodedPath}`;
    }
    return url;
};

const formatRelativeTime = (isoString: string) => {
    try {
        const date = new Date(isoString);
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMins = Math.floor(diffMs / 60000);
        const diffHours = Math.floor(diffMs / 3600000);
        const diffDays = Math.floor(diffMs / 86400000);

        if (diffMins < 1) return 'Just now';
        if (diffMins < 60) return `${diffMins} min${diffMins > 1 ? 's' : ''} ago`;
        if (diffHours < 24) return `${diffHours} hour${diffHours > 1 ? 's' : ''} ago`;
        if (diffDays === 1) return 'Yesterday';
        if (diffDays < 7) return `${diffDays} days ago`;
        return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' });
    } catch {
        return isoString;
    }
};

export default function Library() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));
    const { currentUser } = useAuth();

    const [clips, setClips] = useState<LibraryClip[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    // User Profile & Status state
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [clipNotes, setClipNotes] = useState<string>('');
    const [isSavingNotes, setIsSavingNotes] = useState(false);

    // Activity Log Dialog state
    const [activityLogOpen, setActivityLogOpen] = useState(false);
    const [activitySearch, setActivitySearch] = useState('');
    const [isClearingHistory, setIsClearingHistory] = useState(false);

    // Search and Deep Hierarchy Filters
    const [searchQuery, setSearchQuery] = useState('');
    const [filtersExpanded, setFiltersExpanded] = useState(false);
    const [selectedSeries, setSelectedSeries] = useState('all');
    const [selectedModule, setSelectedModule] = useState('all');
    const [selectedInstructor, setSelectedInstructor] = useState('all');
    const [selectedPosition, setSelectedPosition] = useState('all');
    const [selectedSubPosition, setSelectedSubPosition] = useState('all');
    const [selectedFamily, setSelectedFamily] = useState('all');
    const [selectedAction, setSelectedAction] = useState('all');
    const [selectedTag, setSelectedTag] = useState('all');
    const [selectedGiNoGi, setSelectedGiNoGi] = useState('all');
    const [selectedDifficulty, setSelectedDifficulty] = useState('all');
    const [selectedMarkerStatus, setSelectedMarkerStatus] = useState<MarkerStatusFilter>('all');
    const [selectedSkillLevel, setSelectedSkillLevel] = useState<SkillLevelFilter>('all');
    const [selectedWatchStatus, setSelectedWatchStatus] = useState<WatchStatusFilter>('all');
    const [sortBy, setSortBy] = useState<SortByOption>('curriculum');
    const [page, setPage] = useState(1);
    const deferredSearchQuery = useDeferredValue(searchQuery);

    // Video Player & Modal States
    const [selectedClip, setSelectedClip] = useState<LibraryClip | null>(null);
    const [isFullWindow, setIsFullWindow] = useState(false);
    const [showSideTranscript, setShowSideTranscript] = useState(true);

    // Google Drive OAuth & Media Playback States (used when VITE_MEDIA_BASE_URL is not set)
    const useGoogleDriveMode = !MEDIA_BASE_URL && isDriveConfigured();
    const [driveConnected, setDriveConnected] = useState<boolean>(() => Boolean(getDriveAccessToken()));
    const [driveConnecting, setDriveConnecting] = useState(false);
    const [driveIndexing, setDriveIndexing] = useState(false);
    const [driveIndexedCount, setDriveIndexedCount] = useState(0);
    const [driveFileMap, setDriveFileMap] = useState<Record<string, string>>({});
    const [driveMapLoaded, setDriveMapLoaded] = useState(false);
    const [driveThumbUrls, setDriveThumbUrls] = useState<Record<string, string>>({});
    const [driveVideoUrl, setDriveVideoUrl] = useState<string | null>(null);
    const [driveVideoLoading, setDriveVideoLoading] = useState(false);
    const [driveVideoProgress, setDriveVideoProgress] = useState(0);
    const [driveVideoError, setDriveVideoError] = useState<string | null>(null);

    // Live Transcript & Lazy Clip Details States
    const [transcriptSegments, setTranscriptSegments] = useState<TranscriptSegment[]>([]);
    const [activeLongDesc, setActiveLongDesc] = useState<string>('');
    const [activeCues, setActiveCues] = useState<string[]>([]);
    const [loadingTranscript, setLoadingTranscript] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [autoScroll, setAutoScroll] = useState(true);
    const [transcriptSearch, setTranscriptSearch] = useState('');

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const clipChunksCache = useRef<Map<string, Record<string, ClipDetailChunk>>>(new Map());
    const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
    const activeSegmentRef = useRef<HTMLDivElement | null>(null);
    const listTopRef = useRef<HTMLDivElement>(null);
    const requestedThumbsRef = useRef<Set<string>>(new Set());

    // Load Google Drive file map when in Google Drive mode
    useEffect(() => {
        if (!useGoogleDriveMode) return;
        let isMounted = true;
        loadDriveFileMap().then((map) => {
            if (isMounted) {
                setDriveFileMap(map);
                setDriveMapLoaded(true);
            }
        });
        return () => {
            isMounted = false;
        };
    }, [useGoogleDriveMode]);

    // Auto-index the Google Drive folder once connected if map is empty
    useEffect(() => {
        if (!useGoogleDriveMode || !driveConnected || !driveMapLoaded || driveIndexing) return;
        if (Object.keys(driveFileMap).length > 0) return;

        let isMounted = true;
        setDriveIndexing(true);
        setDriveIndexedCount(0);
        setDriveVideoError(null);

        indexDriveFolder((count) => {
            if (isMounted) setDriveIndexedCount(count);
        })
            .then((map) => {
                if (isMounted) {
                    setDriveFileMap(map);
                    setDriveIndexing(false);
                }
            })
            .catch((err: unknown) => {
                if (!isMounted) return;
                const msg = getErrorMessage(err, 'Failed to index Google Drive folder.');
                if (msg === 'DRIVE_AUTH_EXPIRED' || msg === 'DRIVE_AUTH_REQUIRED') {
                    setDriveConnected(false);
                }
                setDriveVideoError(msg);
                setDriveIndexing(false);
            });

        return () => {
            isMounted = false;
        };
    }, [useGoogleDriveMode, driveConnected, driveMapLoaded, driveFileMap, driveIndexing]);

    const handleConnectDrive = useCallback(async () => {
        try {
            setDriveConnecting(true);
            setDriveVideoError(null);
            await connectGoogleDrive();
            setDriveConnected(true);
        } catch (err: unknown) {
            setDriveVideoError(getErrorMessage(err, 'Could not connect to Google Drive.'));
        } finally {
            setDriveConnecting(false);
        }
    }, []);

    const handleDisconnectDrive = useCallback(() => {
        disconnectGoogleDrive();
        setDriveConnected(false);
        setDriveVideoUrl(null);
    }, []);

    // Fetch selected video from Google Drive as Blob URL when in Drive mode
    useEffect(() => {
        if (!useGoogleDriveMode || !selectedClip) {
            setDriveVideoUrl(null);
            setDriveVideoLoading(false);
            setDriveVideoProgress(0);
            setDriveVideoError(null);
            return;
        }

        if (!driveConnected) {
            setDriveVideoUrl(null);
            setDriveVideoLoading(false);
            setDriveVideoError(null);
            return;
        }

        const relPath = extractRelativeMediaPath(selectedClip.cdn_url);
        const fileId = driveFileMap[relPath];
        if (!fileId) {
            setDriveVideoUrl(null);
            setDriveVideoLoading(false);
            if (driveIndexing || !driveMapLoaded) {
                setDriveVideoError(null);
            } else {
                setDriveVideoError(
                    Object.keys(driveFileMap).length === 0
                        ? 'Google Drive folder has not finished indexing yet.'
                        : `Clip not found in Google Drive folder (${relPath}).`
                );
            }
            return;
        }

        const controller = new AbortController();
        let objectUrlToRevoke: string | null = null;
        let isMounted = true;

        setDriveVideoLoading(true);
        setDriveVideoProgress(0);
        setDriveVideoError(null);
        setDriveVideoUrl(null);

        fetchDriveVideoBlobUrl(
            fileId,
            (pct) => {
                if (isMounted) setDriveVideoProgress(pct);
            },
            controller.signal
        )
            .then((blobUrl) => {
                if (!isMounted) {
                    URL.revokeObjectURL(blobUrl);
                    return;
                }
                objectUrlToRevoke = blobUrl;
                setDriveVideoUrl(blobUrl);
                setDriveVideoLoading(false);
            })
            .catch((err: unknown) => {
                if (!isMounted || (err instanceof DOMException && err.name === 'AbortError')) return;
                const msg = getErrorMessage(err, 'Failed to load video from Google Drive.');
                if (msg === 'DRIVE_AUTH_EXPIRED' || msg === 'DRIVE_AUTH_REQUIRED') {
                    setDriveConnected(false);
                    setDriveVideoError('Your Google Drive session expired. Click below to reconnect.');
                } else {
                    setDriveVideoError(msg);
                }
                setDriveVideoLoading(false);
            });

        return () => {
            isMounted = false;
            controller.abort();
            if (objectUrlToRevoke) {
                URL.revokeObjectURL(objectUrlToRevoke);
            }
        };
    }, [useGoogleDriveMode, selectedClip, driveConnected, driveFileMap, driveIndexing, driveMapLoaded]);

    // Load User Profile
    useEffect(() => {
        if (!currentUser) {
            setProfile(null);
            return;
        }
        let isMounted = true;
        getUserProfile(currentUser.uid)
            .then((prof) => {
                if (isMounted) setProfile(prof);
            })
            .catch((err) => console.error('Failed to load user profile in library:', err));

        return () => {
            isMounted = false;
        };
    }, [currentUser]);

    // Load Clips Catalog
    useEffect(() => {
        let isMounted = true;
        async function loadCatalog() {
            try {
                setLoading(true);
                const baseUrl = import.meta.env.BASE_URL.endsWith('/')
                    ? import.meta.env.BASE_URL
                    : `${import.meta.env.BASE_URL}/`;
                const res = await fetch(`${baseUrl}data/library_clips.json`);
                if (!res.ok) {
                    throw new Error(`Failed to load library catalog (HTTP ${res.status})`);
                }
                const data: LibraryClip[] = await res.json();
                if (isMounted) {
                    setClips(data);
                    setLoading(false);
                }
            } catch (err: unknown) {
                if (isMounted) {
                    setError(getErrorMessage(err, 'Error loading library data'));
                    setLoading(false);
                }
            }
        }
        loadCatalog();
        return () => {
            isMounted = false;
        };
    }, []);

    // Load Timestamped Transcript + Detailed Breakdown on Demand from small per-bucket chunk (~110 KB gzipped)
    useEffect(() => {
        if (!selectedClip) {
            setTranscriptSegments([]);
            setActiveLongDesc('');
            setActiveCues([]);
            setCurrentTime(0);
            return;
        }

        let isMounted = true;
        async function fetchClipChunk() {
            if (!selectedClip) return;

            const bucketKey = getClipBucketKey(selectedClip.id);
            const cachedBucket = clipChunksCache.current.get(bucketKey);

            if (cachedBucket) {
                const detail = cachedBucket[selectedClip.id];
                setTranscriptSegments(detail?.transcript || []);
                setActiveLongDesc(detail?.long_desc || selectedClip.long_desc || '');
                setActiveCues(detail?.cues || selectedClip.cues || []);
                return;
            }

            try {
                setLoadingTranscript(true);
                const baseUrl = import.meta.env.BASE_URL.endsWith('/')
                    ? import.meta.env.BASE_URL
                    : `${import.meta.env.BASE_URL}/`;
                const res = await fetch(`${baseUrl}data/clip_chunks/${bucketKey}.json`);
                if (res.ok) {
                    const chunkData = (await res.json()) as Record<string, ClipDetailChunk>;
                    // Keep an LRU-bounded cache so mobile RAM stays low
                    if (clipChunksCache.current.size >= MAX_CACHED_CHUNKS) {
                        const oldestKey = clipChunksCache.current.keys().next().value;
                        if (oldestKey !== undefined) {
                            clipChunksCache.current.delete(oldestKey);
                        }
                    }
                    clipChunksCache.current.set(bucketKey, chunkData);
                    if (isMounted) {
                        const detail = chunkData[selectedClip.id];
                        setTranscriptSegments(detail?.transcript || []);
                        setActiveLongDesc(detail?.long_desc || selectedClip.long_desc || '');
                        setActiveCues(detail?.cues || selectedClip.cues || []);
                    }
                } else if (isMounted) {
                    setTranscriptSegments([]);
                    setActiveLongDesc(selectedClip.long_desc || '');
                    setActiveCues(selectedClip.cues || []);
                }
            } catch {
                if (isMounted) {
                    setTranscriptSegments([]);
                    setActiveLongDesc(selectedClip.long_desc || '');
                    setActiveCues(selectedClip.cues || []);
                }
            } finally {
                if (isMounted) {
                    setLoadingTranscript(false);
                }
            }
        }

        fetchClipChunk();
        return () => {
            isMounted = false;
        };
    }, [selectedClip]);

    // Synchronize notes when selectedClip changes
    useEffect(() => {
        if (selectedClip && profile) {
            setClipNotes(profile.markedClips?.[selectedClip.id]?.notes || '');
        } else {
            setClipNotes('');
        }
    }, [selectedClip, profile]);

    // Automatically record watch activity when a clip is opened
    const handleRecordWatch = useCallback(
        async (clip: LibraryClip) => {
            if (!currentUser) return;
            try {
                const updatedHistory = await recordLibraryWatchActivity(currentUser.uid, clip);
                setProfile((prev) => (prev ? { ...prev, libraryHistory: updatedHistory } : null));
            } catch (err) {
                console.error('Failed to record watch activity:', err);
            }
        },
        [currentUser]
    );

    useEffect(() => {
        if (selectedClip && currentUser) {
            handleRecordWatch(selectedClip);
        }
    }, [selectedClip, currentUser, handleRecordWatch]);

    // Generate WebVTT track for native video subtitles (with cleanup to avoid Blob URL leaks)
    const vttTrackUrl = useMemo(() => {
        if (!transcriptSegments || transcriptSegments.length === 0) return null;
        const formatVttTime = (seconds: number) => {
            const h = Math.floor(seconds / 3600);
            const m = Math.floor((seconds % 3600) / 60);
            const s = (seconds % 60).toFixed(3);
            return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${s.padStart(6, '0')}`;
        };

        let vtt = 'WEBVTT\n\n';
        transcriptSegments.forEach(([start, end, text], idx) => {
            vtt += `${idx + 1}\n${formatVttTime(start)} --> ${formatVttTime(end)}\n${text}\n\n`;
        });
        const blob = new Blob([vtt], { type: 'text/vtt' });
        return URL.createObjectURL(blob);
    }, [transcriptSegments]);

    useEffect(() => {
        return () => {
            if (vttTrackUrl) {
                URL.revokeObjectURL(vttTrackUrl);
            }
        };
    }, [vttTrackUrl]);

    // Handle Video Time Update for Live Transcript Sync
    const handleTimeUpdate = useCallback(() => {
        if (videoRef.current) {
            setCurrentTime(videoRef.current.currentTime);
        }
    }, []);

    // Active transcript segment index
    const activeSegmentIndex = useMemo(() => {
        return transcriptSegments.findIndex(
            ([start, end]) => currentTime >= start && currentTime <= end + 0.3
        );
    }, [transcriptSegments, currentTime]);

    // Auto-scroll active transcript line into view within container only
    useEffect(() => {
        if (!autoScroll || activeSegmentIndex === -1 || !activeSegmentRef.current || !transcriptContainerRef.current) {
            return;
        }
        const container = transcriptContainerRef.current;
        const activeElem = activeSegmentRef.current;
        const containerRect = container.getBoundingClientRect();
        const elemRect = activeElem.getBoundingClientRect();

        const relativeTop = elemRect.top - containerRect.top + container.scrollTop;
        const targetScrollTop = relativeTop - container.clientHeight / 2 + elemRect.height / 2;

        container.scrollTo({
            top: Math.max(0, targetScrollTop),
            behavior: 'smooth'
        });
    }, [activeSegmentIndex, autoScroll]);

    // Jump to timestamp when clicking a transcript segment
    const handleSeekToSegment = (startSec: number) => {
        if (videoRef.current) {
            videoRef.current.currentTime = startSec;
            videoRef.current.play().catch(() => {});
        }
    };

    // Set of watched clip IDs for fast lookups
    const watchedClipIds = useMemo(() => {
        const set = new Set<string>();
        profile?.libraryHistory?.forEach((item) => set.add(item.clipId));
        return set;
    }, [profile]);

    // Status updates: favorite, learning, toLearn
    const handleStatusToggle = async (key: 'favorite' | 'learning' | 'toLearn', targetClip?: LibraryClip) => {
        const clipToUpdate = targetClip || selectedClip;
        if (!currentUser || !clipToUpdate || !profile) return;

        try {
            const currentVal = profile.markedClips?.[clipToUpdate.id]?.[key];
            const updatedMarked = updateMarkedStatusMap(profile.markedClips, clipToUpdate.id, { [key]: !currentVal });
            setProfile({ ...profile, markedClips: updatedMarked });
            await updateUserProfile(currentUser.uid, { markedClips: updatedMarked });
        } catch (err) {
            console.error('Failed to update status', err);
        }
    };

    // Skill level rating update
    const handleRatingChange = async (_event: React.SyntheticEvent, newValue: number | null) => {
        if (!currentUser || !selectedClip || !profile) return;

        try {
            const updatedMarked = updateMarkedStatusMap(profile.markedClips, selectedClip.id, {
                skillLevel: newValue === null ? undefined : newValue
            });
            setProfile({ ...profile, markedClips: updatedMarked });
            await updateUserProfile(currentUser.uid, { markedClips: updatedMarked });
        } catch (err) {
            console.error('Failed to update rating', err);
        }
    };

    // Save personal notes
    const handleSaveNotes = async () => {
        if (!currentUser || !selectedClip || !profile) return;
        const currentNotes = profile.markedClips?.[selectedClip.id]?.notes || '';
        if (clipNotes === currentNotes) return;

        try {
            setIsSavingNotes(true);
            const updatedMarked = updateMarkedStatusMap(profile.markedClips, selectedClip.id, { notes: clipNotes });
            setProfile({ ...profile, markedClips: updatedMarked });
            await updateUserProfile(currentUser.uid, { markedClips: updatedMarked });
        } catch (err) {
            console.error('Failed to save notes', err);
        } finally {
            setIsSavingNotes(false);
        }
    };

    // Remove single watch history item
    const handleRemoveHistoryItem = async (clipId: string) => {
        if (!currentUser) return;
        try {
            const updated = await removeLibraryWatchHistoryItem(currentUser.uid, clipId);
            setProfile((prev) => (prev ? { ...prev, libraryHistory: updated } : null));
        } catch (err) {
            console.error('Failed to remove history item:', err);
        }
    };

    // Clear entire watch history
    const handleClearHistory = async () => {
        if (!currentUser) return;
        try {
            setIsClearingHistory(true);
            await clearLibraryWatchHistory(currentUser.uid);
            setProfile((prev) => (prev ? { ...prev, libraryHistory: [] } : null));
        } catch (err) {
            console.error('Failed to clear watch history:', err);
        } finally {
            setIsClearingHistory(false);
        }
    };

    // Unique filter options extracted dynamically & hierarchically
    const filterOptions = useMemo(() => {
        const seriesSet = new Set<string>();
        const modulesSet = new Set<string>();
        const instructorsSet = new Set<string>();
        const positionsSet = new Set<string>();
        const subPositionsSet = new Set<string>();
        const familiesSet = new Set<string>();
        const actionsSet = new Set<string>();
        const tagsSet = new Set<string>();
        const giNoGiSet = new Set<string>();
        const difficultiesSet = new Set<string>();

        for (const clip of clips) {
            if (clip.series) seriesSet.add(clip.series);
            if (clip.module && (selectedSeries === 'all' || clip.series === selectedSeries)) {
                modulesSet.add(clip.module);
            }
            if (clip.instructor) instructorsSet.add(clip.instructor);
            if (clip.start_pos) positionsSet.add(clip.start_pos);
            if (clip.sub_position && (selectedPosition === 'all' || clip.start_pos === selectedPosition)) {
                subPositionsSet.add(clip.sub_position);
            }
            if (clip.family) familiesSet.add(clip.family);
            if (clip.action) actionsSet.add(clip.action);
            if (clip.tags) {
                for (const t of clip.tags) tagsSet.add(t);
            }
            if (clip.gi_nogi) giNoGiSet.add(clip.gi_nogi);
            if (clip.difficulty) difficultiesSet.add(clip.difficulty);
        }

        return {
            series: Array.from(seriesSet).sort(),
            modules: Array.from(modulesSet).sort(),
            instructors: Array.from(instructorsSet).sort(),
            positions: Array.from(positionsSet).sort(),
            subPositions: Array.from(subPositionsSet).sort(),
            families: Array.from(familiesSet).sort(),
            actions: Array.from(actionsSet).sort(),
            tags: Array.from(tagsSet).sort(),
            giNoGi: Array.from(giNoGiSet).sort(),
            difficulties: Array.from(difficultiesSet).sort()
        };
    }, [clips, selectedSeries, selectedPosition]);

    // Count of active filters (excluding search query)
    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (selectedSeries !== 'all') count++;
        if (selectedModule !== 'all') count++;
        if (selectedInstructor !== 'all') count++;
        if (selectedPosition !== 'all') count++;
        if (selectedSubPosition !== 'all') count++;
        if (selectedFamily !== 'all') count++;
        if (selectedAction !== 'all') count++;
        if (selectedTag !== 'all') count++;
        if (selectedGiNoGi !== 'all') count++;
        if (selectedDifficulty !== 'all') count++;
        if (selectedMarkerStatus !== 'all') count++;
        if (selectedSkillLevel !== 'all') count++;
        if (selectedWatchStatus !== 'all') count++;
        if (sortBy !== 'curriculum') count++;
        return count;
    }, [
        selectedSeries,
        selectedModule,
        selectedInstructor,
        selectedPosition,
        selectedSubPosition,
        selectedFamily,
        selectedAction,
        selectedTag,
        selectedGiNoGi,
        selectedDifficulty,
        selectedMarkerStatus,
        selectedSkillLevel,
        selectedWatchStatus,
        sortBy
    ]);

    // Pre-computed O(1) lookup map and pre-lowercased search index for 6,500+ clips
    const clipById = useMemo(() => new Map(clips.map((c) => [c.id, c])), [clips]);
    const clipSearchIndex = useMemo(() => {
        const index = new Map<string, string>();
        for (const clip of clips) {
            const parts = [
                clip.title,
                clip.short_desc || clip.summary,
                clip.long_desc,
                clip.series,
                clip.module,
                clip.volume,
                clip.family,
                clip.sub_position,
                clip.instructor,
                clip.tags ? clip.tags.join(' ') : '',
                clip.cues ? clip.cues.join(' ') : ''
            ];
            index.set(clip.id, parts.filter(Boolean).join(' ').toLowerCase());
        }
        return index;
    }, [clips]);

    // Filter & Sort Logic
    const filteredClips = useMemo(() => {
        const query = deferredSearchQuery.trim().toLowerCase();

        const matched = clips.filter((clip) => {
            if (selectedSeries !== 'all' && clip.series !== selectedSeries) return false;
            if (selectedModule !== 'all' && clip.module !== selectedModule) return false;
            if (selectedInstructor !== 'all' && clip.instructor !== selectedInstructor) return false;
            if (selectedPosition !== 'all' && clip.start_pos !== selectedPosition) return false;
            if (selectedSubPosition !== 'all' && clip.sub_position !== selectedSubPosition) return false;
            if (selectedFamily !== 'all' && clip.family !== selectedFamily) return false;
            if (selectedAction !== 'all' && clip.action !== selectedAction) return false;
            if (selectedTag !== 'all' && (!clip.tags || !clip.tags.includes(selectedTag))) return false;
            if (selectedGiNoGi !== 'all' && clip.gi_nogi !== selectedGiNoGi) return false;
            if (selectedDifficulty !== 'all' && clip.difficulty !== selectedDifficulty) return false;

            // Status & Marker Filters
            if (selectedMarkerStatus !== 'all') {
                const status = profile?.markedClips?.[clip.id];
                if (selectedMarkerStatus === 'favorite' && !status?.favorite) return false;
                if (selectedMarkerStatus === 'learning' && !status?.learning) return false;
                if (selectedMarkerStatus === 'toLearn' && !status?.toLearn) return false;
                if (selectedMarkerStatus === 'hasNotes' && (!status?.notes || status.notes.trim() === '')) return false;
            }

            // Skill level filter
            if (selectedSkillLevel !== 'all') {
                const status = profile?.markedClips?.[clip.id];
                if (!status || status.skillLevel !== Number(selectedSkillLevel)) return false;
            }

            // Watch status filter
            if (selectedWatchStatus !== 'all') {
                const isWatched = watchedClipIds.has(clip.id);
                if (selectedWatchStatus === 'watched' && !isWatched) return false;
                if (selectedWatchStatus === 'unwatched' && isWatched) return false;
            }

            if (query) {
                const haystack = clipSearchIndex.get(clip.id) || '';
                if (!haystack.includes(query)) {
                    const personalNotes = profile?.markedClips?.[clip.id]?.notes || '';
                    if (!personalNotes.toLowerCase().includes(query)) {
                        return false;
                    }
                }
            }

            return true;
        });

        if (sortBy === 'curriculum') return matched;

        return matched.sort((a, b) => {
            if (sortBy === 'duration-asc') return (a.duration || 180) - (b.duration || 180);
            if (sortBy === 'duration-desc') return (b.duration || 180) - (a.duration || 180);
            if (sortBy === 'title') return a.title.localeCompare(b.title);
            return 0;
        });
    }, [
        clips,
        clipSearchIndex,
        deferredSearchQuery,
        selectedSeries,
        selectedModule,
        selectedInstructor,
        selectedPosition,
        selectedSubPosition,
        selectedFamily,
        selectedAction,
        selectedTag,
        selectedGiNoGi,
        selectedDifficulty,
        selectedMarkerStatus,
        selectedSkillLevel,
        selectedWatchStatus,
        sortBy,
        profile,
        watchedClipIds
    ]);

    // Reset page to 1 when filters or query change
    useEffect(() => {
        setPage(1);
    }, [
        searchQuery,
        selectedSeries,
        selectedModule,
        selectedInstructor,
        selectedPosition,
        selectedSubPosition,
        selectedFamily,
        selectedAction,
        selectedTag,
        selectedGiNoGi,
        selectedDifficulty,
        selectedMarkerStatus,
        selectedSkillLevel,
        selectedWatchStatus,
        sortBy
    ]);

    const totalPages = Math.ceil(filteredClips.length / ITEMS_PER_PAGE);
    const paginatedClips = useMemo(() => {
        const start = (page - 1) * ITEMS_PER_PAGE;
        return filteredClips.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredClips, page]);

    // Lazily fetch Drive thumbnails for visible page clips (deduplicated via ref)
    useEffect(() => {
        if (!useGoogleDriveMode || !driveConnected || Object.keys(driveFileMap).length === 0) return;
        let cancelled = false;

        const thumbsToLoad = paginatedClips
            .map((c) => extractRelativeMediaPath(c.thumb))
            .filter((rel) => rel && driveFileMap[rel] && !requestedThumbsRef.current.has(rel));

        thumbsToLoad.forEach((rel) => {
            requestedThumbsRef.current.add(rel);
            const fileId = driveFileMap[rel];
            fetchDriveThumbBlobUrl(fileId).then((blobUrl) => {
                if (!cancelled && blobUrl) {
                    setDriveThumbUrls((prev) => (prev[rel] ? prev : { ...prev, [rel]: blobUrl }));
                } else if (!blobUrl) {
                    requestedThumbsRef.current.delete(rel);
                }
            });
        });

        return () => {
            cancelled = true;
        };
    }, [useGoogleDriveMode, driveConnected, driveFileMap, paginatedClips]);

    const getThumbSrc = useCallback(
        (thumbUrl?: string) => {
            const fallback = `${import.meta.env.BASE_URL}logo.webp`;
            if (!thumbUrl) return fallback;
            if (useGoogleDriveMode) {
                const rel = extractRelativeMediaPath(thumbUrl);
                return driveThumbUrls[rel] || fallback;
            }
            return resolveMediaUrl(thumbUrl) || fallback;
        },
        [useGoogleDriveMode, driveThumbUrls]
    );

    // Find Previous & Next clips in the current filtered list for seamless study
    const adjacentClips = useMemo(() => {
        if (!selectedClip) return { prev: null, next: null };
        const idx = filteredClips.findIndex((c) => c.id === selectedClip.id);
        if (idx === -1) return { prev: null, next: null };
        return {
            prev: idx > 0 ? filteredClips[idx - 1] : null,
            next: idx < filteredClips.length - 1 ? filteredClips[idx + 1] : null
        };
    }, [selectedClip, filteredClips]);

    const handlePageChange = (_event: React.ChangeEvent<unknown>, value: number) => {
        setPage(value);
        if (listTopRef.current) {
            listTopRef.current.scrollIntoView({ behavior: 'smooth' });
        }
    };

    const clearAllFilters = () => {
        setSearchQuery('');
        setSelectedSeries('all');
        setSelectedModule('all');
        setSelectedInstructor('all');
        setSelectedPosition('all');
        setSelectedSubPosition('all');
        setSelectedFamily('all');
        setSelectedAction('all');
        setSelectedTag('all');
        setSelectedGiNoGi('all');
        setSelectedDifficulty('all');
        setSelectedMarkerStatus('all');
        setSelectedSkillLevel('all');
        setSelectedWatchStatus('all');
        setSortBy('curriculum');
    };

    const formatDuration = (sec: number) => {
        const s = sec || 180;
        const mins = Math.floor(s / 60);
        const remSecs = Math.floor(s % 60);
        return `${mins}:${remSecs < 10 ? '0' : ''}${remSecs}`;
    };

    const formatTimestamp = (sec: number) => {
        const mins = Math.floor(sec / 60);
        const remSecs = Math.floor(sec % 60);
        return `${String(mins).padStart(2, '0')}:${String(remSecs).padStart(2, '0')}`;
    };

    // Filtered segments inside the transcript search
    const filteredTranscriptSegments = useMemo(() => {
        if (!transcriptSearch.trim()) return transcriptSegments;
        const q = transcriptSearch.toLowerCase();
        return transcriptSegments.filter(([, , text]) => text.toLowerCase().includes(q));
    }, [transcriptSegments, transcriptSearch]);

    // Filtered activity log items
    const filteredActivityLog = useMemo(() => {
        const history = profile?.libraryHistory || [];
        if (!activitySearch.trim()) return history;
        const q = activitySearch.toLowerCase();
        return history.filter(
            (item) =>
                item.title.toLowerCase().includes(q) ||
                item.series.toLowerCase().includes(q) ||
                item.instructor.toLowerCase().includes(q)
        );
    }, [profile?.libraryHistory, activitySearch]);

    // Status of currently selected clip
    const currentClipStatus = selectedClip && profile?.markedClips?.[selectedClip.id] ? profile.markedClips[selectedClip.id] : {};
    const currentClipWatchInfo = useMemo(() => {
        if (!selectedClip || !profile?.libraryHistory) return null;
        return profile.libraryHistory.find((h) => h.clipId === selectedClip.id) || null;
    }, [selectedClip, profile?.libraryHistory]);

    return (
        <Container maxWidth="xl" sx={{ py: { xs: 1, md: 2 } }} ref={listTopRef}>
            {/* Header */}
            <Box sx={{ mb: 3, display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: 2 }}>
                <Box sx={{ display: 'flex', alignItems: 'flex-start', gap: 2 }}>
                    <Box
                        sx={{
                            width: 42,
                            height: 42,
                            borderRadius: '14px',
                            background: theme.palette.mode === 'dark'
                                ? theme.m3.gradients.primarySoftDark
                                : theme.m3.gradients.primarySoftLight,
                            display: { xs: 'none', sm: 'flex' },
                            alignItems: 'center',
                            justifyContent: 'center',
                            color: 'primary.main',
                            flexShrink: 0,
                            mt: 0.25,
                        }}
                    >
                        <FitnessCenterIcon fontSize="small" />
                    </Box>
                    <Box>
                        <Typography variant="h1" sx={{ fontSize: { xs: '1.45rem', md: '1.7rem' }, mb: 0.5 }}>
                            BJJ Technique Library
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 680 }}>
                            Explore {clips.length > 0 ? `${clips.length.toLocaleString()} deeply structured instructional clips` : 'structured technique clips'} across 11 complete series. Track your favorites, learning queue, skill mastery, and personal notes.
                        </Typography>
                    </Box>
                </Box>

                {/* Header Action Buttons */}
                <Stack direction="row" spacing={1.5} alignItems="center" flexWrap="wrap">
                    {useGoogleDriveMode && (
                        driveConnected ? (
                            <Tooltip title="Connected to Google Drive. Click X to disconnect.">
                                <Chip
                                    icon={driveIndexing ? <CircularProgress size={14} color="inherit" /> : <CloudDoneIcon />}
                                    label={driveIndexing ? `Indexing Drive (${driveIndexedCount.toLocaleString()})...` : 'Drive Connected'}
                                    color={driveIndexing ? 'primary' : 'success'}
                                    variant="outlined"
                                    onDelete={driveIndexing ? undefined : handleDisconnectDrive}
                                    sx={{ height: 42, px: 1, borderRadius: 9999, fontWeight: 600 }}
                                />
                            </Tooltip>
                        ) : (
                            <Button
                                variant="contained"
                                color="primary"
                                startIcon={driveConnecting ? <CircularProgress size={16} color="inherit" /> : <CloudQueueIcon />}
                                disabled={driveConnecting}
                                onClick={handleConnectDrive}
                                sx={{ height: 42, px: 2.5, whiteSpace: 'nowrap' }}
                            >
                                {driveConnecting ? 'Connecting...' : 'Connect Google Drive'}
                            </Button>
                        )
                    )}

                    {/* Activity Log Button in Header */}
                    <Button
                        variant="outlined"
                        color="primary"
                        startIcon={<HistoryIcon />}
                        onClick={() => setActivityLogOpen(true)}
                        sx={{ height: 42, px: 2.5, whiteSpace: 'nowrap' }}
                    >
                        Activity Log
                        {profile?.libraryHistory && profile.libraryHistory.length > 0 && (
                            <Chip
                                label={profile.libraryHistory.length}
                                size="small"
                                sx={{
                                    ml: 1,
                                    height: 20,
                                    fontSize: '0.72rem',
                                    fontWeight: 700,
                                    background: theme.m3.gradients.primary,
                                    color: '#FFFFFF',
                                }}
                            />
                        )}
                    </Button>
                </Stack>
            </Box>

            {/* Error Display */}
            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            {/* Search Bar - M3 Expressive Tonal Container */}
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 1.5, sm: 2 },
                    mb: 3,
                    borderRadius: 6,
                    bgcolor: theme.m3.surfaces.surfaceContainerLow,
                    border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                }}
            >
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                    <TextField
                        fullWidth
                        size="medium"
                        placeholder="Search by technique, series, module, sub-position, mechanic tag, personal notes, or spoken cue..."
                        value={searchQuery}
                        onChange={(e) => setSearchQuery(e.target.value)}
                        InputProps={{
                            startAdornment: (
                                <InputAdornment position="start">
                                    <SearchIcon color="action" />
                                </InputAdornment>
                            ),
                            endAdornment: searchQuery ? (
                                <InputAdornment position="end">
                                    <IconButton size="small" onClick={() => setSearchQuery('')}>
                                        <ClearIcon fontSize="small" />
                                    </IconButton>
                                </InputAdornment>
                            ) : null
                        }}
                    />

                    {/* Toggle Filters Button */}
                    <Badge badgeContent={activeFilterCount} color="primary">
                        <Button
                            variant="outlined"
                            color={filtersExpanded ? 'primary' : 'inherit'}
                            startIcon={<FilterListIcon />}
                            onClick={() => setFiltersExpanded(!filtersExpanded)}
                            sx={{
                                minWidth: { xs: 44, sm: 112 },
                                height: 44,
                                whiteSpace: 'nowrap',
                                bgcolor: filtersExpanded
                                    ? theme.palette.mode === 'dark'
                                        ? 'rgba(230, 153, 255, 0.12)'
                                        : 'rgba(145, 35, 166, 0.08)'
                                    : 'transparent',
                            }}
                        >
                            <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                                Filters
                            </Box>
                        </Button>
                    </Badge>

                    {(searchQuery || activeFilterCount > 0) && (
                        <Tooltip title="Reset search & filters">
                            <IconButton onClick={clearAllFilters} color="secondary" sx={{ height: 44, width: 44 }}>
                                <ClearIcon />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>

                {/* Active Filter Pills (visible even when filter drawer is collapsed) */}
                {activeFilterCount > 0 && (
                    <Stack direction="row" spacing={1} sx={{ mt: 1.5, flexWrap: 'wrap', gap: 0.75, alignItems: 'center' }}>
                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                            Active Filters:
                        </Typography>
                        {selectedMarkerStatus !== 'all' && (
                            <Chip
                                size="small"
                                label={`Status: ${selectedMarkerStatus === 'favorite' ? 'Favorites' : selectedMarkerStatus === 'learning' ? 'Learning' : selectedMarkerStatus === 'toLearn' ? 'To Learn' : 'Has Notes'}`}
                                onDelete={() => setSelectedMarkerStatus('all')}
                                color="secondary"
                            />
                        )}
                        {selectedSkillLevel !== 'all' && (
                            <Chip size="small" label={`Skill: ${selectedSkillLevel} Stars`} onDelete={() => setSelectedSkillLevel('all')} color="primary" />
                        )}
                        {selectedWatchStatus !== 'all' && (
                            <Chip size="small" label={`Watched: ${selectedWatchStatus}`} onDelete={() => setSelectedWatchStatus('all')} color="primary" variant="outlined" />
                        )}
                        {selectedSeries !== 'all' && (
                            <Chip size="small" label={`Series: ${selectedSeries}`} onDelete={() => { setSelectedSeries('all'); setSelectedModule('all'); }} color="primary" variant="outlined" />
                        )}
                        {selectedModule !== 'all' && (
                            <Chip size="small" label={`Module: ${selectedModule}`} onDelete={() => setSelectedModule('all')} color="primary" variant="outlined" />
                        )}
                        {selectedInstructor !== 'all' && (
                            <Chip size="small" label={`Instructor: ${selectedInstructor}`} onDelete={() => setSelectedInstructor('all')} color="primary" variant="outlined" />
                        )}
                        {selectedPosition !== 'all' && (
                            <Chip size="small" label={`Position: ${selectedPosition}`} onDelete={() => { setSelectedPosition('all'); setSelectedSubPosition('all'); }} color="primary" variant="outlined" />
                        )}
                        {selectedSubPosition !== 'all' && (
                            <Chip size="small" label={`Sub-Pos: ${selectedSubPosition}`} onDelete={() => setSelectedSubPosition('all')} color="primary" variant="outlined" />
                        )}
                        {selectedFamily !== 'all' && (
                            <Chip size="small" label={`Technique: ${selectedFamily}`} onDelete={() => setSelectedFamily('all')} color="primary" variant="outlined" />
                        )}
                        {selectedAction !== 'all' && (
                            <Chip size="small" label={`Action: ${selectedAction}`} onDelete={() => setSelectedAction('all')} color="primary" variant="outlined" />
                        )}
                        {selectedTag !== 'all' && (
                            <Chip size="small" label={`Tag: ${selectedTag}`} onDelete={() => setSelectedTag('all')} color="secondary" />
                        )}
                        {selectedGiNoGi !== 'all' && (
                            <Chip size="small" label={`Modality: ${selectedGiNoGi}`} onDelete={() => setSelectedGiNoGi('all')} color="primary" variant="outlined" />
                        )}
                        {selectedDifficulty !== 'all' && (
                            <Chip size="small" label={`Level: ${selectedDifficulty}`} onDelete={() => setSelectedDifficulty('all')} color="primary" variant="outlined" />
                        )}
                    </Stack>
                )}

                {/* Expanded Filters Panel (hidden by default) */}
                {filtersExpanded && (
                    <Box sx={{ pt: 2.5, mt: 2, borderTop: 1, borderColor: 'divider' }}>
                        {/* Personal Tracking Filters */}
                        <Typography variant="caption" color="primary" fontWeight={700} sx={{ display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                            My Study Tracking & Status Filters
                        </Typography>
                        <Grid container spacing={2} sx={{ mb: 2.5 }}>
                            <Grid size={{ xs: 12, sm: 4, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="My Status"
                                    value={selectedMarkerStatus}
                                    onChange={(e) => setSelectedMarkerStatus(e.target.value as MarkerStatusFilter)}
                                >
                                    <MenuItem value="all">All Statuses</MenuItem>
                                    <MenuItem value="favorite">Favorites ❤️</MenuItem>
                                    <MenuItem value="learning">Currently Learning 🎓</MenuItem>
                                    <MenuItem value="toLearn">To Learn 📖</MenuItem>
                                    <MenuItem value="hasNotes">Has Personal Notes 📝</MenuItem>
                                </TextField>
                            </Grid>

                            <Grid size={{ xs: 6, sm: 4, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="My Skill Mastery"
                                    value={selectedSkillLevel}
                                    onChange={(e) => setSelectedSkillLevel(e.target.value as SkillLevelFilter)}
                                >
                                    <MenuItem value="all">All Skill Levels</MenuItem>
                                    <MenuItem value="1">⭐ 1 Star (Novice)</MenuItem>
                                    <MenuItem value="2">⭐⭐ 2 Stars (Familiar)</MenuItem>
                                    <MenuItem value="3">⭐⭐⭐ 3 Stars (Competent)</MenuItem>
                                    <MenuItem value="4">⭐⭐⭐⭐ 4 Stars (Proficient)</MenuItem>
                                    <MenuItem value="5">⭐⭐⭐⭐⭐ 5 Stars (Mastered)</MenuItem>
                                </TextField>
                            </Grid>

                            <Grid size={{ xs: 6, sm: 4, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Watch Status"
                                    value={selectedWatchStatus}
                                    onChange={(e) => setSelectedWatchStatus(e.target.value as WatchStatusFilter)}
                                >
                                    <MenuItem value="all">All (Watched & Unwatched)</MenuItem>
                                    <MenuItem value="watched">Watched Clips ({watchedClipIds.size})</MenuItem>
                                    <MenuItem value="unwatched">Unwatched Clips</MenuItem>
                                </TextField>
                            </Grid>
                        </Grid>

                        <Divider sx={{ mb: 2 }} />

                        {/* Curriculum Hierarchy & Technical Taxonomy */}
                        <Typography variant="caption" color="text.secondary" fontWeight={700} sx={{ display: 'block', mb: 1.5, textTransform: 'uppercase', letterSpacing: 0.5 }}>
                            Curriculum Hierarchy & Technical Taxonomy
                        </Typography>
                        <Grid container spacing={2}>
                            {/* Series / Course */}
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Series / Course"
                                    value={selectedSeries}
                                    onChange={(e) => {
                                        setSelectedSeries(e.target.value);
                                        setSelectedModule('all');
                                    }}
                                >
                                    <MenuItem value="all">All Series (11 Courses)</MenuItem>
                                    {filterOptions.series.map((s) => (
                                        <MenuItem key={s} value={s}>
                                            {s}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Module / System */}
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Module / System"
                                    value={selectedModule}
                                    onChange={(e) => setSelectedModule(e.target.value)}
                                >
                                    <MenuItem value="all">All Modules ({filterOptions.modules.length})</MenuItem>
                                    {filterOptions.modules.map((m) => (
                                        <MenuItem key={m} value={m}>
                                            {m}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Instructor */}
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Instructor"
                                    value={selectedInstructor}
                                    onChange={(e) => setSelectedInstructor(e.target.value)}
                                >
                                    <MenuItem value="all">All Instructors</MenuItem>
                                    {filterOptions.instructors.map((inst) => (
                                        <MenuItem key={inst} value={inst}>
                                            {inst}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Primary Position */}
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Primary Position"
                                    value={selectedPosition}
                                    onChange={(e) => {
                                        setSelectedPosition(e.target.value);
                                        setSelectedSubPosition('all');
                                    }}
                                >
                                    <MenuItem value="all">All Positions</MenuItem>
                                    {filterOptions.positions.map((pos) => (
                                        <MenuItem key={pos} value={pos}>
                                            {pos}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Sub-Position / Configuration */}
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Sub-Position / Configuration"
                                    value={selectedSubPosition}
                                    onChange={(e) => setSelectedSubPosition(e.target.value)}
                                >
                                    <MenuItem value="all">All Sub-Positions ({filterOptions.subPositions.length})</MenuItem>
                                    {filterOptions.subPositions.map((sp) => (
                                        <MenuItem key={sp} value={sp}>
                                            {sp}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Technique Family */}
                            <Grid size={{ xs: 12, sm: 6, md: 4 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Technique Family"
                                    value={selectedFamily}
                                    onChange={(e) => setSelectedFamily(e.target.value)}
                                >
                                    <MenuItem value="all">All Technique Families ({filterOptions.families.length})</MenuItem>
                                    {filterOptions.families.map((fam) => (
                                        <MenuItem key={fam} value={fam}>
                                            {fam}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Action Category */}
                            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Action Category"
                                    value={selectedAction}
                                    onChange={(e) => setSelectedAction(e.target.value)}
                                >
                                    <MenuItem value="all">All Actions</MenuItem>
                                    {filterOptions.actions.map((act) => (
                                        <MenuItem key={act} value={act}>
                                            {act}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Specific Mechanic / Concept Tag */}
                            <Grid size={{ xs: 12, sm: 6, md: 3 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Specific Mechanic / Tag"
                                    value={selectedTag}
                                    onChange={(e) => setSelectedTag(e.target.value)}
                                >
                                    <MenuItem value="all">All Mechanic Tags ({filterOptions.tags.length})</MenuItem>
                                    {filterOptions.tags.map((tg) => (
                                        <MenuItem key={tg} value={tg}>
                                            {tg}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Gi / No-Gi */}
                            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Gi / No-Gi"
                                    value={selectedGiNoGi}
                                    onChange={(e) => setSelectedGiNoGi(e.target.value)}
                                >
                                    <MenuItem value="all">All (Gi & No-Gi)</MenuItem>
                                    {filterOptions.giNoGi.map((gn) => (
                                        <MenuItem key={gn} value={gn}>
                                            {gn}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Difficulty */}
                            <Grid size={{ xs: 6, sm: 4, md: 2 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Difficulty"
                                    value={selectedDifficulty}
                                    onChange={(e) => setSelectedDifficulty(e.target.value)}
                                >
                                    <MenuItem value="all">All Levels</MenuItem>
                                    {filterOptions.difficulties.map((diff) => (
                                        <MenuItem key={diff} value={diff}>
                                            {diff}
                                        </MenuItem>
                                    ))}
                                </TextField>
                            </Grid>

                            {/* Sort By */}
                            <Grid size={{ xs: 12, sm: 4, md: 2 }}>
                                <TextField
                                    select
                                    fullWidth
                                    size="small"
                                    label="Sort Order"
                                    value={sortBy}
                                    onChange={(e) => setSortBy(e.target.value as SortByOption)}
                                >
                                    <MenuItem value="curriculum">Curriculum Order</MenuItem>
                                    <MenuItem value="title">Title (A–Z)</MenuItem>
                                    <MenuItem value="duration-asc">Duration (Shortest)</MenuItem>
                                    <MenuItem value="duration-desc">Duration (Longest)</MenuItem>
                                </TextField>
                            </Grid>
                        </Grid>

                        {activeFilterCount > 0 && (
                            <Box sx={{ mt: 2, display: 'flex', justifyContent: 'flex-end' }}>
                                <Button size="small" color="secondary" onClick={clearAllFilters}>
                                    Reset all filters
                                </Button>
                            </Box>
                        )}
                    </Box>
                )}
            </Paper>

            {/* Results Status Header */}
            <Box sx={{ mb: 2, display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 1 }}>
                <Typography variant="body2" color="text.secondary">
                    Showing <strong>{filteredClips.length.toLocaleString()}</strong> techniques
                    {(searchQuery || activeFilterCount > 0) && ` (filtered from ${clips.length.toLocaleString()})`}
                </Typography>
                {totalPages > 1 && (
                    <Typography variant="caption" color="text.secondary">
                        Page {page} of {totalPages}
                    </Typography>
                )}
            </Box>

            {/* Loading Indicator */}
            {loading && (
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 8 }}>
                    <CircularProgress size={48} sx={{ mb: 2 }} />
                    <Typography variant="body1" color="text.secondary">
                        Loading structured technique library...
                    </Typography>
                </Box>
            )}

            {/* Empty State */}
            {!loading && filteredClips.length === 0 && (
                <Paper sx={{ p: 6, textAlign: 'center', borderRadius: 2 }}>
                    <SportsMartialArtsIcon sx={{ fontSize: 64, color: 'text.disabled', mb: 1 }} />
                    <Typography variant="h6" gutterBottom>
                        No techniques match your search
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                        Try searching for different keywords or clearing active filters.
                    </Typography>
                    <Button variant="outlined" onClick={clearAllFilters}>
                        Reset Search & Filters
                    </Button>
                </Paper>
            )}

            {/* Clips Grid */}
            {!loading && filteredClips.length > 0 && (
                <Grid container spacing={2.5}>
                    {paginatedClips.map((clip) => {
                        const clipStatus = profile?.markedClips?.[clip.id];
                        const isWatched = watchedClipIds.has(clip.id);

                        return (
                            <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={clip.id}>
                                <Card
                                    sx={{
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        borderRadius: 6,
                                        cursor: 'pointer',
                                        overflow: 'hidden',
                                        position: 'relative',
                                        '&:hover': {
                                            transform: 'translateY(-4px)',
                                            borderColor: theme.palette.mode === 'dark' ? 'rgba(230, 153, 255, 0.5)' : 'rgba(145, 35, 166, 0.4)',
                                            boxShadow: theme.palette.mode === 'dark'
                                                ? '0 14px 30px -8px rgba(0, 0, 0, 0.6)'
                                                : '0 14px 30px -8px rgba(145, 35, 166, 0.16)',
                                            '& .play-overlay': {
                                                opacity: 1
                                            }
                                        }
                                    }}
                                    onClick={() => setSelectedClip(clip)}
                                >
                                    {/* Thumbnail Container with Muted Gradient Default Background */}
                                    <Box
                                        sx={{
                                            position: 'relative',
                                            pt: '56.25%',
                                            background: theme.palette.mode === 'dark'
                                                ? theme.m3.gradients.mutedCardDark
                                                : theme.m3.gradients.mutedCardLight,
                                        }}
                                    >
                                        {getThumbSrc(clip.thumb) && (
                                            <CardMedia
                                                component="img"
                                                image={getThumbSrc(clip.thumb)}
                                                alt={clip.title}
                                                loading="lazy"
                                                sx={{
                                                    position: 'absolute',
                                                    top: 0,
                                                    left: 0,
                                                    width: '100%',
                                                    height: '100%',
                                                    objectFit: 'cover'
                                                }}
                                                onError={(e: React.SyntheticEvent<HTMLImageElement>) => {
                                                    e.currentTarget.style.display = 'none';
                                                }}
                                            />
                                        )}

                                        {/* Play Button Overlay */}
                                        <Box
                                            className="play-overlay"
                                            sx={{
                                                position: 'absolute',
                                                top: 0,
                                                left: 0,
                                                right: 0,
                                                bottom: 0,
                                                bgcolor: 'rgba(0,0,0,0.38)',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                opacity: 0,
                                                transition: 'opacity 0.2s ease-in-out'
                                            }}
                                        >
                                            <Box
                                                sx={{
                                                    width: 52,
                                                    height: 52,
                                                    borderRadius: '50%',
                                                    background: theme.m3.gradients.primary,
                                                    display: 'flex',
                                                    alignItems: 'center',
                                                    justifyContent: 'center',
                                                    color: 'white',
                                                    boxShadow: '0 8px 20px rgba(215, 25, 95, 0.45)'
                                                }}
                                            >
                                                <PlayArrowIcon fontSize="large" />
                                            </Box>
                                        </Box>

                                        {/* Part & Duration Badge */}
                                        <Chip
                                            icon={<TimerIcon sx={{ fontSize: '0.8rem !important', color: 'white !important' }} />}
                                            label={
                                                clip.part_index && clip.total_parts
                                                    ? `Pt. ${clip.part_index}/${clip.total_parts} · ${formatDuration(clip.duration)}`
                                                    : formatDuration(clip.duration)
                                            }
                                            size="small"
                                            sx={{
                                                position: 'absolute',
                                                bottom: 8,
                                                right: 8,
                                                bgcolor: 'rgba(0,0,0,0.82)',
                                                color: 'white',
                                                fontWeight: 600,
                                                fontSize: '0.7rem',
                                                height: 22,
                                                backdropFilter: 'blur(4px)'
                                            }}
                                        />

                                        {/* Gi / No-Gi Chip */}
                                        <Chip
                                            label={clip.gi_nogi}
                                            size="small"
                                            sx={{
                                                position: 'absolute',
                                                top: 8,
                                                left: 8,
                                                bgcolor:
                                                    clip.gi_nogi === 'Gi'
                                                        ? 'rgba(25, 118, 210, 0.92)'
                                                        : clip.gi_nogi === 'No-Gi'
                                                        ? 'rgba(156, 39, 176, 0.92)'
                                                        : 'rgba(46, 125, 50, 0.92)',
                                                color: 'white',
                                                fontWeight: 600,
                                                fontSize: '0.7rem',
                                                height: 22
                                            }}
                                        />

                                        {/* Top-Right Quick Markers & Favorite Button */}
                                        <Box
                                            sx={{
                                                position: 'absolute',
                                                top: 6,
                                                right: 6,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 0.5,
                                                bgcolor: 'rgba(0,0,0,0.5)',
                                                borderRadius: 10,
                                                px: 0.75,
                                                py: 0.25,
                                                backdropFilter: 'blur(4px)'
                                            }}
                                            onClick={(e) => e.stopPropagation()}
                                        >
                                            {isWatched && (
                                                <Tooltip title="You have watched this clip">
                                                    <VisibilityIcon sx={{ color: '#4caf50', fontSize: '1rem' }} />
                                                </Tooltip>
                                            )}
                                            {clipStatus && <MarkerIcons status={clipStatus} withShadow size="small" />}
                                            <Tooltip title={clipStatus?.favorite ? 'Remove from Favorites' : 'Add to Favorites'}>
                                                <IconButton
                                                    size="small"
                                                    onClick={() => handleStatusToggle('favorite', clip)}
                                                    sx={{
                                                        p: 0.25,
                                                        color: clipStatus?.favorite ? '#ff4081' : 'rgba(255,255,255,0.7)',
                                                        '&:hover': { color: '#ff4081' }
                                                    }}
                                                >
                                                    {clipStatus?.favorite ? <FavoriteIcon sx={{ fontSize: '1.05rem' }} /> : <FavoriteBorderIcon sx={{ fontSize: '1.05rem' }} />}
                                                </IconButton>
                                            </Tooltip>
                                        </Box>
                                    </Box>

                                    {/* Card Content */}
                                    <CardContent sx={{ flexGrow: 1, p: 2, display: 'flex', flexDirection: 'column' }}>
                                        {/* Series & Module Curriculum Breadcrumb */}
                                        <Typography
                                            variant="caption"
                                            color="primary"
                                            fontWeight={700}
                                            noWrap
                                            sx={{ display: 'block', mb: 0.5, fontSize: '0.7rem', letterSpacing: 0.2 }}
                                        >
                                            {clip.series} • {clip.module}
                                        </Typography>

                                        {/* Clean Title */}
                                        <Typography
                                            variant="subtitle1"
                                            component="h2"
                                            fontWeight={700}
                                            sx={{
                                                fontSize: '0.92rem',
                                                lineHeight: 1.3,
                                                mb: 0.75,
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden'
                                            }}
                                        >
                                            {clip.title}
                                        </Typography>

                                        {/* Instructor, Position & Action Badges */}
                                        <Stack direction="row" spacing={0.5} sx={{ mb: 1, flexWrap: 'wrap', gap: 0.5 }}>
                                            <Chip
                                                icon={<SchoolIcon sx={{ fontSize: '0.8rem !important' }} />}
                                                label={clip.instructor}
                                                size="small"
                                                variant="outlined"
                                                sx={{ fontSize: '0.68rem', height: 20 }}
                                            />
                                            <Chip
                                                label={clip.start_pos}
                                                size="small"
                                                color="default"
                                                sx={{ fontSize: '0.68rem', height: 20, fontWeight: 600 }}
                                            />
                                            <Chip
                                                label={clip.action}
                                                size="small"
                                                color="primary"
                                                variant="outlined"
                                                sx={{ fontSize: '0.68rem', height: 20 }}
                                            />
                                        </Stack>

                                        {/* Short Description */}
                                        <Typography
                                            variant="body2"
                                            color="text.secondary"
                                            sx={{
                                                fontSize: '0.78rem',
                                                lineHeight: 1.45,
                                                display: '-webkit-box',
                                                WebkitLineClamp: 2,
                                                WebkitBoxOrient: 'vertical',
                                                overflow: 'hidden',
                                                mb: 1.25
                                            }}
                                        >
                                            {clip.short_desc || clip.summary}
                                        </Typography>

                                        {/* Personal Notes Indicator on card if present */}
                                        {clipStatus?.notes && (
                                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 1 }}>
                                                <EditNoteIcon color="primary" sx={{ fontSize: '0.95rem' }} />
                                                <Typography variant="caption" color="primary" fontWeight={600} noWrap sx={{ fontStyle: 'italic', maxWidth: '90%' }}>
                                                    "{clipStatus.notes}"
                                                </Typography>
                                            </Box>
                                        )}

                                        {/* Specific Mechanic Tags */}
                                        {clip.tags && clip.tags.length > 0 && (
                                            <Stack direction="row" sx={{ mt: 'auto', pt: 0.5, flexWrap: 'wrap', gap: 0.5 }}>
                                                {clip.tags.slice(0, 3).map((tag) => (
                                                    <Chip
                                                        key={tag}
                                                        label={tag}
                                                        size="small"
                                                        onClick={(e) => {
                                                            e.stopPropagation();
                                                            setSelectedTag(tag);
                                                        }}
                                                        sx={{
                                                            fontSize: '0.65rem',
                                                            height: 19,
                                                            bgcolor: (th) => th.palette.action.hover,
                                                            '&:hover': { bgcolor: 'primary.main', color: 'white' }
                                                        }}
                                                    />
                                                ))}
                                            </Stack>
                                        )}
                                    </CardContent>
                                </Card>
                            </Grid>
                        );
                    })}
                </Grid>
            )}

            {/* Pagination Controls */}
            {!loading && totalPages > 1 && (
                <Box sx={{ mt: 5, display: 'flex', justifyContent: 'center' }}>
                    <Pagination
                        count={totalPages}
                        page={page}
                        onChange={handlePageChange}
                        color="primary"
                        size={isMobile ? 'medium' : 'large'}
                        showFirstButton
                        showLastButton
                    />
                </Box>
            )}

            {/* Video Player Modal with Full-Window View, Deep Technical Breakdown & Live Side-Transcript */}
            <Dialog
                open={Boolean(selectedClip)}
                onClose={() => setSelectedClip(null)}
                fullScreen={isFullWindow}
                maxWidth={isFullWindow ? false : (showSideTranscript ? 'xl' : 'lg')}
                fullWidth
                PaperProps={{
                    sx: {
                        borderRadius: isFullWindow ? 0 : 7,
                        overflow: 'hidden',
                        height: isFullWindow ? '100vh' : { xs: '96vh', md: '90vh' },
                        maxHeight: isFullWindow ? '100vh' : { xs: '96vh', md: '90vh' },
                        display: 'flex',
                        flexDirection: 'column',
                        m: isFullWindow ? 0 : { xs: 1, sm: 2 }
                    }
                }}
            >
                {selectedClip && (
                    <>
                        {/* Modal Header */}
                        <DialogTitle
                            sx={{
                                m: 0,
                                px: { xs: 2, sm: 3 },
                                py: 1.5,
                                flexShrink: 0,
                                display: 'flex',
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                borderBottom: 1,
                                borderColor: 'divider'
                            }}
                        >
                            <Box sx={{ mr: 2, overflow: 'hidden' }}>
                                <Typography variant="caption" color="primary" fontWeight={700} noWrap sx={{ display: 'block', letterSpacing: 0.3 }}>
                                    {selectedClip.series} › {selectedClip.module} › {selectedClip.volume}
                                    {selectedClip.part_index ? ` (Part ${selectedClip.part_index} of ${selectedClip.total_parts} · ${selectedClip.cut_start_str}–${selectedClip.cut_end_str})` : ''}
                                </Typography>
                                <Typography variant="h6" component="div" fontWeight={700} noWrap sx={{ lineHeight: 1.25 }}>
                                    {selectedClip.title}
                                </Typography>
                            </Box>

                            {/* Header Action Buttons */}
                            <Stack direction="row" spacing={0.75} alignItems="center" sx={{ flexShrink: 0 }}>
                                {/* Previous / Next Part Navigation */}
                                <Tooltip title={adjacentClips.prev ? `Previous: ${adjacentClips.prev.title}` : 'No previous clip'}>
                                    <span>
                                        <IconButton
                                            size="small"
                                            disabled={!adjacentClips.prev}
                                            onClick={() => adjacentClips.prev && setSelectedClip(adjacentClips.prev)}
                                        >
                                            <SkipPreviousIcon />
                                        </IconButton>
                                    </span>
                                </Tooltip>
                                <Tooltip title={adjacentClips.next ? `Next: ${adjacentClips.next.title}` : 'No next clip'}>
                                    <span>
                                        <IconButton
                                            size="small"
                                            disabled={!adjacentClips.next}
                                            onClick={() => adjacentClips.next && setSelectedClip(adjacentClips.next)}
                                        >
                                            <SkipNextIcon />
                                        </IconButton>
                                    </span>
                                </Tooltip>

                                {/* Toggle Side Transcript Button */}
                                <Button
                                    variant={showSideTranscript ? 'contained' : 'outlined'}
                                    color="primary"
                                    size="small"
                                    startIcon={<SubjectIcon />}
                                    onClick={() => setShowSideTranscript(!showSideTranscript)}
                                    sx={{ whiteSpace: 'nowrap' }}
                                >
                                    <Box component="span" sx={{ display: { xs: 'none', sm: 'inline' } }}>
                                        Transcript
                                    </Box>
                                </Button>

                                {/* Full Window Toggle */}
                                <Tooltip title={isFullWindow ? 'Exit Full Window' : 'Full Window'}>
                                    <IconButton
                                        onClick={() => setIsFullWindow(!isFullWindow)}
                                        color="inherit"
                                        size="small"
                                    >
                                        {isFullWindow ? <FullscreenExitIcon /> : <FullscreenIcon />}
                                    </IconButton>
                                </Tooltip>

                                {/* Close Button */}
                                <Tooltip title="Close">
                                    <IconButton
                                        aria-label="close"
                                        onClick={() => setSelectedClip(null)}
                                        size="small"
                                    >
                                        <CloseIcon />
                                    </IconButton>
                                </Tooltip>
                            </Stack>
                        </DialogTitle>

                        {/* Modal Body: Split Layout when Transcript is Enabled */}
                        <DialogContent
                            sx={{
                                p: 0,
                                flex: '1 1 0',
                                minHeight: 0,
                                overflow: 'hidden',
                                display: 'flex',
                                flexDirection: { xs: 'column', md: 'row' }
                            }}
                        >
                            {/* Left Column: Video Player & Deep Technical Breakdown */}
                            <Box
                                sx={{
                                    flex: showSideTranscript ? { xs: '1 1 55%', md: '1 1 62%' } : '1 1 100%',
                                    minWidth: 0,
                                    minHeight: 0,
                                    height: '100%',
                                    overflowY: 'auto',
                                    p: { xs: 1.5, sm: 2.5 },
                                    display: 'flex',
                                    flexDirection: 'column',
                                    borderRight: showSideTranscript ? { md: 1 } : 0,
                                    borderBottom: showSideTranscript ? { xs: 1, md: 0 } : 0,
                                    borderColor: 'divider'
                                }}
                            >
                                {/* Video Player */}
                                <Box
                                    sx={{
                                        width: '100%',
                                        bgcolor: 'black',
                                        borderRadius: 2,
                                        overflow: 'hidden',
                                        mb: 2,
                                        boxShadow: 3,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        flexShrink: 0,
                                        minHeight: useGoogleDriveMode && (!driveConnected || driveVideoLoading || driveVideoError) ? 240 : undefined,
                                        maxHeight: isFullWindow ? '68vh' : (showSideTranscript ? '46vh' : '56vh')
                                    }}
                                >
                                    {useGoogleDriveMode && !driveConnected ? (
                                        <Box sx={{ p: 4, textAlign: 'center', color: 'white', maxWidth: 420 }}>
                                            <CloudQueueIcon sx={{ fontSize: 48, color: 'primary.light', mb: 1.5 }} />
                                            <Typography variant="subtitle1" fontWeight={700} gutterBottom>
                                                Connect Google Drive to Stream
                                            </Typography>
                                            <Typography variant="body2" sx={{ color: 'grey.400', mb: 2.5 }}>
                                                Sign in with your Google account to stream this private clip directly from your Google Drive with live synchronized transcript.
                                            </Typography>
                                            {driveVideoError && (
                                                <Alert severity="warning" sx={{ mb: 2, textAlign: 'left' }}>
                                                    {driveVideoError}
                                                </Alert>
                                            )}
                                            <Button
                                                variant="contained"
                                                color="primary"
                                                startIcon={driveConnecting ? <CircularProgress size={16} color="inherit" /> : <CloudQueueIcon />}
                                                disabled={driveConnecting}
                                                onClick={handleConnectDrive}
                                            >
                                                {driveConnecting ? 'Connecting...' : 'Connect Google Drive'}
                                            </Button>
                                        </Box>
                                    ) : useGoogleDriveMode && driveIndexing ? (
                                        <Box sx={{ p: 4, width: '100%', maxWidth: 400, textAlign: 'center', color: 'white' }}>
                                            <CircularProgress size={36} sx={{ mb: 2 }} />
                                            <Typography variant="body2" fontWeight={600} sx={{ mb: 0.5 }}>
                                                Indexing your Google Drive library (one-time)...
                                            </Typography>
                                            <Typography variant="caption" sx={{ color: 'grey.400' }}>
                                                Found {driveIndexedCount.toLocaleString()} files so far
                                            </Typography>
                                        </Box>
                                    ) : useGoogleDriveMode && driveVideoLoading ? (
                                        <Box sx={{ p: 4, width: '100%', maxWidth: 380, textAlign: 'center', color: 'white' }}>
                                            <CircularProgress size={36} sx={{ mb: 2 }} />
                                            <Typography variant="body2" fontWeight={600} sx={{ mb: 1 }}>
                                                Loading clip from Google Drive... {driveVideoProgress}%
                                            </Typography>
                                            <LinearProgress
                                                variant={driveVideoProgress > 0 ? 'determinate' : 'indeterminate'}
                                                value={driveVideoProgress}
                                                sx={{ height: 6, borderRadius: 3 }}
                                            />
                                        </Box>
                                    ) : useGoogleDriveMode && driveVideoError ? (
                                        <Box sx={{ p: 3, textAlign: 'center', color: 'white', maxWidth: 460 }}>
                                            <Alert severity="error" sx={{ mb: 2, textAlign: 'left' }}>
                                                {driveVideoError}
                                            </Alert>
                                            <Button variant="outlined" color="inherit" onClick={handleConnectDrive}>
                                                Reconnect Google Drive
                                            </Button>
                                        </Box>
                                    ) : (
                                        <video
                                            ref={videoRef}
                                            key={useGoogleDriveMode ? (driveVideoUrl || selectedClip.id) : resolveMediaUrl(selectedClip.cdn_url)}
                                            controls
                                            autoPlay
                                            playsInline
                                            onTimeUpdate={handleTimeUpdate}
                                            poster={getThumbSrc(selectedClip.thumb)}
                                            style={{
                                                width: '100%',
                                                height: 'auto',
                                                maxHeight: isFullWindow ? '68vh' : (showSideTranscript ? '46vh' : '56vh'),
                                                objectFit: 'contain',
                                                display: 'block'
                                            }}
                                        >
                                            <source
                                                src={useGoogleDriveMode ? (driveVideoUrl || '') : resolveMediaUrl(selectedClip.cdn_url)}
                                                type="video/mp4"
                                            />
                                            {vttTrackUrl && (
                                                <track
                                                    label="English"
                                                    kind="subtitles"
                                                    srcLang="en"
                                                    src={vttTrackUrl}
                                                    default
                                                />
                                            )}
                                            Your browser does not support HTML5 video playback.
                                        </video>
                                    )}
                                </Box>

                                {/* Structured Taxonomy Badges */}
                                <Stack direction="row" spacing={0.75} sx={{ mb: 1.5, flexWrap: 'wrap', gap: 0.75 }}>
                                    <Chip icon={<SchoolIcon />} label={selectedClip.instructor} color="primary" size="small" />
                                    <Chip label={selectedClip.gi_nogi} color="secondary" size="small" />
                                    <Chip label={selectedClip.difficulty} size="small" variant="outlined" />
                                    <Chip icon={<AccountTreeIcon />} label={`Position: ${selectedClip.start_pos}`} size="small" />
                                    {selectedClip.sub_position && (
                                        <Chip label={`Config: ${selectedClip.sub_position}`} size="small" variant="outlined" />
                                    )}
                                    <Chip label={`System: ${selectedClip.family}`} size="small" variant="outlined" color="primary" />
                                    <Chip label={`Action: ${selectedClip.action}`} size="small" />
                                    {selectedClip.target && (
                                        <Chip label={`Target: ${selectedClip.target}`} size="small" variant="outlined" />
                                    )}
                                </Stack>

                                {/* Specific Mechanic & Concept Tags */}
                                {selectedClip.tags && selectedClip.tags.length > 0 && (
                                    <Stack direction="row" spacing={0.75} alignItems="center" sx={{ mb: 2, flexWrap: 'wrap', gap: 0.6 }}>
                                        <LocalOfferIcon sx={{ fontSize: 16, color: 'text.secondary' }} />
                                        {selectedClip.tags.map((tag) => (
                                            <Chip
                                                key={tag}
                                                label={tag}
                                                size="small"
                                                onClick={() => {
                                                    setSelectedTag(tag);
                                                    setSelectedClip(null);
                                                }}
                                                sx={{
                                                    fontSize: '0.72rem',
                                                    height: 22,
                                                    cursor: 'pointer',
                                                    bgcolor: (th) => th.palette.action.selected,
                                                    '&:hover': { bgcolor: 'primary.main', color: 'white' }
                                                }}
                                            />
                                        ))}
                                    </Stack>
                                )}

                                {/* User Progress & Study Section (Favorite, Learning, To Learn, Skill Level, Notes) */}
                                <Paper
                                    elevation={0}
                                    sx={{
                                        p: 2.5,
                                        mb: 2.5,
                                        borderRadius: 5,
                                        bgcolor: theme.m3.surfaces.surfaceContainer,
                                        border: `1px solid ${theme.m3.surfaces.outlineVariant}`
                                    }}
                                >
                                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5, flexWrap: 'wrap', gap: 1 }}>
                                        <Typography variant="subtitle2" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <BookmarkAddedIcon color="primary" fontSize="small" />
                                            My Study & Progress
                                        </Typography>

                                        {currentClipWatchInfo && (
                                            <Chip
                                                icon={<VisibilityIcon sx={{ fontSize: '0.85rem !important', color: '#4caf50 !important' }} />}
                                                label={`Watched ${formatRelativeTime(currentClipWatchInfo.watchedAt)}`}
                                                size="small"
                                                variant="outlined"
                                                sx={{ fontSize: '0.7rem', height: 22, borderColor: '#4caf50', color: 'text.secondary' }}
                                            />
                                        )}
                                    </Box>

                                    {/* Toggle buttons for Favorite, Currently Learning, To Learn */}
                                    <ToggleButtonGroup
                                        fullWidth
                                        size="small"
                                        sx={{
                                            mb: 2,
                                            '& .MuiToggleButton-root': {
                                                py: 0.8,
                                                px: 1.5,
                                                textTransform: 'none',
                                                fontWeight: 600,
                                                fontSize: '0.82rem',
                                                borderRadius: 1.5,
                                                border: '1px solid',
                                                borderColor: 'divider'
                                            }
                                        }}
                                    >
                                        <ToggleButton
                                            value="favorite"
                                            selected={!!currentClipStatus.favorite}
                                            onChange={() => handleStatusToggle('favorite')}
                                            sx={{
                                                '&.Mui-selected': {
                                                    bgcolor: '#D7195F',
                                                    color: 'white',
                                                    borderColor: '#D7195F',
                                                    '&:hover': { bgcolor: '#c21553' },
                                                    '& .MuiSvgIcon-root': { color: 'white' }
                                                }
                                            }}
                                        >
                                            <FavoriteIcon sx={{ mr: 0.75, fontSize: 18 }} />
                                            Favorite
                                            {currentClipStatus.favorite && <FlagIcon sx={{ ml: 'auto', fontSize: 16 }} />}
                                        </ToggleButton>

                                        <ToggleButton
                                            value="learning"
                                            selected={!!currentClipStatus.learning}
                                            onChange={() => handleStatusToggle('learning')}
                                            sx={{
                                                '&.Mui-selected': {
                                                    bgcolor: '#B21E84',
                                                    color: 'white',
                                                    borderColor: '#B21E84',
                                                    '&:hover': { bgcolor: '#9c1873' },
                                                    '& .MuiSvgIcon-root': { color: 'white' }
                                                }
                                            }}
                                        >
                                            <SchoolIcon sx={{ mr: 0.75, fontSize: 18 }} />
                                            Currently Learning
                                            {currentClipStatus.learning && <FlagIcon sx={{ ml: 'auto', fontSize: 16 }} />}
                                        </ToggleButton>

                                        <ToggleButton
                                            value="toLearn"
                                            selected={!!currentClipStatus.toLearn}
                                            onChange={() => handleStatusToggle('toLearn')}
                                            sx={{
                                                '&.Mui-selected': {
                                                    bgcolor: '#9123A6',
                                                    color: 'white',
                                                    borderColor: '#9123A6',
                                                    '&:hover': { bgcolor: '#7b1d8d' },
                                                    '& .MuiSvgIcon-root': { color: 'white' }
                                                }
                                            }}
                                        >
                                            <MenuBookIcon sx={{ mr: 0.75, fontSize: 18 }} />
                                            To Learn
                                            {currentClipStatus.toLearn && <FlagIcon sx={{ ml: 'auto', fontSize: 16 }} />}
                                        </ToggleButton>
                                    </ToggleButtonGroup>

                                    {/* Skill Level Mastery Rating */}
                                    <Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: 2, flexWrap: 'wrap', gap: 1 }}>
                                        <Typography variant="body2" fontWeight={600} color="text.secondary">
                                            My Skill Mastery:
                                        </Typography>
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                            <Rating
                                                name="clip-skill-level"
                                                value={currentClipStatus.skillLevel || 0}
                                                onChange={handleRatingChange}
                                                size="medium"
                                            />
                                            {currentClipStatus.skillLevel ? (
                                                <Typography variant="caption" color="primary" fontWeight={700}>
                                                    {currentClipStatus.skillLevel}/5 Stars
                                                </Typography>
                                            ) : (
                                                <Typography variant="caption" color="text.disabled">
                                                    Not rated yet
                                                </Typography>
                                            )}
                                        </Box>
                                    </Box>

                                    <Divider sx={{ mb: 1.5 }} />

                                    {/* Personal Notes */}
                                    <Box>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 0.75 }}>
                                            <Typography variant="body2" fontWeight={600} sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                                <EditNoteIcon fontSize="small" color="primary" />
                                                My Personal Notes
                                            </Typography>
                                            {isSavingNotes && <CircularProgress size={16} />}
                                        </Box>
                                        <TextField
                                            multiline
                                            rows={2.5}
                                            fullWidth
                                            size="small"
                                            placeholder="Add your personal notes, grip adjustments, training partner cues, or sparring takeaways for this clip..."
                                            value={clipNotes}
                                            onChange={(e) => setClipNotes(e.target.value)}
                                            onBlur={handleSaveNotes}
                                            sx={{
                                                '& .MuiOutlinedInput-root': {
                                                    bgcolor: (th) => th.palette.background.paper,
                                                    fontSize: '0.85rem'
                                                }
                                            }}
                                        />
                                        <Typography variant="caption" color="text.secondary" sx={{ mt: 0.5, display: 'block' }}>
                                            Notes are private to you and save automatically when you click outside.
                                        </Typography>
                                    </Box>
                                </Paper>

                                {/* Short Overview Callout */}
                                <Paper
                                    variant="outlined"
                                    sx={{
                                        p: 1.5,
                                        mb: 2,
                                        borderRadius: 1.5,
                                        borderLeft: 4,
                                        borderLeftColor: 'primary.main',
                                        bgcolor: (th) => th.palette.action.hover
                                    }}
                                >
                                    <Typography variant="caption" color="primary" fontWeight={700} sx={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
                                        Quick Summary
                                    </Typography>
                                    <Typography variant="body2" fontWeight={500} sx={{ mt: 0.25, lineHeight: 1.5 }}>
                                        {selectedClip.short_desc || selectedClip.summary}
                                    </Typography>
                                </Paper>

                                {/* Detailed Long Description */}
                                {activeLongDesc && (
                                    <Box sx={{ mb: 2 }}>
                                        <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                            <MenuBookIcon fontSize="small" color="primary" />
                                            Detailed Technical Breakdown
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                                            {activeLongDesc}
                                        </Typography>
                                    </Box>
                                )}

                                <Divider sx={{ my: 1.5 }} />

                                {/* Key Coaching Cues */}
                                {activeCues.length > 0 && (
                                    <Box sx={{ mb: 1 }}>
                                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                                            Step-by-Step Coaching Cues
                                        </Typography>
                                        <Stack spacing={0.75}>
                                            {activeCues.map((cue, idx) => (
                                                <Paper
                                                    key={idx}
                                                    variant="outlined"
                                                    sx={{
                                                        p: 1.25,
                                                        bgcolor: (th) => th.palette.action.hover,
                                                        display: 'flex',
                                                        alignItems: 'flex-start',
                                                        gap: 1
                                                    }}
                                                >
                                                    <Typography
                                                        variant="caption"
                                                        sx={{
                                                            background: theme.m3.gradients.primary,
                                                            color: 'white',
                                                            fontWeight: 700,
                                                            borderRadius: '50%',
                                                            width: 20,
                                                            height: 20,
                                                            display: 'flex',
                                                            alignItems: 'center',
                                                            justifyContent: 'center',
                                                            flexShrink: 0,
                                                            mt: 0.2
                                                        }}
                                                    >
                                                        {idx + 1}
                                                    </Typography>
                                                    <Typography variant="body2">{cue}</Typography>
                                                </Paper>
                                            ))}
                                        </Stack>
                                    </Box>
                                )}
                            </Box>

                            {/* Right Column: Live Synchronized Side Transcript */}
                            {showSideTranscript && (
                                <Box
                                    sx={{
                                        flex: { xs: '1 1 45%', md: '1 1 38%' },
                                        minWidth: { md: 320 },
                                        maxWidth: { md: 480 },
                                        minHeight: 0,
                                        height: '100%',
                                        display: 'flex',
                                        flexDirection: 'column',
                                        overflow: 'hidden',
                                        bgcolor: theme.m3.surfaces.surfaceContainer,
                                        borderTop: { xs: 1, md: 0 },
                                        borderColor: 'divider'
                                    }}
                                >
                                    {/* Transcript Header & Search */}
                                    <Box sx={{ p: 1.75, borderBottom: 1, borderColor: 'divider', flexShrink: 0 }}>
                                        <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.5 }}>
                                            <Typography variant="subtitle2" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                                                <SubjectIcon color="primary" fontSize="small" />
                                                Live Transcript
                                            </Typography>
                                            <Button
                                                size="small"
                                                variant={autoScroll ? 'contained' : 'outlined'}
                                                color={autoScroll ? 'primary' : 'inherit'}
                                                startIcon={<NavigationIcon sx={{ transform: 'rotate(90deg)', fontSize: '0.9rem !important' }} />}
                                                onClick={() => setAutoScroll(!autoScroll)}
                                                sx={{ fontSize: '0.7rem', py: 0.25, px: 1, height: 24 }}
                                            >
                                                Auto-scroll {autoScroll ? 'ON' : 'OFF'}
                                            </Button>
                                        </Box>

                                        <TextField
                                            fullWidth
                                            size="small"
                                            placeholder="Search in transcript..."
                                            value={transcriptSearch}
                                            onChange={(e) => setTranscriptSearch(e.target.value)}
                                            InputProps={{
                                                startAdornment: (
                                                    <InputAdornment position="start">
                                                        <SearchIcon fontSize="small" color="action" />
                                                    </InputAdornment>
                                                ),
                                                endAdornment: transcriptSearch ? (
                                                    <InputAdornment position="end">
                                                        <IconButton size="small" onClick={() => setTranscriptSearch('')}>
                                                            <ClearIcon fontSize="small" />
                                                        </IconButton>
                                                    </InputAdornment>
                                                ) : null
                                            }}
                                        />
                                    </Box>

                                    {/* Transcript Lines Scroll Container */}
                                    <Box
                                        ref={transcriptContainerRef}
                                        sx={{
                                            p: 1.5,
                                            flex: '1 1 0',
                                            minHeight: 0,
                                            overflowY: 'auto',
                                            overscrollBehavior: 'contain'
                                        }}
                                    >
                                        {loadingTranscript && (
                                            <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', py: 6 }}>
                                                <CircularProgress size={28} sx={{ mb: 1.5 }} />
                                                <Typography variant="caption" color="text.secondary">
                                                    Loading synchronized transcript...
                                                </Typography>
                                            </Box>
                                        )}

                                        {!loadingTranscript && transcriptSegments.length === 0 && (
                                            <Box sx={{ py: 6, textAlign: 'center' }}>
                                                <Typography variant="body2" color="text.secondary">
                                                    No transcript available for this clip.
                                                </Typography>
                                            </Box>
                                        )}

                                        {!loadingTranscript && filteredTranscriptSegments.length > 0 && (
                                            <Stack spacing={1}>
                                                {filteredTranscriptSegments.map(([start, end, text], idx) => {
                                                    const isActive =
                                                        currentTime >= start && currentTime <= end + 0.3;

                                                    return (
                                                        <Paper
                                                            key={idx}
                                                            ref={isActive ? activeSegmentRef : null}
                                                            onClick={() => handleSeekToSegment(start)}
                                                            elevation={isActive ? 2 : 0}
                                                            sx={{
                                                                p: 1.25,
                                                                cursor: 'pointer',
                                                                borderRadius: 1.5,
                                                                border: 1,
                                                                borderColor: isActive ? 'primary.main' : 'divider',
                                                                bgcolor: isActive
                                                                    ? (th) =>
                                                                          th.palette.mode === 'dark'
                                                                              ? 'rgba(156, 39, 176, 0.22)'
                                                                              : 'rgba(156, 39, 176, 0.08)'
                                                                    : 'background.paper',
                                                                transition: 'all 0.15s ease-in-out',
                                                                '&:hover': {
                                                                    borderColor: 'primary.light',
                                                                    bgcolor: (th) =>
                                                                        th.palette.mode === 'dark'
                                                                            ? 'rgba(255, 255, 255, 0.06)'
                                                                            : 'rgba(0, 0, 0, 0.04)'
                                                                }
                                                            }}
                                                        >
                                                            <Box sx={{ display: 'flex', alignItems: 'baseline', gap: 1 }}>
                                                                <Chip
                                                                    label={formatTimestamp(start)}
                                                                    size="small"
                                                                    color={isActive ? 'primary' : 'default'}
                                                                    variant={isActive ? 'filled' : 'outlined'}
                                                                    sx={{
                                                                        fontFamily: 'monospace',
                                                                        fontSize: '0.7rem',
                                                                        height: 20,
                                                                        fontWeight: 600,
                                                                        cursor: 'pointer'
                                                                    }}
                                                                />
                                                                <Typography
                                                                    variant="body2"
                                                                    sx={{
                                                                        color: isActive ? 'text.primary' : 'text.secondary',
                                                                        fontWeight: isActive ? 600 : 400,
                                                                        lineHeight: 1.5
                                                                    }}
                                                                >
                                                                    {text}
                                                                </Typography>
                                                            </Box>
                                                        </Paper>
                                                    );
                                                })}
                                            </Stack>
                                        )}
                                    </Box>
                                </Box>
                            )}
                        </DialogContent>
                    </>
                )}
            </Dialog>

            {/* Watch Activity Log Dialog */}
            <Dialog
                open={activityLogOpen}
                onClose={() => setActivityLogOpen(false)}
                maxWidth="md"
                fullWidth
                PaperProps={{
                    sx: { borderRadius: 3, maxHeight: '85vh' }
                }}
            >
                <DialogTitle
                    sx={{
                        m: 0,
                        p: 2.5,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        borderBottom: 1,
                        borderColor: 'divider'
                    }}
                >
                    <Box>
                        <Typography variant="h6" fontWeight={700} sx={{ display: 'flex', alignItems: 'center', gap: 1 }}>
                            <HistoryIcon color="primary" />
                            Library Watch Activity Log
                        </Typography>
                        <Typography variant="caption" color="text.secondary">
                            {profile?.libraryHistory?.length
                                ? `You have opened and watched ${profile.libraryHistory.length} instructional clips.`
                                : 'No clips watched yet.'}
                        </Typography>
                    </Box>
                    <IconButton size="small" onClick={() => setActivityLogOpen(false)}>
                        <CloseIcon />
                    </IconButton>
                </DialogTitle>

                <DialogContent sx={{ p: 2.5 }}>
                    {/* Search inside history */}
                    {profile?.libraryHistory && profile.libraryHistory.length > 0 && (
                        <TextField
                            fullWidth
                            size="small"
                            placeholder="Filter watched clips by title, series, or instructor..."
                            value={activitySearch}
                            onChange={(e) => setActivitySearch(e.target.value)}
                            sx={{ mb: 2 }}
                            InputProps={{
                                startAdornment: (
                                    <InputAdornment position="start">
                                        <SearchIcon fontSize="small" color="action" />
                                    </InputAdornment>
                                ),
                                endAdornment: activitySearch ? (
                                    <InputAdornment position="end">
                                        <IconButton size="small" onClick={() => setActivitySearch('')}>
                                            <ClearIcon fontSize="small" />
                                        </IconButton>
                                    </InputAdornment>
                                ) : null
                            }}
                        />
                    )}

                    {(!profile?.libraryHistory || profile.libraryHistory.length === 0) && (
                        <Box sx={{ py: 6, textAlign: 'center' }}>
                            <HistoryIcon sx={{ fontSize: 56, color: 'text.disabled', mb: 1.5 }} />
                            <Typography variant="subtitle1" fontWeight={600} gutterBottom>
                                No Watch Activity Recorded Yet
                            </Typography>
                            <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 420, mx: 'auto' }}>
                                Whenever you open and watch any technique clip in the library, it will automatically appear here with timestamps so you can easily review your study path.
                            </Typography>
                        </Box>
                    )}

                    {filteredActivityLog.length > 0 && (
                        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                            {filteredActivityLog.map((activity: LibraryWatchActivity) => {
                                const matchingClip = clipById.get(activity.clipId);

                                return (
                                    <Paper
                                        key={activity.id}
                                        variant="outlined"
                                        sx={{
                                            p: 1.5,
                                            borderRadius: 2,
                                            display: 'flex',
                                            alignItems: 'center',
                                            justifyContent: 'space-between',
                                            transition: 'all 0.15s ease-in-out',
                                            '&:hover': {
                                                bgcolor: 'action.hover',
                                                borderColor: 'primary.light'
                                            }
                                        }}
                                    >
                                        <Box
                                            sx={{ display: 'flex', alignItems: 'center', gap: 2, flexGrow: 1, minWidth: 0, cursor: 'pointer' }}
                                            onClick={() => {
                                                if (matchingClip) {
                                                    setSelectedClip(matchingClip);
                                                    setActivityLogOpen(false);
                                                }
                                            }}
                                        >
                                            <Avatar
                                                variant="rounded"
                                                src={getThumbSrc(activity.thumb)}
                                                sx={{ width: 72, height: 48, bgcolor: 'black', flexShrink: 0 }}
                                            >
                                                <PlayArrowIcon />
                                            </Avatar>
                                            <Box sx={{ minWidth: 0, overflow: 'hidden' }}>
                                                <Typography variant="subtitle2" fontWeight={700} noWrap sx={{ lineHeight: 1.3 }}>
                                                    {activity.title}
                                                </Typography>
                                                <Typography variant="caption" color="text.secondary" noWrap sx={{ display: 'block' }}>
                                                    {activity.series} • {activity.instructor}
                                                </Typography>
                                                <Typography variant="caption" color="primary" sx={{ fontWeight: 600 }}>
                                                    Watched {formatRelativeTime(activity.watchedAt)}
                                                </Typography>
                                            </Box>
                                        </Box>

                                        <Stack direction="row" spacing={1} sx={{ ml: 2, flexShrink: 0 }}>
                                            <Button
                                                size="small"
                                                variant="outlined"
                                                color="primary"
                                                startIcon={<PlayArrowIcon />}
                                                onClick={() => {
                                                    if (matchingClip) {
                                                        setSelectedClip(matchingClip);
                                                        setActivityLogOpen(false);
                                                    }
                                                }}
                                                sx={{ textTransform: 'none', fontWeight: 600 }}
                                            >
                                                Watch
                                            </Button>
                                            <Tooltip title="Remove from watch history">
                                                <IconButton
                                                    size="small"
                                                    color="default"
                                                    onClick={() => handleRemoveHistoryItem(activity.clipId)}
                                                >
                                                    <DeleteOutlineIcon fontSize="small" />
                                                </IconButton>
                                            </Tooltip>
                                        </Stack>
                                    </Paper>
                                );
                            })}
                        </List>
                    )}
                </DialogContent>

                {profile?.libraryHistory && profile.libraryHistory.length > 0 && (
                    <DialogActions sx={{ px: 3, py: 2, borderTop: 1, borderColor: 'divider', justifyContent: 'space-between' }}>
                        <Button
                            color="error"
                            size="small"
                            startIcon={<DeleteOutlineIcon />}
                            disabled={isClearingHistory}
                            onClick={handleClearHistory}
                        >
                            {isClearingHistory ? 'Clearing...' : 'Clear All History'}
                        </Button>
                        <Button variant="contained" onClick={() => setActivityLogOpen(false)}>
                            Done
                        </Button>
                    </DialogActions>
                )}
            </Dialog>
        </Container>
    );
}
