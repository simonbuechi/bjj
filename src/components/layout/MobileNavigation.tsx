import { Box, ButtonBase, Typography, useTheme } from '@mui/material';
import {
    HomeRounded,
    VideoLibraryRounded,
    MenuBookRounded,
    BookRounded,
    PersonRounded,
} from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const MobileNavigation = () => {
    const theme = useTheme();
    const navigate = useNavigate();
    const location = useLocation();
    const { currentUser } = useAuth();
    const isDark = theme.palette.mode === 'dark';

    if (!currentUser) return null;

    const items = [
        { label: 'Home', path: '/', icon: <HomeRounded />, match: (p: string) => p === '/' },
        { label: 'Library', path: '/library', icon: <VideoLibraryRounded />, match: (p: string) => p.startsWith('/library') },
        { label: 'Techniques', path: '/techniques', icon: <MenuBookRounded />, match: (p: string) => p.startsWith('/techniques') },
        { label: 'Journal', path: '/journal', icon: <BookRounded />, match: (p: string) => p.startsWith('/journal') },
        { label: 'Profile', path: '/profile', icon: <PersonRounded />, match: (p: string) => p.startsWith('/profile') },
    ];

    return (
        <Box
            component="nav"
            aria-label="Mobile navigation"
            sx={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                display: { xs: 'flex', md: 'none' },
                alignItems: 'center',
                justifyContent: 'space-around',
                px: 1,
                pt: 1,
                pb: 'calc(10px + env(safe-area-inset-bottom, 0px))',
                zIndex: 1100,
                bgcolor: isDark
                    ? 'rgba(28, 22, 33, 0.90)'
                    : 'rgba(247, 241, 248, 0.92)',
                backdropFilter: 'blur(18px)',
                WebkitBackdropFilter: 'blur(18px)',
                borderTop: `1px solid ${theme.m3.surfaces.outlineVariant}`,
            }}
        >
            {items.map((item) => {
                const active = item.match(location.pathname);
                return (
                    <ButtonBase
                        key={item.label}
                        onClick={() => navigate(item.path)}
                        sx={{
                            flex: 1,
                            display: 'flex',
                            flexDirection: 'column',
                            alignItems: 'center',
                            gap: 0.4,
                            py: 0.25,
                            borderRadius: 3,
                            color: active ? 'text.primary' : 'text.secondary',
                        }}
                    >
                        <Box
                            sx={{
                                width: 50,
                                height: 28,
                                borderRadius: 9999,
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                background: active
                                    ? isDark
                                        ? theme.m3.gradients.primarySoftDark
                                        : theme.m3.gradients.primarySoftLight
                                    : 'transparent',
                                color: active ? 'primary.main' : 'inherit',
                                transition: `all ${theme.m3.motion.expressiveFast}`,
                                '& .MuiSvgIcon-root': {
                                    fontSize: '1.2rem',
                                },
                            }}
                        >
                            {item.icon}
                        </Box>
                        <Typography
                            variant="caption"
                            sx={{
                                fontSize: '0.68rem',
                                fontWeight: active ? 700 : 500,
                                lineHeight: 1.15,
                                color: active ? 'text.primary' : 'text.secondary',
                            }}
                        >
                            {item.label}
                        </Typography>
                    </ButtonBase>
                );
            })}
        </Box>
    );
};

export default MobileNavigation;
