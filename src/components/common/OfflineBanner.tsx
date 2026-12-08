import { Alert, Box } from '@mui/material';
import WifiOffIcon from '@mui/icons-material/WifiOff';
import { useOnlineStatus } from '../../hooks/useOnlineStatus';

const OfflineBanner = () => {
    const isOnline = useOnlineStatus();

    if (isOnline) return null;

    return (
        <Box sx={{ px: { xs: 2, md: 3 }, pt: 1.5 }}>
            <Alert
                severity="warning"
                icon={<WifiOffIcon fontSize="small" />}
                sx={{
                    borderRadius: 9999,
                    py: 0.25,
                    justifyContent: 'center',
                    '& .MuiAlert-message': {
                        textAlign: 'center',
                        fontWeight: 500,
                    },
                }}
            >
                You&apos;re offline. Some features may be unavailable.
            </Alert>
        </Box>
    );
};

export default OfflineBanner;
