import { useState, useEffect } from 'react';
import {
    Typography,
    Box,
    Container,
    Paper,
    TextField,
    Button,
    MenuItem,
    CircularProgress,
    Alert,
    Grid,
    FormControlLabel,
    Checkbox,
    FormGroup,
    FormLabel,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogActions,
    IconButton,
    Chip,
    Avatar,
    useTheme,
} from '@mui/material';
import {
    FavoriteRounded,
    SchoolRounded,
    MenuBookRounded,
    CloseRounded,
    EditRounded,
    LogoutRounded,
    FitnessCenterRounded,
    HistoryRounded,
    ArrowForwardRounded,
} from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getUserProfile, createUserProfile, getTechniques } from '../services/db';
import type { UserProfile, BeltColor, Technique } from '../types';
import TechniqueListSection from '../components/techniques/TechniqueListSection';

const BELTS: BeltColor[] = ['white', 'blue', 'purple', 'brown', 'black'];
const STRIPES = [1, 2, 3, 4, 5];

const BELT_STYLES: Record<BeltColor, { bg: string; border: string; bar: string }> = {
    white: { bg: '#F5F5F5', border: '#D0D0D0', bar: '#1F1F1F' },
    blue: { bg: '#1D5FD6', border: '#1447A6', bar: '#1A1A1A' },
    purple: { bg: '#7E22CE', border: '#581C87', bar: '#1A1A1A' },
    brown: { bg: '#7C4A27', border: '#543017', bar: '#1A1A1A' },
    black: { bg: '#1A1A1D', border: '#38383E', bar: '#C81E1E' },
};

