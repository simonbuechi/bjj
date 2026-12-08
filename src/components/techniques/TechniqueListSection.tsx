import { Typography, Box, Paper, List, ListItem, Chip, IconButton, Collapse, Divider, useTheme } from '@mui/material';
import { ExpandLessRounded, ExpandMoreRounded } from '@mui/icons-material';
import { Link as RouterLink } from 'react-router-dom';
import type { Technique } from '../../types';
import type { ReactNode } from 'react';

interface TechniqueListSectionProps {
    icon: ReactNode;
    title: string;
    techniques: Technique[];
    expanded: boolean;
    onToggle: () => void;
}

const TechniqueListSection = ({ icon, title, techniques, expanded, onToggle }: TechniqueListSectionProps) => {
    const theme = useTheme();

    return (
        <Paper
            elevation={0}
            sx={{
                p: 2.5,
                borderRadius: 6,
                bgcolor: theme.m3.surfaces.surfaceContainerLow,
                border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
            }}
        >
            <Box
                display="flex"
                justifyContent="space-between"
                alignItems="center"
                onClick={onToggle}
                sx={{ cursor: 'pointer', userSelect: 'none' }}
            >
                <Box display="flex" alignItems="center" gap={1}>
                    {icon}
                    <Typography variant="h6" sx={{ fontWeight: 700 }}>
                        {title}
                    </Typography>
                    <Chip
                        label={techniques.length}
                        size="small"
                        sx={{
                            height: 22,
                            fontWeight: 700,
                            fontSize: '0.72rem',
                            bgcolor: theme.m3.surfaces.surfaceContainerHigh,
                            color: 'text.primary',
                        }}
                    />
                </Box>
                <IconButton
                    size="small"
                    aria-label={expanded ? `Collapse ${title}` : `Expand ${title}`}
                    sx={{
                        bgcolor: theme.m3.surfaces.surfaceContainer,
                        width: 32,
                        height: 32,
                    }}
                >
                    {expanded ? <ExpandLessRounded fontSize="small" /> : <ExpandMoreRounded fontSize="small" />}
                </IconButton>
            </Box>
            <Collapse in={expanded}>
                <Box mt={2}>
                    <Divider sx={{ mb: 1.5 }} />
                    {techniques.length === 0 ? (
                        <Typography variant="body2" color="text.secondary" sx={{ py: 1 }}>
                            No techniques in this category yet.
                        </Typography>
                    ) : (
                        <List disablePadding sx={{ display: 'flex', flexDirection: 'column', gap: 0.5 }}>
                            {techniques.map((tech) => (
                                <ListItem
                                    key={tech.id}
                                    component={RouterLink}
                                    to={`/techniques/${tech.id}`}
                                    dense
                                    sx={{
                                        px: 1.25,
                                        py: 0.85,
                                        color: 'inherit',
                                        textDecoration: 'none',
                                        borderRadius: 3,
                                        display: 'flex',
                                        justifyContent: 'flex-start',
                                        alignItems: 'center',
                                        gap: 1.5,
                                        transition: `background-color ${theme.m3.motion.expressiveFast}`,
                                        '&:hover': {
                                            bgcolor: theme.m3.surfaces.surfaceContainerHigh,
                                        },
                                    }}
                                >
                                    <Chip
                                        label={tech.type}
                                        size="small"
                                        variant="outlined"
                                        color="primary"
                                        sx={{
                                            flexShrink: 0,
                                            minWidth: 78,
                                            pointerEvents: 'none',
                                        }}
                                    />
                                    <Typography
                                        variant="body2"
                                        sx={{
                                            fontWeight: 500,
                                            mr: 1,
                                            overflow: 'hidden',
                                            textOverflow: 'ellipsis',
                                            whiteSpace: 'nowrap',
                                        }}
                                    >
                                        {tech.name}
                                    </Typography>
                                </ListItem>
                            ))}
                        </List>
                    )}
                </Box>
            </Collapse>
        </Paper>
    );
};

export default TechniqueListSection;
