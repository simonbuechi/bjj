import { Outlet } from 'react-router-dom';
import { Box, useTheme } from '@mui/material';
import Navbar, { RAIL_WIDTH } from './Navbar';
import Footer from './Footer';
import MobileNavigation from './MobileNavigation';
import OfflineBanner from '../common/OfflineBanner';
import { useAuth } from '../../context/AuthContext';

const Layout = () => {
    const theme = useTheme();
    const isDark = theme.palette.mode === 'dark';
    const { currentUser } = useAuth();

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                minHeight: '100vh',
                bgcolor: 'background.default',
                position: 'relative',
                backgroundImage: isDark
                    ? theme.m3.gradients.heroGlowDark
                    : theme.m3.gradients.heroGlowLight,
                backgroundRepeat: 'no-repeat',
                backgroundSize: '100% 420px',
            }}
        >
            <Navbar />
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    flexGrow: 1,
                    ml: currentUser ? { xs: 0, md: `${RAIL_WIDTH}px` } : 0,
                    minWidth: 0,
                }}
            >
                <OfflineBanner />
                <Box
                    component="main"
                    sx={{
                        flexGrow: 1,
                        py: { xs: 2.5, md: 4 },
                        pb: currentUser ? { xs: 11, md: 5 } : { xs: 4, md: 5 },
                    }}
                >
                    <Outlet />
                </Box>
                <Footer />
            </Box>
            <MobileNavigation />
        </Box>
    );
};

export default Layout;