const Profile = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();
    const [profile, setProfile] = useState<Partial<UserProfile>>({
        name: '',
        birthYear: undefined,
        bjjExperience: undefined,
        trainingsPerWeek: undefined,
        giTraining: false,
        noGiTraining: false,
        belt: 'white',
        stripes: 1,
        notes: '',
        markedTechniques: {},
    });

    const [allTechniques, setAllTechniques] = useState<Technique[]>([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState('');
    const [error, setError] = useState('');
    const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
    const [favoritesExpanded, setFavoritesExpanded] = useState(true);
    const [learningExpanded, setLearningExpanded] = useState(true);
    const [toLearnExpanded, setToLearnExpanded] = useState(true);

    useEffect(() => {
        const fetchData = async () => {
            if (!currentUser) return;
            try {
                setLoading(true);
                const [userData, techniquesData] = await Promise.all([
                    getUserProfile(currentUser.uid),
                    getTechniques(),
                ]);

                setAllTechniques(techniquesData);

                if (userData) {
                    setProfile(userData);
                } else {
                    setProfile((prev) => ({
                        ...prev,
                        name: currentUser.displayName || currentUser.email?.split('@')[0] || '',
                    }));
                }
            } catch (err) {
                console.error(err);
                setError('Failed to load profile data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [currentUser]);

    const handleChange = (field: keyof UserProfile) => (event: React.ChangeEvent<HTMLInputElement>) => {
        let value: string | number | boolean | undefined = event.target.value;

        if (field === 'birthYear' || field === 'bjjExperience' || field === 'trainingsPerWeek') {
            value = event.target.value === '' ? undefined : Number(event.target.value);
        } else if (field === 'giTraining' || field === 'noGiTraining') {
            value = event.target.checked;
        }

        setProfile({ ...profile, [field]: value });
    };

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (err) {
            console.error('Failed to log out', err);
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) return;

        try {
            setSaving(true);
            setError('');
            setMessage('');

            await createUserProfile(currentUser.uid, profile as Partial<UserProfile>);

            setMessage('Profile updated successfully');
            setIsEditDialogOpen(false);
        } catch (err) {
            console.error(err);
            setError('Failed to update profile');
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" mt={10}>
                <CircularProgress />
            </Box>
        );
    }

    const getMarkedTechniques = (statusKey: 'favorite' | 'learning' | 'toLearn') => {
        if (!profile.markedTechniques) return [];
        return Object.entries(profile.markedTechniques)
            .filter(([, status]) => status[statusKey])
            .map(([techniqueId]) => allTechniques.find((t) => t.id === techniqueId))
            .filter((t): t is Technique => t !== undefined);
    };

    const favoriteTechs = getMarkedTechniques('favorite');
    const learningTechs = getMarkedTechniques('learning');
    const toLearnTechs = getMarkedTechniques('toLearn');

    const libraryFavoritesCount = profile.markedClips
        ? Object.values(profile.markedClips).filter((s) => s.favorite).length
        : 0;
    const libraryLearningCount = profile.markedClips
        ? Object.values(profile.markedClips).filter((s) => s.learning).length
        : 0;
    const libraryToLearnCount = profile.markedClips
        ? Object.values(profile.markedClips).filter((s) => s.toLearn).length
        : 0;
    const libraryHistoryCount = profile.libraryHistory?.length || 0;

    const beltKey = (profile.belt || 'white') as BeltColor;
    const beltStyle = BELT_STYLES[beltKey] || BELT_STYLES.white;
    const initials = (profile.name || 'AG')
        .split(' ')
        .map((n) => n[0])
        .join('')
        .toUpperCase()
        .slice(0, 2);

    const statItems = [
        { label: 'Birth Year', value: profile.birthYear || 'Not specified' },
        {
            label: 'BJJ Experience',
            value: profile.bjjExperience !== undefined ? `${profile.bjjExperience} years` : 'Not specified',
        },
        {
            label: 'Trainings / Week',
            value: profile.trainingsPerWeek ? `${profile.trainingsPerWeek} times` : 'Not specified',
        },
        {
            label: 'Preferences',
            value: [profile.giTraining && 'Gi', profile.noGiTraining && 'No-Gi'].filter(Boolean).join(' • ') || 'Not specified',
        },
    ];

    return (
        <Container maxWidth="lg">
            <Box sx={{ mb: 3 }}>
                <Typography variant="h1" sx={{ fontSize: { xs: '1.45rem', md: '1.7rem' } }}>
                    Profile
                </Typography>
            </Box>

            <Grid container spacing={3}>
                {/* Left Column: Athlete Profile Card */}
                <Grid size={{ xs: 12, md: 7 }}>
                    <Paper
                        elevation={0}
                        sx={{
                            p: { xs: 2.5, sm: 4 },
                            borderRadius: 6,
                            bgcolor: theme.m3.surfaces.surfaceContainerLow,
                            border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                        }}
                    >
                        {error && (
                            <Alert severity="error" sx={{ mb: 3 }}>
                                {error}
                            </Alert>
                        )}
                        {message && (
                            <Alert severity="success" sx={{ mb: 3 }}>
                                {message}
                            </Alert>
                        )}

                        {/* Identity & Visual Belt Banner */}
                        <Box
                            sx={{
                                display: 'flex',
                                alignItems: 'center',
                                gap: 2.5,
                                mb: 3,
                                flexWrap: 'wrap',
                            }}
                        >
                            <Avatar
                                sx={{
                                    width: 68,
                                    height: 68,
                                    background: theme.m3.gradients.primary,
                                    color: '#FFFFFF',
                                    fontFamily: '"Plus Jakarta Sans", sans-serif',
                                    fontWeight: 800,
                                    fontSize: '1.4rem',
                                    boxShadow: isDark
                                        ? '0 6px 18px rgba(215, 25, 95, 0.36)'
                                        : '0 6px 16px rgba(145, 35, 166, 0.25)',
                                }}
                            >
                                {initials}
                            </Avatar>
                            <Box sx={{ flexGrow: 1, minWidth: 180 }}>
                                <Typography variant="h4" sx={{ fontWeight: 800, lineHeight: 1.2 }}>
                                    {profile.name || 'Anonymous Grappler'}
                                </Typography>
                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5, mt: 1, flexWrap: 'wrap' }}>
                                    {/* Visual BJJ Belt Strip */}
                                    <Box
                                        sx={{
                                            display: 'inline-flex',
                                            alignItems: 'center',
                                            height: 20,
                                            width: 96,
                                            borderRadius: 1,
                                            bgcolor: beltStyle.bg,
                                            border: `1px solid ${beltStyle.border}`,
                                            overflow: 'hidden',
                                        }}
                                    >
                                        <Box sx={{ flexGrow: 1 }} />
                                        <Box
                                            sx={{
                                                height: '100%',
                                                width: 34,
                                                bgcolor: beltStyle.bar,
                                                display: 'flex',
                                                alignItems: 'center',
                                                justifyContent: 'center',
                                                gap: '3px',
                                                px: 0.5,
                                            }}
                                        >
                                            {Array.from({ length: Math.min(profile.stripes || 0, 5) }).map((_, i) => (
                                                <Box
                                                    key={i}
                                                    sx={{
                                                        width: 3,
                                                        height: '75%',
                                                        bgcolor: '#FFFFFF',
                                                        borderRadius: '1px',
                                                    }}
                                                />
                                            ))}
                                        </Box>
                                    </Box>
                                    <Typography
                                        variant="body2"
                                        color="text.secondary"
                                        sx={{ textTransform: 'capitalize', fontWeight: 600 }}
                                    >
                                        {profile.belt || 'White'} Belt • {profile.stripes || 0}{' '}
                                        {profile.stripes === 1 ? 'Stripe' : 'Stripes'}
                                    </Typography>
                                </Box>
                            </Box>
                        </Box>

                        {/* Stat Tiles Grid */}
                        <Grid container spacing={2} sx={{ mb: 3 }}>
                            {statItems.map((item) => (
                                <Grid size={{ xs: 12, sm: 6 }} key={item.label}>
                                    <Box
                                        sx={{
                                            p: 2,
                                            borderRadius: 4,
                                            bgcolor: theme.m3.surfaces.surfaceContainer,
                                            height: '100%',
                                        }}
                                    >
                                        <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                            {item.label}
                                        </Typography>
                                        <Typography variant="body1" fontWeight={600} sx={{ mt: 0.25 }}>
                                            {item.value}
                                        </Typography>
                                    </Box>
                                </Grid>
                            ))}
                        </Grid>

                        {profile.notes && (
                            <Box sx={{ mb: 3 }}>
                                <Typography variant="subtitle2" color="text.secondary" sx={{ mb: 1 }}>
                                    Notes & Journey
                                </Typography>
                                <Box
                                    sx={{
                                        p: 2.25,
                                        borderRadius: 4,
                                        bgcolor: theme.m3.surfaces.surfaceContainer,
                                        border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                                    }}
                                >
                                    <Typography variant="body1" sx={{ whiteSpace: 'pre-wrap' }}>
                                        {profile.notes}
                                    </Typography>
                                </Box>
                            </Box>
                        )}

                        {currentUser && (
                            <Grid container spacing={2} sx={{ mb: 3 }}>
                                <Grid size={{ xs: 6 }}>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        Member Since
                                    </Typography>
                                    <Typography variant="body2" fontWeight={500}>
                                        {currentUser.metadata.creationTime
                                            ? new Date(currentUser.metadata.creationTime).toLocaleDateString()
                                            : 'Unknown'}
                                    </Typography>
                                </Grid>
                                <Grid size={{ xs: 6 }}>
                                    <Typography variant="caption" color="text.secondary" fontWeight={600}>
                                        Last Login
                                    </Typography>
                                    <Typography variant="body2" fontWeight={500}>
                                        {currentUser.metadata.lastSignInTime
                                            ? new Date(currentUser.metadata.lastSignInTime).toLocaleDateString()
                                            : 'Unknown'}
                                    </Typography>
                                </Grid>
                            </Grid>
                        )}

                        {currentUser && (
                            <Box display="flex" flexWrap="wrap" gap={1.5} pt={1}>
                                <Button
                                    variant="contained"
                                    color="primary"
                                    startIcon={<EditRounded />}
                                    onClick={() => setIsEditDialogOpen(true)}
                                    sx={{ minWidth: 155 }}
                                >
                                    Edit Profile
                                </Button>
                                <Button
                                    variant="outlined"
                                    color="primary"
                                    onClick={handleLogout}
                                    startIcon={<LogoutRounded />}
                                    sx={{ minWidth: 140 }}
                                >
                                    Logout
                                </Button>
                            </Box>
                        )}
                    </Paper>

                    {/* Edit Profile Dialog */}
                    <Dialog
                        open={isEditDialogOpen}
                        onClose={() => setIsEditDialogOpen(false)}
                        maxWidth="sm"
                        fullWidth
                    >
                        <DialogTitle sx={{ pb: 1.5, pr: 6 }}>
                            Edit Profile
                            <IconButton
                                aria-label="close"
                                onClick={() => setIsEditDialogOpen(false)}
                                sx={{
                                    position: 'absolute',
                                    right: 16,
                                    top: 16,
                                    color: 'text.secondary',
                                }}
                            >
                                <CloseRounded />
                            </IconButton>
                        </DialogTitle>
                        <form onSubmit={handleSave}>
                            <DialogContent dividers sx={{ pt: 2.5 }}>
                                <Grid container spacing={2.5}>
                                    <Grid size={{ xs: 12 }}>
                                        <TextField
                                            label="Name"
                                            fullWidth
                                            value={profile.name || ''}
                                            onChange={handleChange('name')}
                                            required
                                        />
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <TextField
                                            select
                                            label="Belt"
                                            fullWidth
                                            value={profile.belt || 'white'}
                                            onChange={handleChange('belt')}
                                            sx={{ textTransform: 'capitalize' }}
                                        >
                                            {BELTS.map((belt) => (
                                                <MenuItem key={belt} value={belt} sx={{ textTransform: 'capitalize' }}>
                                                    {belt}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 6 }}>
                                        <TextField
                                            select
                                            label="Stripes"
                                            fullWidth
                                            value={profile.stripes || 1}
                                            onChange={handleChange('stripes')}
                                        >
                                            {STRIPES.map((stripe) => (
                                                <MenuItem key={stripe} value={stripe}>
                                                    {stripe}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 4 }}>
                                        <TextField
                                            label="Birth Year"
                                            type="number"
                                            fullWidth
                                            value={profile.birthYear || ''}
                                            onChange={handleChange('birthYear')}
                                            inputProps={{ min: 1900, max: new Date().getFullYear() }}
                                        />
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 4 }}>
                                        <TextField
                                            label="BJJ Experience (Yrs)"
                                            type="number"
                                            fullWidth
                                            value={profile.bjjExperience === undefined ? '' : profile.bjjExperience}
                                            onChange={handleChange('bjjExperience')}
                                            inputProps={{ min: 0, step: 0.5 }}
                                        />
                                    </Grid>
                                    <Grid size={{ xs: 12, sm: 4 }}>
                                        <TextField
                                            select
                                            label="Trainings / Week"
                                            fullWidth
                                            value={profile.trainingsPerWeek || ''}
                                            onChange={handleChange('trainingsPerWeek')}
                                        >
                                            {[1, 2, 3, 4, 5, 6, 7].map((num) => (
                                                <MenuItem key={num} value={num}>
                                                    {num} {num === 1 ? 'time' : 'times'}
                                                </MenuItem>
                                            ))}
                                        </TextField>
                                    </Grid>
                                    <Grid size={{ xs: 12 }}>
                                        <FormLabel component="legend">Training Preferences</FormLabel>
                                        <FormGroup row>
                                            <FormControlLabel
                                                control={
                                                    <Checkbox
                                                        checked={!!profile.giTraining}
                                                        onChange={handleChange('giTraining')}
                                                        name="giTraining"
                                                    />
                                                }
                                                label="Gi"
                                            />
                                            <FormControlLabel
                                                control={
                                                    <Checkbox
                                                        checked={!!profile.noGiTraining}
                                                        onChange={handleChange('noGiTraining')}
                                                        name="noGiTraining"
                                                    />
                                                }
                                                label="No-Gi"
                                            />
                                        </FormGroup>
                                    </Grid>
                                    <Grid size={{ xs: 12 }}>
                                        <TextField
                                            label="Training Notes / Journey"
                                            multiline
                                            rows={4}
                                            fullWidth
                                            value={profile.notes || ''}
                                            onChange={handleChange('notes')}
                                            placeholder="Keep track of your overall BJJ goals, favorite quotes, or general thoughts..."
                                        />
                                    </Grid>
                                </Grid>
                            </DialogContent>
                            <DialogActions>
                                <Button onClick={() => setIsEditDialogOpen(false)} color="inherit">
                                    Cancel
                                </Button>
                                <Button type="submit" variant="contained" color="primary" disabled={saving}>
                                    {saving ? 'Saving...' : 'Save Profile'}
                                </Button>
                            </DialogActions>
                        </form>
                    </Dialog>
                </Grid>

                {/* Right Column: Marked Techniques & Library Tracking */}
                <Grid size={{ xs: 12, md: 5 }}>
                    <Box sx={{ position: 'sticky', top: 24, display: 'flex', flexDirection: 'column', gap: 2.5 }}>
                        <TechniqueListSection
                            icon={<FavoriteRounded color="secondary" fontSize="small" />}
                            title="Favorites"
                            techniques={favoriteTechs}
                            expanded={favoritesExpanded}
                            onToggle={() => setFavoritesExpanded(!favoritesExpanded)}
                        />
                        <TechniqueListSection
                            icon={<SchoolRounded color="primary" fontSize="small" />}
                            title="Currently Learning"
                            techniques={learningTechs}
                            expanded={learningExpanded}
                            onToggle={() => setLearningExpanded(!learningExpanded)}
                        />
                        <TechniqueListSection
                            icon={<MenuBookRounded color="primary" fontSize="small" />}
                            title="To Learn"
                            techniques={toLearnTechs}
                            expanded={toLearnExpanded}
                            onToggle={() => setToLearnExpanded(!toLearnExpanded)}
                        />

                        {/* Library Study & Watch History Overview */}
                        <Paper
                            elevation={0}
                            sx={{
                                p: 3,
                                borderRadius: 6,
                                position: 'relative',
                                overflow: 'hidden',
                                bgcolor: theme.m3.surfaces.surfaceContainerLow,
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
                            <Box display="flex" alignItems="center" gap={1} mb={1}>
                                <FitnessCenterRounded color="primary" fontSize="small" />
                                <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                    Library Tracking
                                </Typography>
                            </Box>
                            <Typography variant="body2" color="text.secondary" sx={{ mb: 2 }}>
                                Study history and marked clips from the 6,500+ technique library.
                            </Typography>
                            <Box sx={{ display: 'flex', flexWrap: 'wrap', gap: 1, mb: 2.5 }}>
                                <Chip
                                    icon={<FavoriteRounded sx={{ fontSize: '0.9rem !important', color: '#D7195F !important' }} />}
                                    label={`${libraryFavoritesCount} Favorites`}
                                    size="small"
                                    variant="outlined"
                                />
                                <Chip
                                    icon={<SchoolRounded sx={{ fontSize: '0.9rem !important', color: '#64b5f6 !important' }} />}
                                    label={`${libraryLearningCount} Learning`}
                                    size="small"
                                    variant="outlined"
                                />
                                <Chip
                                    icon={<MenuBookRounded sx={{ fontSize: '0.9rem !important', color: '#ba68c8 !important' }} />}
                                    label={`${libraryToLearnCount} To Learn`}
                                    size="small"
                                    variant="outlined"
                                />
                                <Chip
                                    icon={<HistoryRounded sx={{ fontSize: '0.9rem !important', color: '#4caf50 !important' }} />}
                                    label={`${libraryHistoryCount} Watched`}
                                    size="small"
                                    variant="outlined"
                                />
                            </Box>
                            <Button
                                variant="outlined"
                                color="primary"
                                fullWidth
                                endIcon={<ArrowForwardRounded />}
                                onClick={() => navigate('/library')}
                            >
                                Open Video Library
                            </Button>
                        </Paper>
                    </Box>
                </Grid>
            </Grid>
        </Container>
    );
};

export default Profile;
