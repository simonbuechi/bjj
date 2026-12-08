import { useState, useEffect } from 'react';
import { useParams, Link as RouterLink } from 'react-router-dom';
import {
    Typography,
    Box,
    CircularProgress,
    Container,
    Chip,
    Grid,
    Paper,
    Divider,
    Button,
    ToggleButton,
    ToggleButtonGroup,
    List,
    ListItem,
    ListItemText,
    ListItemIcon,
    Rating,
    TextField,
    useTheme,
} from '@mui/material';
import {
    FavoriteRounded,
    MenuBookRounded,
    SchoolRounded,
    EventNoteRounded,
    ArrowBackRounded,
    EditNoteRounded,
    FlagRounded,
    EditRounded,
    OpenInNewRounded,
} from '@mui/icons-material';
import { getTechniqueById, getUserProfile, updateUserProfile, getJournalEntries } from '../services/db';
import type { Technique, UserProfile, MarkedStatus, JournalEntry } from '../types';
import { useAuth } from '../context/AuthContext';
import { updateMarkedStatusMap } from '../utils/markedStatus';

const getSafeExternalUrl = (raw: string): string | null => {
    try {
        const parsed = new URL(raw);
        if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
            return parsed.href;
        }
        return null;
    } catch {
        return null;
    }
};

