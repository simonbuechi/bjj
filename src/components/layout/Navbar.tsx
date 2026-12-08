import {
    AppBar,
    Toolbar,
    Typography,
    Box,
    IconButton,
    Tooltip,
    ButtonBase,
    useTheme,
    Divider,
} from '@mui/material';
import {
    DarkModeRounded,
    LightModeRounded,
    LogoutRounded,
    HomeRounded,
    VideoLibraryRounded,
    MenuBookRounded,
    BookRounded,
    PersonRounded,
} from '@mui/icons-material';
import { Link as RouterLink, useLocation, useNavigate } from 'react-router-dom';
import { useAppTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';

export const RAIL_WIDTH = 92;

const Navbar = () => {
    const theme = useTheme();
    const { mode, toggleColorMode } = useAppTheme();
    const { currentUser, logout } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();
    const isDark = mode === 'dark';

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error('Failed to log out', error);
        }
    };

    if (!currentUser) {
        return (
            <AppBar
                position="sticky"
                elevation={0}
                sx={{
                    bgcolor: isDark
                        ? 'rgba(20, 16, 23, 0.82)'
                        : 'rgba(252, 248, 252, 0.84)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    borderBottom: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                    color: 'text.primary',
                }}
            >
                <Toolbar sx={{ minHeight: 64, px: { xs: 2, md: 4 }, justifyContent: 'space-between' }}>
                    <Box
                        component={RouterLink}
                        to="/"
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.25,
                            textDecoration: 'none',
                        }}
                    >
                        <Box
                            component="img"
                            src={`${import.meta.env.BASE_URL}logo.webp`}
                            alt="BJJ Amigo Logo"
                            sx={{ height: 32, width: 32, objectFit: 'contain' }}
                        />
                        <Typography
                            variant="h6"
                            sx={{
                                fontFamily: '"Plus Jakarta Sans", sans-serif',
                                fontWeight: 800,
                                letterSpacing: '-0.025em',
                                background: theme.m3.gradients.primary,
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                            }}
                        >
                            BJJ Amigo
                        </Typography>
                    </Box>

                    <Tooltip title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}>
                        <IconButton
                            onClick={toggleColorMode}
                            size="small"
                            aria-label="Toggle color mode"
                            sx={{
                                width: 40,
                                height: 40,
                                bgcolor: theme.m3.surfaces.surfaceContainer,
                                color: 'text.primary',
                                '&:hover': {
                                    bgcolor: theme.m3.surfaces.surfaceContainerHigh,
                                },
                            }}
                        >
                            {isDark ? <LightModeRounded fontSize="small" /> : <DarkModeRounded fontSize="small" />}
                        </IconButton>
                    </Tooltip>
                </Toolbar>
            </AppBar>
        );
    }

    const navItems = [
        { title: 'Home', path: '/', icon: <HomeRounded />, match: (p: string) => p === '/' },
        { title: 'Library', path: '/library', icon: <VideoLibraryRounded />, match: (p: string) => p.startsWith('/library') },
        { title: 'Techniques', path: '/techniques', icon: <MenuBookRounded />, match: (p: string) => p.startsWith('/techniques') },
        { title: 'Journal', path: '/journal', icon: <BookRounded />, match: (p: string) => p.startsWith('/journal') },
        { title: 'Profile', path: '/profile', icon: <PersonRounded />, match: (p: string) => p.startsWith('/profile') },
    ];

    return (
        <>
            {/* Desktop Material 3 Expressive Navigation Rail */}
            <Box
                component="nav"
                aria-label="Primary navigation"
                sx={{
                    display: { xs: 'none', md: 'flex' },
                    flexDirection: 'column',
                    alignItems: 'center',
                    position: 'fixed',
                    top: 0,
                    left: 0,
                    bottom: 0,
                    width: RAIL_WIDTH,
                    py: 2.5,
                    px: 1.25,
                    zIndex: 1100,
                    bgcolor: theme.m3.surfaces.surfaceContainerLow,
                    borderRight: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                }}
            >
                {/* Brand Logo */}
                <Tooltip title="BJJ Amigo — Home" placement="right">
                    <ButtonBase
                        component={RouterLink}
                        to="/"
                        sx={{
                            width: 52,
                            height: 52,
                            borderRadius: '18px',
                            mb: 3,
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            background: isDark
                                ? theme.m3.gradients.primarySoftDark
                                : theme.m3.gradients.primarySoftLight,
                            border: `1.5px solid ${isDark ? 'rgba(230, 153, 255, 0.25)' : 'rgba(145, 35, 166, 0.18)'}`,
                            transition: `transform ${theme.m3.motion.expressiveSpring}, box-shadow ${theme.m3.motion.expressiveFast}`,
                            '&:hover': {
                                transform: 'scale(1.06)',
                                boxShadow: isDark
                                    ? '0 6px 18px rgba(215, 25, 95, 0.28)'
                                    : '0 6px 18px rgba(145, 35, 166, 0.18)',
                            },
                        }}
                    >
                        <Box
                            component="img"
                            src={`${import.meta.env.BASE_URL}logo.webp`}
                            alt="BJJ Amigo Logo"
                            sx={{ height: 32, width: 32, objectFit: 'contain' }}
                        />
                    </ButtonBase>
                </Tooltip>

                {/* Navigation Destinations */}
                <Box
                    sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        alignItems: 'center',
                        gap: 1.25,
                        flexGrow: 1,
                        width: '100%',
                    }}
                >
                    {navItems.map((item) => {
                        const active = item.match(location.pathname);
                        return (
                            <ButtonBase
                                key={item.title}
                                component={RouterLink}
                                to={item.path}
                                sx={{
                                    width: '100%',
                                    display: 'flex',
                                    flexDirection: 'column',
                                    alignItems: 'center',
                                    gap: 0.5,
                                    py: 0.5,
                                    borderRadius: 3,
                                    color: active ? 'text.primary' : 'text.secondary',
                                    textDecoration: 'none',
                                    '&:hover .nav-pill': {
                                        bgcolor: active
                                            ? undefined
                                            : theme.m3.surfaces.surfaceContainerHigh,
                                        transform: 'scale(1.04)',
                                    },
                                }}
                            >
                                <Box
                                    className="nav-pill"
                                    sx={{
                                        width: 54,
                                        height: 32,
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
                                        fontSize: '0.72rem',
                                        fontWeight: active ? 700 : 500,
                                        letterSpacing: '0.01em',
                                        color: active ? 'text.primary' : 'text.secondary',
                                        lineHeight: 1.2,
                                    }}
                                >
                                    {item.title}
                                </Typography>
                            </ButtonBase>
                        );
                    })}
                </Box>

                {/* Rail Bottom Utility Actions */}
                <Divider sx={{ width: 40, my: 1.5 }} />
                <Box sx={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 1 }}>
                    <Tooltip title={isDark ? 'Switch to Light Mode' : 'Switch to Dark Mode'} placement="right">
                        <IconButton
                            onClick={toggleColorMode}
                            aria-label="Toggle color mode"
                            sx={{
                                width: 44,
                                height: 44,
                                bgcolor: theme.m3.surfaces.surfaceContainer,
                                color: 'text.primary',
                                '&:hover': {
                                    bgcolor: theme.m3.surfaces.surfaceContainerHigh,
                                },
                            }}
                        >
                            {isDark ? <LightModeRounded fontSize="small" /> : <DarkModeRounded fontSize="small" />}
                        </IconButton>
                    </Tooltip>

                    {currentUser && (
                        <Tooltip title="Log out" placement="right">
                            <IconButton
                                onClick={handleLogout}
                                aria-label="Logout"
                                sx={{
                                    width: 44,
                                    height: 44,
                                    color: 'text.secondary',
                                    '&:hover': {
                                        bgcolor: 'rgba(215, 25, 95, 0.12)',
                                        color: 'secondary.main',
                                    },
                                }}
                            >
                                <LogoutRounded fontSize="small" />
                            </IconButton>
                        </Tooltip>
                    )}
                </Box>
            </Box>

            {/* Mobile Translucent Top App Bar */}
            <AppBar
                position="sticky"
                elevation={0}
                sx={{
                    display: { xs: 'block', md: 'none' },
                    bgcolor: isDark
                        ? 'rgba(20, 16, 23, 0.82)'
                        : 'rgba(252, 248, 252, 0.84)',
                    backdropFilter: 'blur(16px)',
                    WebkitBackdropFilter: 'blur(16px)',
                    borderBottom: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                    color: 'text.primary',
                }}
            >
                <Toolbar sx={{ minHeight: 60, px: 2, justifyContent: 'space-between' }}>
                    <Box
                        component={RouterLink}
                        to="/"
                        sx={{
                            display: 'flex',
                            alignItems: 'center',
                            gap: 1.25,
                            textDecoration: 'none',
                        }}
                    >
                        <Box
                            component="img"
                            src={`${import.meta.env.BASE_URL}logo.webp`}
                            alt="BJJ Amigo Logo"
                            sx={{ height: 30, width: 30, objectFit: 'contain' }}
                        />
                        <Typography
                            variant="h6"
                            sx={{
                                fontFamily: '"Plus Jakarta Sans", sans-serif',
                                fontWeight: 800,
                                letterSpacing: '-0.025em',
                                background: theme.m3.gradients.primary,
                                WebkitBackgroundClip: 'text',
                                WebkitTextFillColor: 'transparent',
                            }}
                        >
                            BJJ Amigo
                        </Typography>
                    </Box>

                    <Box sx={{ display: 'flex', alignItems: 'center', gap: 0.75 }}>
                        <Tooltip title={isDark ? 'Light Mode' : 'Dark Mode'}>
                            <IconButton
                                onClick={toggleColorMode}
                                size="small"
                                aria-label="Toggle color mode"
                                sx={{
                                    width: 38,
                                    height: 38,
                                    bgcolor: theme.m3.surfaces.surfaceContainer,
                                    color: 'text.primary',
                                }}
                            >
                                {isDark ? <LightModeRounded fontSize="small" /> : <DarkModeRounded fontSize="small" />}
                            </IconButton>
                        </Tooltip>
                    </Box>
                </Toolbar>
            </AppBar>
        </>
    );
};

export default Navbar;
