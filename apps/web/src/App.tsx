import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAuth } from './auth/RequireAuth';
import { AiOptimizePage } from './pages/AiOptimizePage';
import { AiToolsPage } from './pages/AiToolsPage';
import { CareerPage } from './pages/CareerPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditorPage } from './pages/EditorPage';
import { InternshipsPage } from './pages/InternshipsPage';
import { LoginPage } from './pages/LoginPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResumeListPage } from './pages/ResumeListPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Routes>
          <Route path="/login" element={<LoginPage />} />
          <Route element={<RequireAuth />}>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/resumes" element={<ResumeListPage />} />
            <Route path="/resumes/:resumeId/edit" element={<EditorPage />} />
            <Route path="/resumes/:resumeId/ai" element={<AiOptimizePage />} />
            <Route path="/ai" element={<AiToolsPage />} />
            <Route path="/internships" element={<InternshipsPage />} />
            <Route path="/career" element={<CareerPage />} />
            <Route path="/profile" element={<ProfilePage />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        <Toaster position="top-center" richColors />
      </AuthProvider>
    </BrowserRouter>
  );
}
