import { lazy, Suspense } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { Toaster } from '@/components/ui/sonner';
import { ThemeProvider } from '@/lib/theme';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthProvider } from './auth/AuthProvider';
import { RequireAuth } from './auth/RequireAuth';
import { AiOptimizePage } from './pages/AiOptimizePage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { AiToolsPage } from './pages/AiToolsPage';
import { CareerPage } from './pages/CareerPage';
import { DashboardPage } from './pages/DashboardPage';
import { EditorPage } from './pages/EditorPage';
import { InternshipsPage } from './pages/InternshipsPage';
import { LettersPage } from './pages/LettersPage';
import { ProfilePage } from './pages/ProfilePage';
import { ResumeListPage } from './pages/ResumeListPage';
import { TrashPage } from './pages/TrashPage';

// 登录 / 注册页按需加载，避免主包在首屏前就下载整套认证页代码
const LoginPage = lazy(() =>
  import('./pages/LoginPage').then((module) => ({ default: module.LoginPage })),
);

// 公开分享页同样按需加载：评委从外部链接打开时只下载这一页
const SharedResumePage = lazy(() =>
  import('./pages/SharedResumePage').then((module) => ({ default: module.SharedResumePage })),
);

function RouteFallback() {
  return (
    <div className="flex min-h-screen items-center justify-center gap-2 bg-background text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      加载中…
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <ThemeProvider>
          <AuthProvider>
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<LoginPage />} />
                {/* 公开简历分享页：不需要登录，任何拿到链接的人都能只读查看 */}
                <Route path="/r/:token" element={<SharedResumePage />} />
                <Route element={<RequireAuth />}>
                  <Route path="/" element={<DashboardPage />} />
                  <Route path="/resumes" element={<ResumeListPage />} />
                  <Route path="/resumes/:resumeId/edit" element={<EditorPage />} />
                  <Route path="/resumes/:resumeId/ai" element={<AiOptimizePage />} />
                  <Route path="/letters" element={<LettersPage />} />
                  <Route path="/ai" element={<AiToolsPage />} />
                  <Route path="/applications" element={<ApplicationsPage />} />
                  <Route path="/internships" element={<InternshipsPage />} />
                  <Route path="/career" element={<CareerPage />} />
                  <Route path="/trash" element={<TrashPage />} />
                  <Route path="/profile" element={<ProfilePage />} />
                </Route>
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </Suspense>
            <Toaster position="top-center" richColors closeButton />
          </AuthProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
