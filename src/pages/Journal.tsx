import { useState, useEffect } from 'react';
import {
    Typography,
    Box,
    Container,
    Paper,
    TextField,
    Button,
    CircularProgress,
    Alert,
    Grid,
    IconButton,
    List,
    Chip,
    Autocomplete,
    MenuItem,
    FormControlLabel,
    Switch,
    Rating,
    Dialog,
    DialogTitle,
    DialogContent,
    DialogContentText,
    DialogActions,
    useTheme,
} from '@mui/material';
import {
    EditRounded,
    DeleteOutlineRounded,
    AddRounded,
    ScheduleRounded,
    CalendarTodayRounded,
    BookRounded,
} from '@mui/icons-material';
import { useAuth } from '../context/AuthContext';
import { useTechniques } from '../context/TechniquesContext';
import { getJournalEntries, createJournalEntry, updateJournalEntry, deleteJournalEntry } from '../services/db';
import type { JournalEntry, Technique, SessionType } from '../types';

const SESSION_TYPES: SessionType[] = ['Regular class', 'Private class', 'Open mat', 'Seminar', 'Camp', 'Competition'];

const Journal = () => {
    const theme = useTheme();
    const { currentUser } = useAuth();
    const { techniques: allTechniques, loadTechniques } = useTechniques();

    const [entries, setEntries] = useState<JournalEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState('');

    // Form state
    const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
    const [time, setTime] = useState('');
    const [isGi, setIsGi] = useState(true);
    const [length, setLength] = useState<number | ''>(90);
    const [sessionType, setSessionType] = useState<SessionType>('Regular class');
    const [intensity, setIntensity] = useState<number | null>(3);
    const [comment, setComment] = useState('');
    const [selectedTechniques, setSelectedTechniques] = useState<Technique[]>([]);
    const [submitting, setSubmitting] = useState(false);

    // Edit & Delete state
    const [editingId, setEditingId] = useState<string | null>(null);
    const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
    const [entryToDelete, setEntryToDelete] = useState<string | null>(null);
    const [formDialogOpen, setFormDialogOpen] = useState(false);

    useEffect(() => {
        const fetchData = async () => {
            if (!currentUser) return;
            try {
                setLoading(true);
                loadTechniques();
                const entriesData = await getJournalEntries(currentUser.uid);
                setEntries(entriesData);
            } catch (err) {
                console.error(err);
                setError('Failed to load journal data');
            } finally {
                setLoading(false);
            }
        };

        fetchData();
    }, [currentUser, loadTechniques]);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!currentUser) return;

        try {
            setSubmitting(true);
            setError('');

            const entryData = {
                date,
                time,
                isGi,
                length: length || undefined,
                sessionType,
                intensity: intensity || undefined,
                comment,
                techniqueIds: selectedTechniques.map((t) => t.id),
            };

            if (editingId) {
                await updateJournalEntry(currentUser.uid, editingId, entryData);
                setEntries((prev) =>
                    prev.map((entry) => (entry.id === editingId ? { ...entry, ...entryData } : entry))
                );
            } else {
                const newId = await createJournalEntry(currentUser.uid, entryData);
                setEntries((prev) => [{ id: newId, userId: currentUser.uid, ...entryData }, ...prev]);
            }

            handleCancelEdit();
        } catch (err) {
            console.error(err);
            setError(editingId ? 'Failed to update journal entry' : 'Failed to save journal entry');
        } finally {
            setSubmitting(false);
        }
    };

    const handleEditClick = (entry: JournalEntry) => {
        setEditingId(entry.id);
        setDate(entry.date);
        setTime(entry.time || '');
        setIsGi(entry.isGi !== false);
        setLength(entry.length || '');
        setSessionType(entry.sessionType || 'Regular class');
        setIntensity(entry.intensity || null);
        setComment(entry.comment || '');

        if (entry.techniqueIds && entry.techniqueIds.length > 0) {
            const techs = entry.techniqueIds
                .map((id) => allTechniques.find((t) => t.id === id))
                .filter((t): t is Technique => t !== undefined);
            setSelectedTechniques(techs);
        } else {
            setSelectedTechniques([]);
        }
        setFormDialogOpen(true);
    };

    const handleCancelEdit = () => {
        setEditingId(null);
        setDate(new Date().toISOString().split('T')[0]);
        setTime('');
        setComment('');
        setSelectedTechniques([]);
        setLength(90);
        setIntensity(3);
        setIsGi(true);
        setSessionType('Regular class');
        setError('');
        setFormDialogOpen(false);
    };

    const handleDeleteClick = (id: string) => {
        setEntryToDelete(id);
        setDeleteDialogOpen(true);
    };

    const confirmDelete = async () => {
        if (!currentUser || !entryToDelete) return;

        try {
            await deleteJournalEntry(currentUser.uid, entryToDelete);
            setEntries((prev) => prev.filter((entry) => entry.id !== entryToDelete));
            setDeleteDialogOpen(false);
            setEntryToDelete(null);

            if (editingId === entryToDelete) {
                handleCancelEdit();
            }
        } catch (err) {
            console.error(err);
            setError('Failed to delete journal entry');
        }
    };

    const getTechniqueName = (id: string) => {
        const t = allTechniques.find((tech) => tech.id === id);
        return t ? t.name : 'Unknown Technique';
    };

    if (loading) {
        return (
            <Box display="flex" justifyContent="center" mt={10}>
                <CircularProgress />
            </Box>
        );
    }

    return (
        <Container maxWidth="md">
            {/* Expressive Page Header */}
            <Box
                display="flex"
                justifyContent="space-between"
                alignItems={{ xs: 'flex-start', sm: 'center' }}
                flexWrap="wrap"
                gap={2}
                mb={3.5}
            >
                <Box>
                    <Typography variant="h1" sx={{ fontSize: { xs: '1.45rem', md: '1.7rem' } }}>
                        Training Journal
                    </Typography>
                    <Typography variant="body2" color="text.secondary" sx={{ mt: 0.25 }}>
                        {entries.length === 0
                            ? 'Track your mat hours, sparring intensity, and techniques.'
                            : `${entries.length} ${entries.length === 1 ? 'session' : 'sessions'} logged`}
                    </Typography>
                </Box>
                <Button
                    variant="contained"
                    color="primary"
                    size="large"
                    startIcon={<AddRounded />}
                    onClick={() => {
                        handleCancelEdit();
                        setFormDialogOpen(true);
                    }}
                >
                    Add Session
                </Button>
            </Box>

            {/* Session Form Dialog */}
            <Dialog open={formDialogOpen} onClose={handleCancelEdit} maxWidth="sm" fullWidth>
                <form onSubmit={handleSubmit}>
                    <DialogTitle>{editingId ? 'Edit Session' : 'Log Training Session'}</DialogTitle>
                    <DialogContent dividers>
                        {error && (
                            <Alert severity="error" sx={{ mb: 2 }}>
                                {error}
                            </Alert>
                        )}

                        <Box sx={{ mt: 0.5 }}>
                            <Grid container spacing={2}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        label="Date"
                                        type="date"
                                        fullWidth
                                        margin="dense"
                                        value={date}
                                        onChange={(e) => setDate(e.target.value)}
                                        required
                                        InputLabelProps={{ shrink: true }}
                                    />
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        label="Time"
                                        type="time"
                                        fullWidth
                                        margin="dense"
                                        value={time}
                                        onChange={(e) => setTime(e.target.value)}
                                        InputLabelProps={{ shrink: true }}
                                    />
                                </Grid>
                            </Grid>

                            <Grid container spacing={2} sx={{ mt: 1, mb: 1.5 }}>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        select
                                        label="Session Type"
                                        fullWidth
                                        value={sessionType}
                                        onChange={(e) => setSessionType(e.target.value as SessionType)}
                                    >
                                        {SESSION_TYPES.map((type) => (
                                            <MenuItem key={type} value={type}>
                                                {type}
                                            </MenuItem>
                                        ))}
                                    </TextField>
                                </Grid>
                                <Grid size={{ xs: 12, sm: 6 }}>
                                    <TextField
                                        label="Length (min)"
                                        type="number"
                                        fullWidth
                                        value={length}
                                        onChange={(e) => setLength(e.target.value === '' ? '' : Number(e.target.value))}
                                        inputProps={{ min: 0, step: 15 }}
                                    />
                                </Grid>
                            </Grid>

                            <Box
                                sx={{
                                    display: 'flex',
                                    alignItems: 'center',
                                    justifyContent: 'space-between',
                                    flexWrap: 'wrap',
                                    gap: 1.5,
                                    px: 2,
                                    py: 1.25,
                                    mb: 2,
                                    mt: 1,
                                    borderRadius: 4,
                                    bgcolor: theme.m3.surfaces.surfaceContainer,
                                }}
                            >
                                <FormControlLabel
                                    control={
                                        <Switch
                                            checked={isGi}
                                            onChange={(e) => setIsGi(e.target.checked)}
                                            color="primary"
                                        />
                                    }
                                    label={isGi ? 'Gi' : 'No-Gi'}
                                    sx={{ m: 0 }}
                                />

                                <Box sx={{ display: 'flex', alignItems: 'center', gap: 1.5 }}>
                                    <Typography variant="subtitle2" color="text.secondary">
                                        Intensity
                                    </Typography>
                                    <Rating
                                        name="intensity"
                                        value={intensity}
                                        onChange={(_, newValue) => setIntensity(newValue)}
                                    />
                                </Box>
                            </Box>

                            <Autocomplete
                                multiple
                                options={allTechniques}
                                getOptionLabel={(option) => option.name}
                                value={selectedTechniques}
                                onChange={(_, newValue) => setSelectedTechniques(newValue)}
                                renderInput={(params) => (
                                    <TextField
                                        {...params}
                                        variant="outlined"
                                        label="Techniques Covered"
                                        placeholder="Search techniques..."
                                        margin="dense"
                                    />
                                )}
                                sx={{ mb: 1.5 }}
                            />

                            <TextField
                                label="Notes / Comments"
                                multiline
                                rows={4}
                                fullWidth
                                margin="dense"
                                value={comment}
                                onChange={(e) => setComment(e.target.value)}
                                placeholder="What went well? What needs work?"
                            />
                        </Box>
                    </DialogContent>
                    <DialogActions>
                        <Button onClick={handleCancelEdit} color="inherit" disabled={submitting}>
                            Cancel
                        </Button>
                        <Button type="submit" variant="contained" color="primary" disabled={submitting}>
                            {submitting ? 'Saving...' : editingId ? 'Update Entry' : 'Save Entry'}
                        </Button>
                    </DialogActions>
                </form>
            </Dialog>

            {/* Journal Entries List */}
            <Box>
                {entries.length === 0 ? (
                    <Paper
                        elevation={0}
                        sx={{
                            p: 5,
                            textAlign: 'center',
                            borderRadius: 6,
                            bgcolor: theme.m3.surfaces.surfaceContainerLow,
                            border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                        }}
                    >
                        <BookRounded sx={{ fontSize: 48, color: 'primary.main', opacity: 0.7, mb: 1.5 }} />
                        <Typography variant="h6" gutterBottom>
                            No journal entries yet
                        </Typography>
                        <Typography variant="body2" color="text.secondary" sx={{ mb: 2.5 }}>
                            Start logging your training sessions to build your mat history.
                        </Typography>
                        <Button
                            variant="contained"
                            color="primary"
                            startIcon={<AddRounded />}
                            onClick={() => {
                                handleCancelEdit();
                                setFormDialogOpen(true);
                            }}
                        >
                            Log Your First Session
                        </Button>
                    </Paper>
                ) : (
                    <List sx={{ p: 0, display: 'flex', flexDirection: 'column', gap: 2 }}>
                        {entries.map((entry) => (
                            <Paper
                                key={entry.id}
                                elevation={0}
                                sx={{
                                    p: { xs: 2.25, sm: 3 },
                                    borderRadius: 6,
                                    bgcolor: theme.m3.surfaces.surfaceContainerLow,
                                    border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                                    position: 'relative',
                                    overflow: 'hidden',
                                    '&::before': {
                                        content: '""',
                                        position: 'absolute',
                                        left: 0,
                                        top: 18,
                                        bottom: 18,
                                        width: 4,
                                        borderRadius: '0 4px 4px 0',
                                        background: theme.m3.gradients.primary,
                                    },
                                }}
                            >
                                <Box display="flex" justifyContent="space-between" alignItems="flex-start" gap={1} mb={1.75} pl={1}>
                                    <Box display="flex" alignItems="center" gap={1} flexWrap="wrap">
                                        <CalendarTodayRounded fontSize="small" color="primary" sx={{ fontSize: '1rem' }} />
                                        <Typography variant="h6" sx={{ fontWeight: 700 }}>
                                            {new Date(entry.date).toLocaleDateString(undefined, {
                                                weekday: 'short',
                                                year: 'numeric',
                                                month: 'short',
                                                day: 'numeric',
                                            })}
                                        </Typography>
                                        {entry.time && (
                                            <Chip
                                                icon={<ScheduleRounded sx={{ fontSize: '0.85rem !important' }} />}
                                                label={entry.time}
                                                size="small"
                                                sx={{
                                                    height: 24,
                                                    bgcolor: theme.m3.surfaces.surfaceContainerHigh,
                                                }}
                                            />
                                        )}
                                    </Box>
                                    <Box sx={{ display: 'flex', gap: 0.5, flexShrink: 0 }}>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleEditClick(entry)}
                                            aria-label="Edit session"
                                            sx={{
                                                bgcolor: theme.m3.surfaces.surfaceContainer,
                                                color: 'primary.main',
                                            }}
                                        >
                                            <EditRounded fontSize="small" />
                                        </IconButton>
                                        <IconButton
                                            size="small"
                                            onClick={() => handleDeleteClick(entry.id)}
                                            aria-label="Delete session"
                                            sx={{
                                                bgcolor: theme.m3.surfaces.surfaceContainer,
                                                color: 'error.main',
                                            }}
                                        >
                                            <DeleteOutlineRounded fontSize="small" />
                                        </IconButton>
                                    </Box>
                                </Box>

                                <Box display="flex" flexWrap="wrap" gap={1} mb={entry.techniqueIds?.length || entry.comment ? 2 : 0} pl={1}>
                                    <Chip
                                        size="small"
                                        label={entry.isGi !== false ? 'Gi' : 'No-Gi'}
                                        color={entry.isGi !== false ? 'primary' : 'secondary'}
                                        variant="outlined"
                                    />
                                    {entry.sessionType && (
                                        <Chip
                                            size="small"
                                            label={entry.sessionType}
                                            sx={{ bgcolor: theme.m3.surfaces.surfaceContainerHigh }}
                                        />
                                    )}
                                    {entry.length && (
                                        <Chip
                                            size="small"
                                            label={`${entry.length} min`}
                                            sx={{ bgcolor: theme.m3.surfaces.surfaceContainerHigh }}
                                        />
                                    )}
                                    {entry.intensity && (
                                        <Chip
                                            size="small"
                                            icon={
                                                <Rating
                                                    value={entry.intensity}
                                                    readOnly
                                                    size="small"
                                                    max={5}
                                                    sx={{ fontSize: '0.95rem', ml: 0.75 }}
                                                />
                                            }
                                            label="Intensity"
                                            variant="outlined"
                                            sx={{ '& .MuiChip-icon': { color: 'gold' } }}
                                        />
                                    )}
                                </Box>

                                {entry.techniqueIds && entry.techniqueIds.length > 0 && (
                                    <Box display="flex" flexWrap="wrap" gap={0.75} mb={entry.comment ? 2 : 0} pl={1}>
                                        {entry.techniqueIds.map((id) => (
                                            <Chip key={id} label={getTechniqueName(id)} size="small" variant="outlined" />
                                        ))}
                                    </Box>
                                )}

                                {entry.comment && (
                                    <Typography
                                        variant="body1"
                                        color="text.secondary"
                                        sx={{
                                            whiteSpace: 'pre-line',
                                            pl: 1,
                                            lineHeight: 1.65,
                                        }}
                                    >
                                        {entry.comment}
                                    </Typography>
                                )}
                            </Paper>
                        ))}
                    </List>
                )}
            </Box>

            {/* Delete Confirmation Dialog */}
            <Dialog open={deleteDialogOpen} onClose={() => setDeleteDialogOpen(false)}>
                <DialogTitle>Delete Journal Entry</DialogTitle>
                <DialogContent>
                    <DialogContentText>
                        Are you sure you want to delete this training session? This action cannot be undone.
                    </DialogContentText>
                </DialogContent>
                <DialogActions>
                    <Button onClick={() => setDeleteDialogOpen(false)} color="inherit">
                        Cancel
                    </Button>
                    <Button onClick={confirmDelete} color="error" variant="contained">
                        Delete
                    </Button>
                </DialogActions>
            </Dialog>
        </Container>
    );
};

export default Journal;
