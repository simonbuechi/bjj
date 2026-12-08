import { lazy, Suspense } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Box, CircularProgress } from '@mui/material';
import { AuthProvider } from './context/AuthContext';
import { TechniquesProvider } from './context/TechniquesContext';
import { PwaProvider } from './context/PwaContext';
import Layout from './components/layout/Layout';
import ProtectedRoute from './components/auth/ProtectedRoute';
import ReloadPrompt from './components/common/ReloadPrompt';

const Home = lazy(() => import('./pages/Home'));
const Techniques = lazy(() => import('./pages/Techniques'));
const Library = lazy(() => import('./pages/Library'));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const Profile = lazy(() => import('./pages/Profile'));
const TechniqueDetails = lazy(() => import('./pages/TechniqueDetails'));
const TechniqueForm = lazy(() => import('./pages/TechniqueForm'));
const Journal = lazy(() => import('./pages/Journal'));
const UserJournalAPI = lazy(() => import('./pages/UserJournalAPI'));

const PageLoader = () => (
  <Box sx={{ display: 'flex', justifyContent: 'center', alignItems: 'center', minHeight: '50vh' }}>
    <CircularProgress />
  </Box>
);

function App() {
  return (
    <PwaProvider>
      <AuthProvider>
        <TechniquesProvider>
          <Router>
            <Suspense fallback={<PageLoader />}>
              <Routes>
                <Route path="/" element={<Layout />}>
                  <Route index element={<Home />} />
                  <Route
                    path="library"
                    element={
                      <ProtectedRoute>
                        <Library />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="techniques"
                    element={
                      <ProtectedRoute>
                        <Techniques />
                      </ProtectedRoute>
                    }
                  />
                  <Route path="login" element={<Login />} />
                  <Route path="register" element={<Register />} />
                  <Route
                    path="techniques/:id"
                    element={
                      <ProtectedRoute>
                        <TechniqueDetails />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="techniques/new"
                    element={
                      <ProtectedRoute>
                        <TechniqueForm />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="techniques/:id/edit"
                    element={
                      <ProtectedRoute>
                        <TechniqueForm />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="profile"
                    element={
                      <ProtectedRoute>
                        <Profile />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="journal"
                    element={
                      <ProtectedRoute>
                        <Journal />
                      </ProtectedRoute>
                    }
                  />
                </Route>
                <Route
                  path="/user/:userId/log"
                  element={
                    <ProtectedRoute>
                      <UserJournalAPI />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
          </Router>
          <ReloadPrompt />
        </TechniquesProvider>
      </AuthProvider>
    </PwaProvider>
  );
}

export default App;
