import { Card, CardActionArea, CardContent, Typography, Chip, Box, Tooltip, useTheme } from '@mui/material';
import { PlayCircleOutline, Link as LinkIcon, ArrowOutwardRounded } from '@mui/icons-material';
import { useNavigate } from 'react-router-dom';
import type { Technique, UserProfile } from '../../types';
import MarkerIcons from './MarkerIcons';

interface TechniqueCardProps {
    technique: Technique;
    userProfile?: UserProfile | null;
}

const TechniqueCard = ({ technique, userProfile }: TechniqueCardProps) => {
    const theme = useTheme();
    const navigate = useNavigate();
    const markerStatus = userProfile?.markedTechniques?.[technique.id];
    const isDark = theme.palette.mode === 'dark';

    return (
        <Card
            sx={{
                height: '100%',
                display: 'flex',
                flexDirection: 'column',
                position: 'relative',
                overflow: 'hidden',
                '&:hover': {
                    transform: 'translateY(-3px)',
                    borderColor: isDark ? 'rgba(230, 153, 255, 0.5)' : 'rgba(145, 35, 166, 0.4)',
                    boxShadow: isDark
                        ? '0 12px 28px -8px rgba(0, 0, 0, 0.55)'
                        : '0 12px 28px -8px rgba(145, 35, 166, 0.14)',
                    '& .card-arrow': {
                        opacity: 1,
                        transform: 'translate(2px, -2px)',
                    },
                },
            }}
        >
            <CardActionArea
                onClick={() => navigate(`/techniques/${technique.id}`)}
                sx={{
                    flexGrow: 1,
                    display: 'flex',
                    flexDirection: 'column',
                    alignItems: 'stretch',
                }}
            >
                <CardContent
                    sx={{
                        height: '100%',
                        width: '100%',
                        p: 2.75,
                        display: 'flex',
                        flexDirection: 'column',
                        flexGrow: 1,
                    }}
                >
                    <Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', mb: 1.75 }}>
                        <Chip
                            label={technique.type}
                            size="small"
                            color="primary"
                            variant="outlined"
                        />
                        <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75, color: 'text.secondary' }}>
                            {technique.videos && technique.videos.length > 0 && (
                                <Tooltip title="Has Video">
                                    <PlayCircleOutline fontSize="small" sx={{ opacity: 0.8 }} />
                                </Tooltip>
                            )}
                            {technique.resources && technique.resources.length > 0 && (
                                <Tooltip title="Has External Link">
                                    <LinkIcon fontSize="small" sx={{ opacity: 0.8 }} />
                                </Tooltip>
                            )}
                            <ArrowOutwardRounded
                                className="card-arrow"
                                fontSize="small"
                                sx={{
                                    opacity: 0.35,
                                    color: 'primary.main',
                                    transition: `all ${theme.m3.motion.expressiveFast}`,
                                }}
                            />
                        </Box>
                    </Box>

                    <Typography
                        gutterBottom
                        variant="h6"
                        component="div"
                        sx={{
                            fontWeight: 700,
                            mb: 1,
                            lineHeight: 1.3,
                        }}
                    >
                        {technique.name}
                    </Typography>

                    <Typography
                        variant="body2"
                        color="text.secondary"
                        sx={{
                            display: '-webkit-box',
                            WebkitLineClamp: 3,
                            WebkitBoxOrient: 'vertical',
                            overflow: 'hidden',
                            flexGrow: 1,
                            mb: markerStatus ? 2 : 0,
                        }}
                    >
                        {technique.description}
                    </Typography>

                    {markerStatus && (
                        <Box
                            sx={{
                                display: 'flex',
                                justifyContent: 'flex-end',
                                pt: 1.5,
                                borderTop: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                            }}
                        >
                            <MarkerIcons status={markerStatus} />
                        </Box>
                    )}
                </CardContent>
            </CardActionArea>
        </Card>
    );
};

export default TechniqueCard;