const TechniqueDetails = () => {
    const theme = useTheme();
    const { id } = useParams<{ id: string }>();
    const { currentUser } = useAuth();

    const [technique, setTechnique] = useState<Technique | null>(null);
    const [connected, setConnected] = useState<Technique[]>([]);
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [sessions, setSessions] = useState<JournalEntry[]>([]);
    const [notes, setNotes] = useState('');
    const [isSavingNotes, setIsSavingNotes] = useState(false);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchData = async () => {
            if (!id) return;
            try {
                setLoading(true);
                const techData = await getTechniqueById(id);
                if (!techData) {
                    setError('Technique not found');
                    return;
                }
                setTechnique(techData);

                if (techData.connectedTechniques && techData.connectedTechniques.length > 0) {
                    const connectedPromises = techData.connectedTechniques.map((cid) => getTechniqueById(cid));
                    const connectedResults = await Promise.all(connectedPromises);
                    setConnected(connectedResults.filter((t): t is Technique => t !== null));
                }

                if (currentUser) {
                    const userProf = await getUserProfile(currentUser.uid);
                    setProfile(userProf);

                    const allEntries = await getJournalEntries(currentUser.uid);
                    const techniqueSessions = allEntries.filter(
                        (entry) => entry.techniqueIds && entry.techniqueIds.includes(id)
                    );
                    setSessions(techniqueSessions);
                }
            } catch (err) {
                console.error(err);
                setError('Failed to load technique details');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [id, currentUser]);

    useEffect(() => {
        if (profile && id) {
            setNotes(profile.markedTechniques?.[id]?.notes || '');
        }
    }, [id, profile]);

    const handleStatusToggle = async (key: keyof Omit<MarkedStatus, 'skillLevel'>) => {
        if (!currentUser || !id || !profile) return;

        try {
            const currentValue = profile.markedTechniques?.[id]?.[key];
            const updatedMarked = updateMarkedStatusMap(profile.markedTechniques, id, { [key]: !currentValue });

            setProfile({ ...profile, markedTechniques: updatedMarked });
            await updateUserProfile(currentUser.uid, { markedTechniques: updatedMarked });
        } catch (err) {
            console.error('Failed to update status', err);
        }
    };

    const handleRatingChange = async (_event: React.SyntheticEvent, newValue: number | null) => {
        if (!currentUser || !id || !profile) return;

        try {
            const updatedMarked = updateMarkedStatusMap(profile.markedTechniques, id, {
                skillLevel: newValue === null ? undefined : newValue,
            });

            setProfile({ ...profile, markedTechniques: updatedMarked });
            await updateUserProfile(currentUser.uid, { markedTechniques: updatedMarked });
        } catch (err) {
            console.error('Failed to update rating', err);
        }
    };

    const handleSaveNotes = async () => {
        if (!currentUser || !id || !profile) return;
        const currentNotes = profile.markedTechniques?.[id]?.notes || '';
        if (notes === currentNotes) return;

        try {
            setIsSavingNotes(true);
            const updatedMarked = updateMarkedStatusMap(profile.markedTechniques, id, { notes });
            setProfile({ ...profile, markedTechniques: updatedMarked });
            await updateUserProfile(currentUser.uid, { markedTechniques: updatedMarked });
        } catch (err) {
            console.error('Failed to save notes', err);
        } finally {
            setIsSavingNotes(false);
        }
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
                <CircularProgress />
            </Box>
        );
    }

    if (error || !technique) {
        return (
            <Container maxWidth="lg">
                <Typography color="error" mt={4}>
                    {error || 'Not found'}
                </Typography>
            </Container>
        );
    }

    const currentStatus = profile?.markedTechniques?.[technique.id] || {};

    return (
        <Container maxWidth="lg">
            {/* Top Bar */}
            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 2.5 }}>
                <Button
                    component={RouterLink}
                    to="/techniques"
                    startIcon={<ArrowBackRounded />}
                    color="inherit"
                    sx={{ color: 'text.secondary', pl: 1.5 }}
                >
                    Back to Techniques
                </Button>
                {currentUser && (
                    <Button
                        component={RouterLink}
                        to={`/techniques/${technique.id}/edit`}
                        variant="outlined"
                        color="primary"
                        size="small"
                        startIcon={<EditRounded fontSize="small" />}
                    >
                        Edit Technique
                    </Button>
                )}
            </Box>

            <Grid container spacing={3}>
                {/* Main Content Column */}
                <Grid size={{ xs: 12, md: 8 }}>
                    <Paper
                        elevation={0}
                        sx={{
                            p: { xs: 2.5, sm: 4 },
                            borderRadius: 6,
                            bgcolor: theme.m3.surfaces.surfaceContainerLow,
                            border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                        }}
                    >
                        <Box sx={{ mb: 3 }}>
                            <Chip
                                label={technique.type}
                                color="primary"
                                variant="outlined"
                                sx={{ mb: 1.5 }}
                            />
                            <Typography variant="h1" sx={{ fontSize: { xs: '1.45rem', sm: '1.7rem' } }}>
                                {technique.name}
                            </Typography>
                        </Box>

                        <Divider sx={{ mb: 3 }} />

                        <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
                            Description
                        </Typography>
                        <Typography variant="body1" color="text.secondary" sx={{ whiteSpace: 'pre-line', lineHeight: 1.8 }}>
                            {technique.description}
                        </Typography>

                        {technique.videos && technique.videos.length > 0 && (
                            <Box mt={4}>
                                <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
                                    Videos
                                </Typography>
                                <Divider sx={{ mb: 2.5 }} />
                                <Grid container spacing={2}>
                                    {technique.videos.map((vid, index) => {
                                        const isYoutube = vid.includes('youtube.com/watch') || vid.includes('youtu.be/');
                                        if (isYoutube) {
                                            const videoId = vid.includes('youtube.com')
                                                ? new URL(vid).searchParams.get('v')
                                                : vid.split('youtu.be/')[1]?.split('?')[0];

                                            return (
                                                <Grid size={{ xs: 12, sm: 6 }} key={index}>
                                                    <Box
                                                        sx={{
                                                            position: 'relative',
                                                            paddingTop: '56.25%',
                                                            width: '100%',
                                                            borderRadius: 4,
                                                            overflow: 'hidden',
                                                            border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                                                        }}
                                                    >
                                                        <iframe
                                                            style={{ position: 'absolute', top: 0, left: 0, width: '100%', height: '100%', border: 0 }}
                                                            src={`https://www.youtube.com/embed/${videoId}`}
                                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                            allowFullScreen
                                                            title={`Video ${index + 1}`}
                                                        />
                                                    </Box>
                                                </Grid>
                                            );
                                        }
                                        const safeVidUrl = getSafeExternalUrl(vid);
                                        if (!safeVidUrl) return null;
                                        return (
                                            <Grid size={{ xs: 12 }} key={index}>
                                                <Button
                                                    href={safeVidUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    variant="outlined"
                                                    endIcon={<OpenInNewRounded fontSize="small" />}
                                                    sx={{ justifyContent: 'space-between' }}
                                                    fullWidth
                                                >
                                                    <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {safeVidUrl}
                                                    </Box>
                                                </Button>
                                            </Grid>
                                        );
                                    })}
                                </Grid>
                            </Box>
                        )}

                        {technique.resources && technique.resources.length > 0 && (
                            <Box mt={4}>
                                <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
                                    Resources
                                </Typography>
                                <Divider sx={{ mb: 2 }} />
                                <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
                                    {technique.resources.map((res, index) => {
                                        const safeResUrl = getSafeExternalUrl(res);
                                        if (!safeResUrl) return null;
                                        return (
                                            <ListItem key={index} disablePadding>
                                                <Button
                                                    href={safeResUrl}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    variant="text"
                                                    endIcon={<OpenInNewRounded fontSize="small" />}
                                                    sx={{ justifyContent: 'space-between', textAlign: 'left' }}
                                                    fullWidth
                                                >
                                                    <Box component="span" sx={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                                                        {safeResUrl}
                                                    </Box>
                                                </Button>
                                            </ListItem>
                                        );
                                    })}
                                </List>
                            </Box>
                        )}

                        {connected.length > 0 && (
                            <Box mt={4.5}>
                                <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
                                    Connected Techniques
                                </Typography>
                                <Divider sx={{ mb: 2.5 }} />
                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.25 }}>
                                    {connected.map((tech) => (
                                        <Paper
                                            key={tech.id}
                                            component={RouterLink}
                                            to={`/techniques/${tech.id}`}
                                            elevation={0}
                                            sx={{
                                                px: 2,
                                                py: 1,
                                                display: 'flex',
                                                alignItems: 'center',
                                                gap: 1.25,
                                                textDecoration: 'none',
                                                color: 'inherit',
                                                borderRadius: 9999,
                                                bgcolor: theme.m3.surfaces.surfaceContainer,
                                                border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                                                transition: `all ${theme.m3.motion.expressiveFast}`,
                                                '&:hover': {
                                                    borderColor: 'primary.main',
                                                    bgcolor: theme.m3.surfaces.surfaceContainerHigh,
                                                    transform: 'translateY(-1px)',
                                                },
                                            }}
                                        >
                                            <Typography variant="body2" fontWeight={600}>
                                                {tech.name}
                                            </Typography>
                                            <Chip
                                                label={tech.type}
                                                size="small"
                                                variant="outlined"
                                                color="primary"
                                                sx={{ pointerEvents: 'none' }}
                                            />
                                        </Paper>
                                    ))}
                                </Box>
                            </Box>
                        )}
                    </Paper>
                </Grid>

                {/* Right Sticky Progress Sidebar */}
                <Grid size={{ xs: 12, md: 4 }}>
                    <Box sx={{ position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                        <Paper
                            elevation={0}
                            sx={{
                                p: 3,
                                borderRadius: 6,
                                bgcolor: theme.m3.surfaces.surfaceContainerLow,
                                border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                            }}
                        >
                            <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
                                My Progress
                            </Typography>
                            <Divider sx={{ mb: 2.5 }} />

                            {!currentUser ? (
                                <Box>
                                    <Typography variant="body2" color="text.secondary" mb={2}>
                                        Log in to mark this technique and track your progress.
                                    </Typography>
                                    <Button variant="contained" fullWidth component={RouterLink} to="/login">
                                        Log In
                                    </Button>
                                </Box>
                            ) : (
                                <Box display="flex" flexDirection="column" gap={2.5}>
                                    <ToggleButtonGroup
                                        orientation="vertical"
                                        fullWidth
                                        sx={{
                                            borderRadius: 4,
                                            p: 0.75,
                                            gap: 0.75,
                                            '& .MuiToggleButton-root': {
                                                display: 'flex',
                                                justifyContent: 'flex-start',
                                                px: 2,
                                                py: 1.15,
                                                borderRadius: '14px !important',
                                                border: 'none !important',
                                                textTransform: 'none',
                                                transition: `all ${theme.m3.motion.expressiveFast}`,
                                            },
                                        }}
                                    >
                                        <ToggleButton
                                            value="favorite"
                                            selected={!!currentStatus.favorite}
                                            onChange={() => handleStatusToggle('favorite')}
                                            size="small"
                                            sx={{
                                                '&.Mui-selected': {
                                                    background: '#D7195F',
                                                    color: '#FFFFFF',
                                                    fontWeight: 700,
                                                    '&:hover': { background: '#E2246A' },
                                                    '& .MuiSvgIcon-root': { color: '#FFFFFF' },
                                                },
                                            }}
                                        >
                                            <FavoriteRounded sx={{ mr: 1.25, fontSize: 20 }} />
                                            <Typography variant="body2" sx={{ fontWeight: 'inherit', textAlign: 'left' }}>
                                                Favorite
                                            </Typography>
                                            {currentStatus.favorite && <FlagRounded sx={{ ml: 'auto', fontSize: 18 }} />}
                                        </ToggleButton>
                                        <ToggleButton
                                            value="learning"
                                            selected={!!currentStatus.learning}
                                            onChange={() => handleStatusToggle('learning')}
                                            size="small"
                                            sx={{
                                                '&.Mui-selected': {
                                                    background: '#B51E82',
                                                    color: '#FFFFFF',
                                                    fontWeight: 700,
                                                    '&:hover': { background: '#C52690' },
                                                    '& .MuiSvgIcon-root': { color: '#FFFFFF' },
                                                },
                                            }}
                                        >
                                            <SchoolRounded sx={{ mr: 1.25, fontSize: 20 }} />
                                            <Typography variant="body2" sx={{ fontWeight: 'inherit', textAlign: 'left' }}>
                                                Currently Learning
                                            </Typography>
                                            {currentStatus.learning && <FlagRounded sx={{ ml: 'auto', fontSize: 18 }} />}
                                        </ToggleButton>
                                        <ToggleButton
                                            value="toLearn"
                                            selected={!!currentStatus.toLearn}
                                            onChange={() => handleStatusToggle('toLearn')}
                                            size="small"
                                            sx={{
                                                '&.Mui-selected': {
                                                    background: '#9123A6',
                                                    color: '#FFFFFF',
                                                    fontWeight: 700,
                                                    '&:hover': { background: '#A22BB8' },
                                                    '& .MuiSvgIcon-root': { color: '#FFFFFF' },
                                                },
                                            }}
                                        >
                                            <MenuBookRounded sx={{ mr: 1.25, fontSize: 20 }} />
                                            <Typography variant="body2" sx={{ fontWeight: 'inherit', textAlign: 'left' }}>
                                                To Learn
                                            </Typography>
                                            {currentStatus.toLearn && <FlagRounded sx={{ ml: 'auto', fontSize: 18 }} />}
                                        </ToggleButton>
                                    </ToggleButtonGroup>

                                    <Box
                                        display="flex"
                                        alignItems="center"
                                        justifyContent="space-between"
                                        sx={{
                                            px: 1.5,
                                            py: 1.25,
                                            borderRadius: 4,
                                            bgcolor: theme.m3.surfaces.surfaceContainer,
                                        }}
                                    >
                                        <Typography variant="subtitle2">My Skill Level</Typography>
                                        <Rating
                                            name="technique-skill-level"
                                            value={currentStatus.skillLevel || 0}
                                            onChange={handleRatingChange}
                                            size="medium"
                                        />
                                    </Box>
                                </Box>
                            )}
                        </Paper>

                        {currentUser && (
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 3,
                                    borderRadius: 6,
                                    bgcolor: theme.m3.surfaces.surfaceContainerLow,
                                    border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                                }}
                            >
                                <Box display="flex" justifyContent="space-between" alignItems="center" mb={1.5}>
                                    <Box display="flex" alignItems="center" gap={1}>
                                        <EditNoteRounded color="primary" />
                                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                            My Notes
                                        </Typography>
                                    </Box>
                                    {isSavingNotes && <CircularProgress size={16} />}
                                </Box>
                                <TextField
                                    multiline
                                    rows={5}
                                    fullWidth
                                    placeholder="Add your personal notes and cues about this technique..."
                                    value={notes}
                                    onChange={(e) => setNotes(e.target.value)}
                                    onBlur={handleSaveNotes}
                                    variant="outlined"
                                    size="small"
                                />
                                <Typography variant="caption" color="text.secondary" sx={{ mt: 1, display: 'block' }}>
                                    Private to you — saves automatically on blur.
                                </Typography>
                            </Paper>
                        )}

                        {currentUser && sessions.length > 0 && (
                            <Paper
                                elevation={0}
                                sx={{
                                    p: 3,
                                    borderRadius: 6,
                                    bgcolor: theme.m3.surfaces.surfaceContainerLow,
                                    border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                                }}
                            >
                                <Typography variant="h6" gutterBottom sx={{ fontWeight: 700 }}>
                                    Training History
                                </Typography>
                                <Divider sx={{ mb: 2 }} />
                                <List disablePadding>
                                    {sessions.map((session) => (
                                        <ListItem key={session.id} disablePadding sx={{ mb: 1.25, alignItems: 'flex-start' }}>
                                            <ListItemIcon sx={{ minWidth: 34, mt: 0.4 }}>
                                                <EventNoteRounded fontSize="small" color="primary" />
                                            </ListItemIcon>
                                            <ListItemText
                                                primary={new Date(session.date).toLocaleDateString(undefined, {
                                                    weekday: 'short',
                                                    year: 'numeric',
                                                    month: 'short',
                                                    day: 'numeric',
                                                })}
                                                secondary={
                                                    <>
                                                        {session.sessionType || 'Training Session'}
                                                        {session.length ? ` • ${session.length} min` : ''}
                                                    </>
                                                }
                                                secondaryTypographyProps={{ variant: 'caption', display: 'block' }}
                                            />
                                        </ListItem>
                                    ))}
                                </List>
                                <Button
                                    component={RouterLink}
                                    to="/journal"
                                    variant="outlined"
                                    fullWidth
                                    size="small"
                                    sx={{ mt: 1.5 }}
                                >
                                    View Full Journal
                                </Button>
                            </Paper>
                        )}
                    </Box>
                </Grid>
            </Grid>
        </Container>
    );
};

export default TechniqueDetails;
