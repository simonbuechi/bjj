import { useState } from 'react';
import { Typography, Box, TextField, Button, Paper, Alert, Divider, useTheme } from '@mui/material';
import { createUserWithEmailAndPassword } from 'firebase/auth';
import { auth, persistenceReady } from '../firebase/config';
import GoogleIcon from '@mui/icons-material/Google';
import { useNavigate, Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

const Register = () => {
    const theme = useTheme();
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [passwordConfirm, setPasswordConfirm] = useState('');
    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const navigate = useNavigate();
    const { googleSignIn } = useAuth();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        if (password !== passwordConfirm) {
            return setError('Passwords do not match');
        }

        try {
            setError('');
            setLoading(true);
            await persistenceReady;
            await createUserWithEmailAndPassword(auth, email, password);
            navigate('/');
        } catch (err) {
            setError('Failed to create an account');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const handleGoogleRegister = async () => {
        try {
            setError('');
            setLoading(true);
            await googleSignIn();
            navigate('/');
        } catch (err) {
            setError('Failed to sign up with Google');
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box sx={{ display: 'flex', justifyContent: 'center', mt: { xs: 3, md: 6 }, px: 2 }}>
            <Paper
                elevation={0}
                sx={{
                    p: { xs: 3, sm: 4 },
                    width: '100%',
                    maxWidth: 430,
                    borderRadius: 6,
                    bgcolor: theme.m3.surfaces.surfaceContainerLow,
                    border: `1px solid ${theme.m3.surfaces.outlineVariant}`,
                }}
            >
                <Box sx={{ display: 'flex', justifyContent: 'center', mb: 2 }}>
                    <Box
                        component="img"
                        src={`${import.meta.env.BASE_URL}logo.webp`}
                        alt="BJJ Amigo Logo"
                        sx={{ height: 48, width: 48, objectFit: 'contain' }}
                    />
                </Box>

                <Typography variant="h4" component="h1" gutterBottom align="center" sx={{ fontWeight: 800 }}>
                    Create account
                </Typography>
                <Typography variant="body2" color="text.secondary" align="center" sx={{ mb: 2.5 }}>
                    Start tracking your BJJ journey with BJJ Amigo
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
                    <TextField
                        label="Confirm Password"
                        type="password"
                        fullWidth
                        margin="normal"
                        required
                        value={passwordConfirm}
                        onChange={(e) => setPasswordConfirm(e.target.value)}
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
                        Sign Up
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
                    onClick={handleGoogleRegister}
                    startIcon={<GoogleIcon />}
                    sx={{ mt: 1, mb: 2.5 }}
                >
                    Sign up with Google
                </Button>

                <Typography align="center" variant="body2" color="text.secondary">
                    Already have an account?{' '}
                    <Box
                        component={Link}
                        to="/login"
                        sx={{
                            color: 'primary.main',
                            fontWeight: 600,
                            textDecoration: 'none',
                            '&:hover': { textDecoration: 'underline' },
                        }}
                    >
                        Log in
                    </Box>
                </Typography>
            </Paper>
        </Box>
    );
};

export default Register;
