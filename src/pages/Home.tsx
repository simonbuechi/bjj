import { useState, useEffect } from 'react';
import {
    Typography,
    Box,
    Grid,
    CircularProgress,
    Alert,
    Container,
    Button,
    Card,
    CardContent,
    Chip,
    Stack,
    useTheme,
} from '@mui/material';
import {
    GetAppRounded,
    VideoLibraryRounded,
    BookRounded,
    FavoriteRounded,
    MenuBookRounded,
    AddRounded,
    ArrowForwardRounded,
    OpenInNewRounded,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { getUserProfile, getJournalEntries } from '../services/db';
import { useAuth } from '../context/AuthContext';
import { usePwa } from '../context/PwaContext';
import Login from './Login';
import packageJson from '../../package.json';

const APP_DESCRIPTION = `BJJ Amigo helps you track your training sessions, study techniques, and manage your progress on the mat.`;

const Home = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { currentUser } = useAuth();
    const { isInstallable, install } = usePwa();
    const [sessionsCount, setSessionsCount] = useState<number | null>(null);
    const [favoriteCount, setFavoriteCount] = useState<number | null>(null);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    useEffect(() => {
        const fetchDashboardData = async () => {
            if (!currentUser) {
                setLoading(false);
                return;
            }

            try {
                setLoading(true);
                const [profileData, sessionsData] = await Promise.all([
                    getUserProfile(currentUser.uid),
                    getJournalEntries(currentUser.uid),
                ]);

                setSessionsCount(sessionsData.length);

                const techFavorites = profileData?.markedTechniques
                    ? Object.values(profileData.markedTechniques).filter((status) => status.favorite).length
                    : 0;
                const clipFavorites = profileData?.markedClips
                    ? Object.values(profileData.markedClips).filter((status) => status.favorite).length
                    : 0;
                setFavoriteCount(techFavorites + clipFavorites);
            } catch (err) {
                console.error(err);
                setError('Failed to load dashboard data.');
            } finally {
                setLoading(false);
            }
        };

        fetchDashboardData();
    }, [currentUser]);

    if (!currentUser) {
        return (
            <Container maxWidth="lg">
                <Grid container spacing={{ xs: 2.5, md: 3.5 }} alignItems="stretch" sx={{ mt: { xs: 1, md: 3 } }}>
                    <Grid size={{ xs: 12, md: 7 }}>
                        <Card
                            sx={{
                                height: '100%',
                                position: 'relative',
                                overflow: 'hidden',
                                background: isDark
                                    ? `linear-gradient(145deg, ${theme.m3.surfaces.surfaceContainerLow} 0%, ${theme.m3.surfaces.surfaceContainerHigh} 100%)`
                                    : `linear-gradient(145deg, ${theme.m3.surfaces.surfaceContainerLowest} 0%, ${theme.m3.surfaces.surfaceContainer} 100%)`,
                                '&::before': {
                                    content: '""',
                                    position: 'absolute',
                                    inset: 0,
                                    borderRadius: 'inherit',
                                    padding: '1.5px',
                                    background: isDark ? theme.m3.gradients.borderDark : theme.m3.gradients.borderLight,
                                    WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                    WebkitMaskComposite: 'xor',
                                    maskComposite: 'exclude',
                                    pointerEvents: 'none',
                                },
                            }}
                        >
                            <CardContent
                                sx={{
                                    p: { xs: 3, sm: 5 },
                                    display: 'flex',
                                    flexDirection: 'column',
                                    height: '100%',
                                    justifyContent: 'center',
                                    gap: 2.5,
                                }}
                            >
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                    <Box
                                        component="img"
                                        src={`${import.meta.env.BASE_URL}logo.webp`}
                                        alt="BJJ Amigo Logo"
                                        sx={{ height: 44, width: 44, objectFit: 'contain' }}
                                    />
                                    <Chip
                                        label={`v${packageJson.version}`}
                                        size="small"
                                        color="primary"
                                        variant="outlined"
                                    />
                                </Box>

                                <Typography
                                    variant="h1"
                                    sx={{
                                        fontSize: { xs: '1.55rem', sm: '1.95rem' },
                                        lineHeight: 1.2,
                                    }}
                                >
                                    Welcome to{' '}
                                    <Box
                                        component="span"
                                        sx={{
                                            background: theme.m3.gradients.primary,
                                            WebkitBackgroundClip: 'text',
                                            WebkitTextFillColor: 'transparent',
                                        }}
                                    >
                                        BJJ Amigo
                                    </Box>
                                </Typography>

                                <Typography variant="body1" color="text.secondary" sx={{ maxWidth: 480 }}>
                                    {APP_DESCRIPTION}
                                </Typography>

                                <Stack direction="row" flexWrap="wrap" gap={1} sx={{ my: 0.5 }}>
                                    <Chip icon={<VideoLibraryRounded fontSize="small" />} label="6,500+ Video Clips" variant="outlined" />
                                    <Chip icon={<MenuBookRounded fontSize="small" />} label="Technique Database" variant="outlined" />
                                    <Chip icon={<BookRounded fontSize="small" />} label="Training Journal" variant="outlined" />
                                </Stack>

                                <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1.5, pt: 1 }}>
                                    <Button
                                        variant="outlined"
                                        color="primary"
                                        href="https://github.com/simonbuechi/bjj"
                                        target="_blank"
                                        rel="noopener noreferrer"
                                        size="large"
                                        endIcon={<OpenInNewRounded fontSize="small" />}
                                    >
                                        Learn more
                                    </Button>
                                </Box>
                            </CardContent>
                        </Card>
                    </Grid>
                    <Grid size={{ xs: 12, md: 5 }}>
                        <Login embedded />
                    </Grid>
                </Grid>
            </Container>
        );
    }

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
                <CircularProgress />
            </Box>
        );
    }

    const firstName = currentUser.displayName?.split(' ')[0];

    return (
        <Container maxWidth="lg">
            {/* Expressive Page Header */}
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: { xs: 'column', sm: 'row' },
                    justifyContent: 'space-between',
                    alignItems: { xs: 'flex-start', sm: 'flex-end' },
                    gap: 2,
                    mb: { xs: 3, md: 4 },
                }}
            >
                <Box>
                    <Chip
                        label={`BJJ Amigo v${packageJson.version}`}
                        size="small"
                        color="primary"
                        variant="outlined"
                        sx={{ mb: 1.25 }}
                    />
                    <Typography variant="h1" sx={{ fontSize: { xs: '1.45rem', md: '1.7rem' } }}>
                        {firstName ? `Welcome back, ${firstName}` : 'Dashboard'}
                    </Typography>
                </Box>

                <Button
                    variant="contained"
                    color="primary"
                    component={RouterLink}
                    to="/journal"
                    startIcon={<AddRounded />}
                >
                    Log Session
                </Button>
            </Box>

            {error && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {error}
                </Alert>
            )}

            <Grid container spacing={{ xs: 2, md: 3 }}>
                {/* Featured Video Library Bento Card with Signature Gradient Accent */}
                <Grid size={{ xs: 12 }}>
                    <Card
                        sx={{
                            position: 'relative',
                            overflow: 'hidden',
                            background: isDark
                                ? `linear-gradient(135deg, ${theme.m3.surfaces.surfaceContainerLow} 0%, ${theme.m3.surfaces.surfaceContainerHigh} 100%)`
                                : `linear-gradient(135deg, ${theme.m3.surfaces.surfaceContainerLowest} 0%, ${theme.m3.surfaces.surfaceContainer} 100%)`,
                            '&::before': {
                                content: '""',
                                position: 'absolute',
                                inset: 0,
                                borderRadius: 'inherit',
                                padding: '1.5px',
                                background: isDark ? theme.m3.gradients.borderDark : theme.m3.gradients.borderLight,
                                WebkitMask: 'linear-gradient(#fff 0 0) content-box, linear-gradient(#fff 0 0)',
                                WebkitMaskComposite: 'xor',
                                maskComposite: 'exclude',
                                pointerEvents: 'none',
                            },
                        }}
                    >
                        <CardContent
                            sx={{
                                p: { xs: 3, sm: 4 },
                                display: 'flex',
                                flexDirection: { xs: 'column', md: 'row' },
                                justifyContent: 'space-between',
                                alignItems: { xs: 'flex-start', md: 'center' },
                                gap: 3,
                            }}
                        >
                            <Box sx={{ display: 'flex', alignItems: { xs: 'flex-start', sm: 'center' }, gap: 2.5, flexDirection: { xs: 'column', sm: 'row' } }}>
                                <Box
                                    sx={{
                                        width: 48,
                                        height: 48,
                                        borderRadius: '14px',
                                        background: isDark
                                            ? theme.m3.gradients.primarySoftDark
                                            : theme.m3.gradients.primarySoftLight,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                        color: 'primary.main',
                                        flexShrink: 0,
                                    }}
                                >
                                    <VideoLibraryRounded />
                                </Box>
                                <Box>
                                    <Typography variant="h5" gutterBottom sx={{ fontWeight: 700 }}>
                                        Video Technique Library
                                    </Typography>
                                    <Typography variant="body2" color="text.secondary" sx={{ maxWidth: 620 }}>
                                        Study over 6,500 technique breakdowns and tutorials from John Danaher, Gordon Ryan, Din Thomas, and Royce Gracie. Streamed privately via Google Drive.
                                    </Typography>
                                </Box>
                            </Box>
                            <Button
                                variant="outlined"
                                color="primary"
                                component={RouterLink}
                                to="/library"
                                endIcon={<ArrowForwardRounded />}
                                sx={{ minWidth: 165, flexShrink: 0, alignSelf: { xs: 'stretch', md: 'center' } }}
                            >
                                Browse Library
                            </Button>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Sessions Stat Bento Card */}
                <Grid size={{ xs: 12, sm: 6 }}>
                    <Card
                        sx={{
                            height: '100%',
                            '&:hover': {
                                transform: 'translateY(-2px)',
                                borderColor: isDark ? 'rgba(230, 153, 255, 0.45)' : 'rgba(145, 35, 166, 0.35)',
                            },
                        }}
                    >
                        <CardContent
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                p: { xs: 3, sm: 3.5 },
                                height: '100%',
                                gap: 2,
                            }}
                        >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="subtitle1" color="text.secondary" sx={{ fontWeight: 600 }}>
                                    Logged Sessions
                                </Typography>
                                <Box
                                    sx={{
                                        width: 42,
                                        height: 42,
                                        borderRadius: '14px',
                                        bgcolor: theme.m3.surfaces.primaryContainer,
                                        color: theme.m3.surfaces.onPrimaryContainer,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <BookRounded fontSize="small" />
                                </Box>
                            </Box>

                            <Typography
                                variant="h2"
                                sx={{
                                    fontSize: { xs: '2rem', md: '2.25rem' },
                                    fontWeight: 700,
                                    color: 'text.primary',
                                    lineHeight: 1.15,
                                    my: 0.25,
                                }}
                            >
                                {sessionsCount !== null ? sessionsCount : '-'}
                            </Typography>

                            <Box sx={{ mt: 'auto', pt: 1 }}>
                                <Button
                                    variant="outlined"
                                    color="primary"
                                    component={RouterLink}
                                    to="/journal"
                                    fullWidth
                                    endIcon={<ArrowForwardRounded />}
                                >
                                    Open Journal
                                </Button>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* Favorites Stat Bento Card */}
                <Grid size={{ xs: 12, sm: 6 }}>
                    <Card
                        sx={{
                            height: '100%',
                            '&:hover': {
                                transform: 'translateY(-2px)',
                                borderColor: isDark ? 'rgba(255, 133, 166, 0.45)' : 'rgba(215, 25, 95, 0.35)',
                            },
                        }}
                    >
                        <CardContent
                            sx={{
                                display: 'flex',
                                flexDirection: 'column',
                                p: { xs: 3, sm: 3.5 },
                                height: '100%',
                                gap: 2,
                            }}
                        >
                            <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                                <Typography variant="subtitle1" color="text.secondary" sx={{ fontWeight: 600 }}>
                                    Favorite Techniques
                                </Typography>
                                <Box
                                    sx={{
                                        width: 42,
                                        height: 42,
                                        borderRadius: '14px',
                                        bgcolor: theme.m3.surfaces.secondaryContainer,
                                        color: theme.m3.surfaces.onSecondaryContainer,
                                        display: 'flex',
                                        alignItems: 'center',
                                        justifyContent: 'center',
                                    }}
                                >
                                    <FavoriteRounded fontSize="small" />
                                </Box>
                            </Box>

                            <Typography
                                variant="h2"
                                sx={{
                                    fontSize: { xs: '2rem', md: '2.25rem' },
                                    fontWeight: 700,
                                    color: 'text.primary',
                                    lineHeight: 1.15,
                                    my: 0.25,
                                }}
                            >
                                {favoriteCount !== null ? favoriteCount : '-'}
                            </Typography>

                            <Box sx={{ mt: 'auto', pt: 1 }}>
                                <Button
                                    variant="outlined"
                                    color="primary"
                                    component={RouterLink}
                                    to="/techniques"
                                    fullWidth
                                    endIcon={<ArrowForwardRounded />}
                                >
                                    Explore Techniques
                                </Button>
                            </Box>
                        </CardContent>
                    </Card>
                </Grid>

                {/* PWA Install Banner */}
                {isInstallable && (
                    <Grid size={{ xs: 12 }}>
                        <Card
                            sx={{
                                bgcolor: isDark
                                    ? theme.m3.surfaces.surfaceContainerHigh
                                    : theme.m3.surfaces.surfaceContainer,
                            }}
                        >
                            <CardContent
                                sx={{
                                    p: { xs: 2.5, sm: 3.5 },
                                    display: 'flex',
                                    flexDirection: { xs: 'column', sm: 'row' },
                                    justifyContent: 'space-between',
                                    alignItems: 'center',
                                    gap: 2.5,
                                }}
                            >
                                <Typography variant="body1" sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
                                    Install BJJ Amigo on your device for faster access, offline support, and a native app experience.
                                </Typography>
                                <Button
                                    variant="outlined"
                                    color="primary"
                                    onClick={install}
                                    startIcon={<GetAppRounded />}
                                    sx={{ minWidth: 150, flexShrink: 0 }}
                                >
                                    Install App
                                </Button>
                            </CardContent>
                        </Card>
                    </Grid>
                )}

                {/* Compact About Strip */}
                <Grid size={{ xs: 12 }}>
                    <Card sx={{ bgcolor: theme.m3.surfaces.surfaceContainerLow }}>
                        <CardContent
                            sx={{
                                p: { xs: 2.5, sm: 3 },
                                display: 'flex',
                                flexDirection: { xs: 'column', sm: 'row' },
                                justifyContent: 'space-between',
                                alignItems: 'center',
                                gap: 2,
                            }}
                        >
                            <Typography variant="body2" color="text.secondary" sx={{ textAlign: { xs: 'center', sm: 'left' } }}>
                                {APP_DESCRIPTION}
                            </Typography>
                            <Button
                                variant="outlined"
                                color="primary"
                                size="small"
                                href="https://github.com/simonbuechi/bjj"
                                target="_blank"
                                rel="noopener noreferrer"
                                endIcon={<OpenInNewRounded fontSize="small" />}
                                sx={{ flexShrink: 0 }}
                            >
                                Learn more
                            </Button>
                        </CardContent>
                    </Card>
                </Grid>
            </Grid>
        </Container>
    );
};

export default Home;
