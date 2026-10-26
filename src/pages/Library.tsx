import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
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
    IconButton,
    CircularProgress,
    Alert,
    Button,
    Stack,
    Paper,
    Tooltip,
    Badge,
    Divider,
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
    AccountTree as AccountTreeIcon
} from '@mui/icons-material';
import type { LibraryClip } from '../types';

type TranscriptSegment = [number, number, string]; // [startSec, endSec, text]

const ITEMS_PER_PAGE = 24;

export default function Library() {
    const theme = useTheme();
    const isMobile = useMediaQuery(theme.breakpoints.down('sm'));

    const [clips, setClips] = useState<LibraryClip[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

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
    const [sortBy, setSortBy] = useState<'curriculum' | 'title' | 'duration-asc' | 'duration-desc'>('curriculum');
    const [page, setPage] = useState(1);

    // Video Player & Modal States
    const [selectedClip, setSelectedClip] = useState<LibraryClip | null>(null);
    const [isFullWindow, setIsFullWindow] = useState(false);
    const [showSideTranscript, setShowSideTranscript] = useState(true);

    // Live Transcript States
    const [transcriptSegments, setTranscriptSegments] = useState<TranscriptSegment[]>([]);
    const [loadingTranscript, setLoadingTranscript] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [autoScroll, setAutoScroll] = useState(true);
    const [transcriptSearch, setTranscriptSearch] = useState('');

    const videoRef = useRef<HTMLVideoElement | null>(null);
    const transcriptsCache = useRef<Record<string, TranscriptSegment[]> | null>(null);
    const transcriptContainerRef = useRef<HTMLDivElement | null>(null);
    const activeSegmentRef = useRef<HTMLDivElement | null>(null);
    const listTopRef = useRef<HTMLDivElement>(null);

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
            } catch (err: any) {
                if (isMounted) {
                    setError(err.message || 'Error loading library data');
                    setLoading(false);
                }
            }
        }
        loadCatalog();
        return () => {
            isMounted = false;
        };
    }, []);

    // Load Timestamped Transcript on Demand
    useEffect(() => {
        if (!selectedClip) {
            setTranscriptSegments([]);
            setCurrentTime(0);
            return;
        }

        let isMounted = true;
        async function fetchTranscript() {
            if (!selectedClip) return;

            if (transcriptsCache.current && transcriptsCache.current[selectedClip.id]) {
                setTranscriptSegments(transcriptsCache.current[selectedClip.id]);
                return;
            }

            try {
                setLoadingTranscript(true);
                const baseUrl = import.meta.env.BASE_URL.endsWith('/')
                    ? import.meta.env.BASE_URL
                    : `${import.meta.env.BASE_URL}/`;
                if (!transcriptsCache.current) {
                    const res = await fetch(`${baseUrl}data/library_transcripts.json`);
                    if (res.ok) {
                        transcriptsCache.current = await res.json();
                    }
                }
                if (isMounted && transcriptsCache.current) {
                    const segs = transcriptsCache.current[selectedClip.id] || [];
                    setTranscriptSegments(segs);
                }
            } catch {
                if (isMounted) {
                    setTranscriptSegments([]);
                }
            } finally {
                if (isMounted) {
                    setLoadingTranscript(false);
                }
            }
        }

        fetchTranscript();
        return () => {
            isMounted = false;
        };
    }, [selectedClip]);

    // Generate WebVTT track for native video subtitles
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
        sortBy
    ]);

    // Filter & Sort Logic
    const filteredClips = useMemo(() => {
        const query = searchQuery.trim().toLowerCase();

        return clips
            .filter((clip) => {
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

                if (query) {
                    const matchTitle = clip.title.toLowerCase().includes(query);
                    const matchShort = (clip.short_desc || clip.summary || '').toLowerCase().includes(query);
                    const matchLong = (clip.long_desc || '').toLowerCase().includes(query);
                    const matchSeries = (clip.series || '').toLowerCase().includes(query);
                    const matchModule = (clip.module || '').toLowerCase().includes(query);
                    const matchVolume = (clip.volume || '').toLowerCase().includes(query);
                    const matchFamily = clip.family.toLowerCase().includes(query);
                    const matchSubPos = (clip.sub_position || '').toLowerCase().includes(query);
                    const matchInstructor = clip.instructor.toLowerCase().includes(query);
                    const matchTags = clip.tags ? clip.tags.some((t) => t.toLowerCase().includes(query)) : false;
                    const matchCues = clip.cues.some((cue) => cue.toLowerCase().includes(query));

                    if (
                        !matchTitle &&
                        !matchShort &&
                        !matchLong &&
                        !matchSeries &&
                        !matchModule &&
                        !matchVolume &&
                        !matchFamily &&
                        !matchSubPos &&
                        !matchInstructor &&
                        !matchTags &&
                        !matchCues
                    ) {
                        return false;
                    }
                }

                return true;
            })
            .sort((a, b) => {
                if (sortBy === 'duration-asc') return (a.duration || 180) - (b.duration || 180);
                if (sortBy === 'duration-desc') return (b.duration || 180) - (a.duration || 180);
                if (sortBy === 'title') return a.title.localeCompare(b.title);
                return 0; // 'curriculum' order is already pre-sorted in JSON
            });
    }, [
        clips,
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
        sortBy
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
        sortBy
    ]);

    const totalPages = Math.ceil(filteredClips.length / ITEMS_PER_PAGE);
    const paginatedClips = useMemo(() => {
        const start = (page - 1) * ITEMS_PER_PAGE;
        return filteredClips.slice(start, start + ITEMS_PER_PAGE);
    }, [filteredClips, page]);

    // Find Previous & Next clips in the current filtered list (or same volume) for seamless study
    const adjacentClips = useMemo(() => {
        if (!selectedClip) return { prev: null, next: null };
        const idx = filteredClips.findIndex((c) => c.id === selectedClip.id);
        if (idx === -1) return { prev: null, next: null };
        return {
            prev: idx > 0 ? filteredClips[idx - 1] : null,
            next: idx < filteredClips.length - 1 ? filteredClips[idx + 1] : null
        };
    }, [selectedClip, filteredClips]);

    const handlePageChange = (_: any, value: number) => {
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
        return transcriptSegments.filter(([_, __, text]) => text.toLowerCase().includes(q));
    }, [transcriptSegments, transcriptSearch]);

    return (
        <Container maxWidth="xl" sx={{ py: 3 }} ref={listTopRef}>
            {/* Header */}
            <Box sx={{ mb: 3 }}>
                <Typography variant="h4" component="h1" fontWeight={700} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                    <FitnessCenterIcon color="primary" fontSize="large" />
                    BJJ Technique & Curriculum Library
                </Typography>
                <Typography variant="body1" color="text.secondary">
                    Explore {clips.length > 0 ? `${clips.length.toLocaleString()} deeply structured instructional clips` : 'structured technique clips'} across 11 complete series by John Danaher, Gordon Ryan, Neil Melanson, Din Thomas, and Royce Gracie.
                </Typography>
            </Box>

            {/* Error Display */}
            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            {/* Search Bar - Clean Default View */}
            <Paper elevation={1} sx={{ p: 2, mb: 3, borderRadius: 2 }}>
                <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                    <TextField
                        fullWidth
                        size="medium"
                        placeholder="Search by technique, series, module, sub-position, mechanic tag, or spoken cue..."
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
                            variant={filtersExpanded ? 'contained' : 'outlined'}
                            color={filtersExpanded ? 'primary' : 'inherit'}
                            startIcon={<FilterListIcon />}
                            onClick={() => setFiltersExpanded(!filtersExpanded)}
                            sx={{ minWidth: { xs: 44, sm: 115 }, height: 44, whiteSpace: 'nowrap' }}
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
                                    onChange={(e) => setSortBy(e.target.value as any)}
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
                    {paginatedClips.map((clip) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4, lg: 3 }} key={clip.id}>
                            <Card
                                sx={{
                                    height: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    borderRadius: 2,
                                    transition: 'transform 0.18s ease-in-out, box-shadow 0.18s ease-in-out',
                                    cursor: 'pointer',
                                    overflow: 'hidden',
                                    '&:hover': {
                                        transform: 'translateY(-4px)',
                                        boxShadow: 6,
                                        '& .play-overlay': {
                                            opacity: 1
                                        }
                                    }
                                }}
                                onClick={() => setSelectedClip(clip)}
                            >
                                {/* Thumbnail Container */}
                                <Box sx={{ position: 'relative', pt: '56.25%', bgcolor: 'black' }}>
                                    <CardMedia
                                        component="img"
                                        image={clip.thumb || `${import.meta.env.BASE_URL}logo.webp`}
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
                                        onError={(e: any) => {
                                            e.currentTarget.src = `${import.meta.env.BASE_URL}logo.webp`;
                                        }}
                                    />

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
                                                width: 48,
                                                height: 48,
                                                borderRadius: '50%',
                                                bgcolor: 'primary.main',
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                color: 'white',
                                                boxShadow: 3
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
                                            WebkitLineClamp: 3,
                                            WebkitBoxOrient: 'vertical',
                                            overflow: 'hidden',
                                            mb: 1.25
                                        }}
                                    >
                                        {clip.short_desc || clip.summary}
                                    </Typography>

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
                    ))}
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
                        borderRadius: isFullWindow ? 0 : 3,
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
                                        maxHeight: isFullWindow ? '68vh' : (showSideTranscript ? '46vh' : '56vh')
                                    }}
                                >
                                    <video
                                        ref={videoRef}
                                        key={selectedClip.cdn_url}
                                        controls
                                        autoPlay
                                        playsInline
                                        onTimeUpdate={handleTimeUpdate}
                                        poster={selectedClip.thumb}
                                        style={{
                                            width: '100%',
                                            height: 'auto',
                                            maxHeight: isFullWindow ? '68vh' : (showSideTranscript ? '46vh' : '56vh'),
                                            objectFit: 'contain',
                                            display: 'block'
                                        }}
                                    >
                                        <source src={selectedClip.cdn_url} type="video/mp4" />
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
                                {selectedClip.long_desc && (
                                    <Box sx={{ mb: 2 }}>
                                        <Typography variant="subtitle2" fontWeight={700} gutterBottom sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                                            <MenuBookIcon fontSize="small" color="primary" />
                                            Detailed Technical Breakdown
                                        </Typography>
                                        <Typography variant="body2" color="text.secondary" sx={{ lineHeight: 1.65 }}>
                                            {selectedClip.long_desc}
                                        </Typography>
                                    </Box>
                                )}

                                <Divider sx={{ my: 1.5 }} />

                                {/* Key Coaching Cues */}
                                {selectedClip.cues && selectedClip.cues.length > 0 && (
                                    <Box sx={{ mb: 1 }}>
                                        <Typography variant="subtitle2" fontWeight={700} gutterBottom>
                                            Step-by-Step Coaching Cues
                                        </Typography>
                                        <Stack spacing={0.75}>
                                            {selectedClip.cues.map((cue, idx) => (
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
                                                            bgcolor: 'primary.main',
                                                            color: 'white',
                                                            borderRadius: '50%',
                                                            width: 18,
                                                            height: 18,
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
                                        bgcolor: (th) => (th.palette.mode === 'dark' ? 'background.default' : '#fafafa'),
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
        </Container>
    );
}
