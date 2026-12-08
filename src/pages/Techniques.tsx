import { useState, useEffect } from 'react';
import {
    Typography,
    Box,
    Grid,
    CircularProgress,
    Alert,
    Container,
    ToggleButtonGroup,
    ToggleButton,
    Paper,
    List,
    ListItem,
    ListItemText,
    Chip,
    FormControl,
    InputLabel,
    Select,
    MenuItem,
    Tooltip,
    Accordion,
    AccordionSummary,
    AccordionDetails,
    Button,
    useTheme,
} from '@mui/material';
import {
    ViewModuleRounded,
    ViewListRounded,
    ChevronRightRounded,
    FilterListRounded,
    ExpandMoreRounded,
    PlayCircleOutline,
    Link as LinkIcon,
    AddRounded,
    ClearRounded,
} from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import { getUserProfile } from '../services/db';
import type { TechniqueType, UserProfile } from '../types';
import TechniqueCard from '../components/techniques/TechniqueCard';
import MarkerIcons from '../components/techniques/MarkerIcons';
import { useAuth } from '../context/AuthContext';
import { useTechniques } from '../context/TechniquesContext';

const Techniques = () => {
    const theme = useTheme();
    const { currentUser } = useAuth();
    const { techniques, loading: techniquesLoading, error: techniquesError, loadTechniques } = useTechniques();
    const [profile, setProfile] = useState<UserProfile | null>(null);
    const [error] = useState('');
    const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
    const [filter, setFilter] = useState<TechniqueType | 'all'>('all');
    const [markerFilter, setMarkerFilter] = useState<'all' | 'favorite' | 'learning' | 'toLearn'>('all');
    const [skillFilter, setSkillFilter] = useState<number | 'all'>('all');

    const hasActiveFilters = filter !== 'all' || markerFilter !== 'all' || skillFilter !== 'all';

    const displayedTechniques = techniques.filter((tech) => {
        if (filter !== 'all' && tech.type !== filter) return false;

        if (currentUser && profile && markerFilter !== 'all') {
            const techStatus = profile.markedTechniques?.[tech.id];
            if (!techStatus || !techStatus[markerFilter]) return false;
        }

        if (currentUser && profile && skillFilter !== 'all') {
            const techStatus = profile.markedTechniques?.[tech.id];
            if (!techStatus || techStatus.skillLevel !== skillFilter) return false;
        }

        return true;
    });

    useEffect(() => {
        loadTechniques();
    }, [loadTechniques]);

    useEffect(() => {
        const fetchProfile = async () => {
            if (!currentUser) return;
            try {
                const userProfile = await getUserProfile(currentUser.uid);
                setProfile(userProfile);
            } catch (err) {
                console.error(err);
            }
        };

        fetchProfile();
    }, [currentUser]);

    const loading = techniquesLoading && techniques.length === 0;
    const currentError = error || techniquesError;

    const handleViewChange = (
        _event: React.MouseEvent<HTMLElement>,
        newView: 'grid' | 'list' | null
    ) => {
        if (newView !== null) {
            setViewMode(newView);
        }
    };

    const handleClearFilters = () => {
        setFilter('all');
        setMarkerFilter('all');
        setSkillFilter('all');
    };

    if (loading) {
        return (
            <Box sx={{ display: 'flex', justifyContent: 'center', mt: 10 }}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="lg">
            {/* Expressive Page Header */}
            <Box
                sx={{
                    mb: { xs: 2.5, md: 3.5 },
                    display: 'flex',
                    flexDirection: 'column',
                    gap: 2,
                }}
            >
                <Box
                    sx={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: { xs: 'flex-start', sm: 'center' },
                        flexWrap: 'wrap',
                        gap: 2,
                    }}
                >
                    <Box>
                        <Typography variant="h1" sx={{ fontSize: { xs: '1.45rem', md: '1.7rem' } }}>
                            Techniques
                        </Typography>
                        {techniques.length > 0 && (
                            <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                                Showing {displayedTechniques.length} of {techniques.length} techniques
                            </Typography>
                        )}
                    </Box>

                    <Box sx={{ display: 'flex', gap: 1.5, alignItems: 'center' }}>
                        {currentUser && (
                            <Button
                                component={RouterLink}
                                to="/techniques/new"
                                variant="contained"
                                color="primary"
                                size="small"
                                startIcon={<AddRounded />}
                            >
                                Add Technique
                            </Button>
                        )}
                        <ToggleButtonGroup
                            value={viewMode}
                            exclusive
                            onChange={handleViewChange}
                            aria-label="view mode"
                            size="small"
                        >
                            <ToggleButton value="grid" aria-label="grid view" sx={{ px: 1.5 }}>
                                <ViewModuleRounded fontSize="small" />
                            </ToggleButton>
                            <ToggleButton value="list" aria-label="list view" sx={{ px: 1.5 }}>
                                <ViewListRounded fontSize="small" />
                            </ToggleButton>
                        </ToggleButtonGroup>
                    </Box>
                </Box>

                {techniques.length > 0 && (
                    <Accordion
                        elevation={0}
                        defaultExpanded={typeof window !== 'undefined' && window.innerWidth > 900}
                    >
                        <AccordionSummary
                            expandIcon={<ExpandMoreRounded />}
                            aria-controls="filter-content"
                            id="filter-header"
                            sx={{ px: 2.5 }}
                        >
                            <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25 }}>
                                <FilterListRounded color="primary" fontSize="small" />
                                <Typography fontWeight={700} variant="subtitle1">
                                    Filters
                                </Typography>
                                {hasActiveFilters && (
                                    <Chip
                                        label="Active"
                                        size="small"
                                        sx={{
                                            height: 22,
                                            background: theme.m3.gradients.primary,
                                            color: '#FFFFFF',
                                            fontWeight: 600,
                                        }}
                                    />
                                )}
                            </Box>
                        </AccordionSummary>
                        <AccordionDetails sx={{ px: 2.5, pb: 2.5, pt: 0.5 }}>
                            <Box sx={{ display: 'flex', gap: 2, alignItems: 'center', flexWrap: 'wrap' }}>
                                <FormControl
                                    size="small"
                                    sx={{ minWidth: { xs: '100%', sm: 190 }, flex: { xs: '1 1 100%', sm: '1 1 auto' } }}
                                >
                                    <InputLabel id="technique-filter-label">Filter by Type</InputLabel>
                                    <Select
                                        labelId="technique-filter-label"
                                        id="technique-filter"
                                        value={filter}
                                        label="Filter by Type"
                                        onChange={(e) => setFilter(e.target.value as TechniqueType | 'all')}
                                        sx={{ textTransform: 'capitalize' }}
                                    >
                                        <MenuItem value="all">All Types</MenuItem>
                                        <MenuItem value="position" sx={{ textTransform: 'capitalize' }}>Position</MenuItem>
                                        <MenuItem value="submission" sx={{ textTransform: 'capitalize' }}>Submission</MenuItem>
                                        <MenuItem value="escape" sx={{ textTransform: 'capitalize' }}>Escape</MenuItem>
                                        <MenuItem value="guard pass" sx={{ textTransform: 'capitalize' }}>Guard Pass</MenuItem>
                                        <MenuItem value="sweep" sx={{ textTransform: 'capitalize' }}>Sweep</MenuItem>
                                        <MenuItem value="frame" sx={{ textTransform: 'capitalize' }}>Frame</MenuItem>
                                    </Select>
                                </FormControl>

                                {currentUser && (
                                    <>
                                        <FormControl
                                            size="small"
                                            sx={{ minWidth: { xs: '100%', sm: 160 }, flex: { xs: '1 1 100%', sm: '1 1 auto' } }}
                                        >
                                            <InputLabel id="marker-filter-label">Marker</InputLabel>
                                            <Select
                                                labelId="marker-filter-label"
                                                id="marker-filter"
                                                value={markerFilter}
                                                label="Marker"
                                                onChange={(e) =>
                                                    setMarkerFilter(e.target.value as 'all' | 'favorite' | 'learning' | 'toLearn')
                                                }
                                                sx={{ textTransform: 'capitalize' }}
                                            >
                                                <MenuItem value="all">All Markers</MenuItem>
                                                <MenuItem value="favorite" sx={{ textTransform: 'capitalize' }}>Favorite</MenuItem>
                                                <MenuItem value="learning" sx={{ textTransform: 'capitalize' }}>Learning</MenuItem>
                                                <MenuItem value="toLearn" sx={{ textTransform: 'capitalize' }}>To Learn</MenuItem>
                                            </Select>
                                        </FormControl>

                                        <FormControl
                                            size="small"
                                            sx={{ minWidth: { xs: '100%', sm: 160 }, flex: { xs: '1 1 100%', sm: '1 1 auto' } }}
                                        >
                                            <InputLabel id="skill-filter-label">Skill Level</InputLabel>
                                            <Select
                                                labelId="skill-filter-label"
                                                id="skill-filter"
                                                value={skillFilter}
                                                label="Skill Level"
                                                onChange={(e) => setSkillFilter(e.target.value as number | 'all')}
                                            >
                                                <MenuItem value="all">All levels</MenuItem>
                                                <MenuItem value={1}>1 Star</MenuItem>
                                                <MenuItem value={2}>2 Stars</MenuItem>
                                                <MenuItem value={3}>3 Stars</MenuItem>
                                                <MenuItem value={4}>4 Stars</MenuItem>
                                                <MenuItem value={5}>5 Stars</MenuItem>
                                            </Select>
                                        </FormControl>
                                    </>
                                )}

                                {hasActiveFilters && (
                                    <Button
                                        size="small"
                                        variant="text"
                                        color="secondary"
                                        startIcon={<ClearRounded fontSize="small" />}
                                        onClick={handleClearFilters}
                                    >
                                        Reset
                                    </Button>
                                )}
                            </Box>
                        </AccordionDetails>
                    </Accordion>
                )}
            </Box>

            {currentError && (
                <Alert severity="error" sx={{ mb: 3 }}>
                    {currentError}
                </Alert>
            )}

            {techniques.length === 0 && !currentError ? (
                <Alert severity="info" sx={{ mt: 3 }}>
                    No techniques found. Log in to add some techniques to the database.
                </Alert>
            ) : displayedTechniques.length === 0 ? (
                <Alert severity="info" sx={{ mt: 2 }}>
                    No techniques match the selected filter.
                </Alert>
            ) : viewMode === 'grid' ? (
                <Grid container spacing={{ xs: 2, md: 2.75 }}>
                    {displayedTechniques.map((technique) => (
                        <Grid size={{ xs: 12, sm: 6, md: 4 }} key={technique.id}>
                            <TechniqueCard technique={technique} userProfile={profile} />
                        </Grid>
                    ))}
                </Grid>
            ) : (
                <Paper
                    elevation={0}
                    sx={{
                        borderRadius: 6,
                        overflow: 'hidden',
                        bgcolor: theme.m3.surfaces.surfaceContainerLow,
                        border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                    }}
                >
                    <List disablePadding>
                        {displayedTechniques.map((technique, index) => (
                            <ListItem
                                key={technique.id}
                                divider={index < displayedTechniques.length - 1}
                                component={RouterLink}
                                to={`/techniques/${technique.id}`}
                                sx={{
                                    textDecoration: 'none',
                                    color: 'inherit',
                                    px: { xs: 2, sm: 3 },
                                    py: { xs: 1.75, md: 2 },
                                    transition: `background-color ${theme.m3.motion.expressiveFast}`,
                                    '&:hover': {
                                        bgcolor: theme.m3.surfaces.surfaceContainerHigh,
                                    },
                                }}
                            >
                                <ListItemText
                                    primary={
                                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.25, flexWrap: 'wrap' }}>
                                            <Typography variant="body1" fontWeight={600}>
                                                {technique.name}
                                            </Typography>
                                            <Chip
                                                label={technique.type}
                                                size="small"
                                                color="primary"
                                                variant="outlined"
                                            />
                                            {technique.videos && technique.videos.length > 0 && (
                                                <Tooltip title="Has Video">
                                                    <PlayCircleOutline color="primary" fontSize="small" />
                                                </Tooltip>
                                            )}
                                            {technique.resources && technique.resources.length > 0 && (
                                                <Tooltip title="Has External Link">
                                                    <LinkIcon color="primary" fontSize="small" />
                                                </Tooltip>
                                            )}
                                            {profile?.markedTechniques?.[technique.id] && (
                                                <Box sx={{ ml: 0.5 }}>
                                                    <MarkerIcons status={profile.markedTechniques[technique.id]} />
                                                </Box>
                                            )}
                                        </Box>
                                    }
                                />
                                <ChevronRightRounded color="action" />
                            </ListItem>
                        ))}
                    </List>
                </Paper>
            )}
        </Container>
    );
};

export default Techniques;
