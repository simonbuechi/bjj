import { Box, Container, Typography, Link as MuiLink, useTheme } from '@mui/material';
import packageJson from '../../../package.json';
import { useAuth } from '../../context/AuthContext';

const CURRENT_YEAR = new Date().getFullYear();

const Footer = () => {
    const theme = useTheme();
    const { currentUser } = useAuth();

    return (
        <Box
            component="footer"
            sx={{
                py: 3,
                px: 2,
                pb: currentUser ? { xs: 10, md: 3.5 } : 3.5,
                mt: 'auto',
                borderTop: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                bgcolor: 'transparent',
            }}
        >
            <Container
                maxWidth="lg"
                sx={{
                    display: 'flex',
                    justifyContent: 'center',
                    alignItems: 'center',
                    flexDirection: 'column',
                    gap: 0.75,
                }}
            >
                <Typography variant="body2" color="text.secondary" sx={{ fontSize: '0.8rem' }}>
                    &copy; {CURRENT_YEAR} Simon Buechi &nbsp;•&nbsp; v{packageJson.version} &nbsp;•&nbsp;{' '}
                    <MuiLink
                        href="https://github.com/simonbuechi/bjj"
                        target="_blank"
                        rel="noopener noreferrer"
                        sx={{
                            color: 'primary.main',
                            fontWeight: 600,
                            textDecoration: 'none',
                            '&:hover': { textDecoration: 'underline' },
                        }}
                    >
                        GitHub Repo
                    </MuiLink>
                </Typography>
            </Container>
        </Box>
    );
};

export default Footer;
