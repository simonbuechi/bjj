import { useState } from 'react';
import { Typography, Box, TextField, Button, Paper, Alert, Divider, useTheme } from '@mui/material';
import { signInWithEmailAndPassword } from 'firebase/auth';
import { auth, persistenceReady } from '../firebase/config';
import GoogleIcon from '@mui/icons-material/Google';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface LoginProps {
    embedded?: boolean;
}

const Login = ({ embedded = false }: LoginProps) => {
    const theme = useTheme();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { googleSignIn } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            setError('');
            setLoading(true);
            await persistenceReady;
            await signInWithEmailAndPassword(auth, email, password);
            navigate('/');
        } catch (err) {
            setError('Failed to log in');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleLogin = async () => {
        try {
            setError('');
            setLoading(true);
            await googleSignIn();
            navigate('/');
        } catch (err) {
            setError('Failed to log in with Google');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box
            sx={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                mt: embedded ? 0 : { xs: 3, md: 6 },
                height: embedded ? '100%' : 'auto',
                px: embedded ? 0 : 2,
            }}
        >
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 3, sm: 4 },
                    width: '100%',
                    maxWidth: embedded ? '100%' : 430,
                    height: embedded ? '100%' : 'auto',
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    borderRadius: 6,
                    bgcolor: theme.m3.surfaces.surfaceContainerLow,
                    border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                }}
            >
                {!embedded && (
                    <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                        <Box
                            component="img"
                            src={`${import.meta.env.BASE_URL}logo.webp`}
                            alt="BJJ Amigo Logo"
                            sx={{ height: 48, width: 48, objectFit: 'contain' }}
                        />
                    </Box>
                )}

                <Typography variant="h4" component="h1" gutterBottom align="center" sx={{ fontWeight: 800 }}>
                    Sign in
                </Typography>
                <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2.5 }}>
                    Access your training journal, library & progress
                </Typography>

                {error && (
                    <Alert severity="error" sx={{ mb: 2 }}>
                        {error}
                    </Alert>
                )}

                <form onSubmit={handleSubmit}>
                    <TextField
                        label="Email"
                        type="email"
                        fullWidth
                        margin="normal"
                        required
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                    />
                    <TextField
                        label="Password"
                        type="password"
                        fullWidth
                        margin="normal"
                        required
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                    />
                    <Button
                        type="submit"
                        variant="contained"
                        color="primary"
                        fullWidth
                        size="large"
                        disabled={loading}
                        sx={{ mt: 2.5, mb: 2 }}
                    >
                        Log In
                    </Button>
                </form>

                <Divider sx={{ my: 1.5 }}>
                    <Typography variant="caption" color="text.secondary">
                        OR
                    </Typography>
                </Divider>

                <Button
                    variant="outlined"
                    fullWidth
                    size="large"
                    disabled={loading}
                    onClick={handleGoogleLogin}
                    startIcon={<GoogleIcon />}
                    sx={{ mt: 1, mb: 2.5 }}
                >
                    Continue with Google
                </Button>

                <Typography align="center" variant="body2" color="text.secondary">
                    Need an account?{' '}
                    <Box
                        component={Link}
                        to="/register"
                        sx={{
                            color: 'primary.main',
                            fontWeight: 600,
                            textDecoration: 'none',
                            '&:hover': { textDecoration: 'underline' },
                        }}
                    >
                        Register
                    </Box>
                </Typography>
            </Paper>
        </Box>
    );
};

export default Login;
