import { BottomNavigation, BottomNavigationAction, Paper } from '@mui/material';
import { Home, VideoLibrary, MenuBook, Book, Person, Login as LoginIcon } from '@mui/icons-material';
import { useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const MobileNavigation = () => {
    const navigate = useNavigate();
    const location = useLocation();
    const { currentUser } = useAuth();

    const getNavigationValue = () => {
        if (currentUser) {
            if (location.pathname === '/') return 0;
            if (location.pathname.startsWith('/library')) return 1;
            if (location.pathname.startsWith('/techniques')) return 2;
            if (location.pathname.startsWith('/journal')) return 3;
            if (location.pathname.startsWith('/profile')) return 4;
            return 0;
        } else {
            if (location.pathname === '/') return 0;
            if (location.pathname.startsWith('/techniques')) return 1;
            if (location.pathname.startsWith('/login')) return 2;
            return 0;
        }
    };

    const value = getNavigationValue();

    return (
        <Paper
            sx={{
                position: 'fixed',
                bottom: 0,
                left: 0,
                right: 0,
                display: { xs: 'block', md: 'none' }, // Only show on mobile
                zIndex: 1000,
            }}
            elevation={3}
        >
            {currentUser ? (
                <BottomNavigation
                    showLabels
                    value={value}
                    onChange={(_, newValue) => {
                        if (newValue === 0) navigate('/');
                        else if (newValue === 1) navigate('/library');
                        else if (newValue === 2) navigate('/techniques');
                        else if (newValue === 3) navigate('/journal');
                        else if (newValue === 4) navigate('/profile');
                    }}
                >
                    <BottomNavigationAction label="Home" icon={<Home />} />
                    <BottomNavigationAction label="Library" icon={<VideoLibrary />} />
                    <BottomNavigationAction label="Techniques" icon={<MenuBook />} />
                    <BottomNavigationAction label="Journal" icon={<Book />} />
                    <BottomNavigationAction label="Profile" icon={<Person />} />
                </BottomNavigation>
            ) : (
                <BottomNavigation
                    showLabels
                    value={value}
                    onChange={(_, newValue) => {
                        if (newValue === 0) navigate('/');
                        else if (newValue === 1) navigate('/techniques');
                        else if (newValue === 2) navigate('/login');
                    }}
                >
                    <BottomNavigationAction label="Home" icon={<Home />} />
                    <BottomNavigationAction label="Techniques" icon={<MenuBook />} />
                    <BottomNavigationAction label="Login" icon={<LoginIcon />} />
                </BottomNavigation>
            )}
        </Paper>
    );
};

export default MobileNavigation;
