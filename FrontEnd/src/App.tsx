import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Layout } from './components/Layout';
import { Dashboard } from './pages/Dashboard';
import { Nutrition } from './pages/Nutrition';
import { Hydration } from './pages/Hydration';
import { ExercisePage } from './pages/Exercise';
import { BloodDonationPage } from './pages/BloodDonation';
import { AuthPage } from './pages/Auth';
import { useAuthStore } from './store/useAuthStore';

const queryClient = new QueryClient();

function App() {
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  return (
    <QueryClientProvider client={queryClient}>
      <BrowserRouter>
        {!isAuthenticated ? (
          <AuthPage />
        ) : (
          <Layout>
            <Routes>
              <Route path="/" element={<Dashboard />} />
              <Route path="/nutrition" element={<Nutrition />} />
              <Route path="/hydration" element={<Hydration />} />
              <Route path="/exercise" element={<ExercisePage />} />
              <Route path="/donation" element={<BloodDonationPage />} />
            </Routes>
          </Layout>
        )}
      </BrowserRouter>
    </QueryClientProvider>
  );
}

export default App;
