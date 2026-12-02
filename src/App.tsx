import { HashRouter, Navigate, Route, Routes } from 'react-router-dom';
import { TabBar } from './components/TabBar';
import { UpdateBanner } from './components/UpdateBanner';
import { HomePage } from './features/home/HomePage';
import { SettingsPage } from './features/settings/SettingsPage';
import { ComingSoon } from './components/ComingSoon';
import { SignedInPage } from './features/auth/SignedInPage';

// HashRouter: GitHub Pages can't rewrite URLs, and hash routes always work offline.
export function App() {
  return (
    <HashRouter>
      <div className="flex h-full flex-col">
        <UpdateBanner />
        <main className="flex-1 overflow-y-auto overscroll-contain pt-safe">
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/history" element={<ComingSoon title="History" phase={1} />} />
            <Route path="/progress" element={<ComingSoon title="Progress" phase={2} />} />
            <Route path="/settings" element={<SettingsPage />} />
            <Route path="/signed-in" element={<SignedInPage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </main>
        <TabBar />
      </div>
    </HashRouter>
  );
}
