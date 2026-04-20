import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { useAuthStore } from "@/stores/authStore";
import "@/lib/i18n";
import { Loader2 } from "lucide-react";

import Splash from "./pages/auth/splash";
import AliasScreen from "./pages/auth/alias";
import DashboardScreen from "./pages/dashboard/index";
import JournalScreen from "./pages/dashboard/journal";
import { AppShell } from "./components/layout/AppShell";
import TimelineScreen from "./pages/timeline";
import InsightsScreen from "./pages/insights";
import CbtScreen from "./pages/cbt";
import CbtExercisesScreen from "./pages/cbt/exercises";
import SettingsScreen from "./pages/settings";
import SafetyCheckinScreen from "./pages/safety";
import JournalEntryScreen from "./pages/dashboard/journal-entry";
import MeditationScreen from "./pages/meditation";

function AppRoutes() {
  const { isLoading, isOnboarded, initialize } = useAuthStore();
  const navigate = useNavigate();

  useEffect(() => {
    initialize();
  }, [initialize]);

  useEffect(() => {
    if (isLoading) return;
    
    if (!isOnboarded) {
      if (window.location.pathname !== "/auth/alias") {
        navigate("/auth/splash", { replace: true });
      }
    } else {
      if (window.location.pathname.startsWith("/auth")) {
        navigate("/dashboard", { replace: true });
      }
    }
  }, [isLoading, isOnboarded, navigate]);

  if (isLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-light-bg dark:bg-dark-bg">
        <Loader2 className="animate-spin text-brand" size={48} />
      </div>
    );
  }

  return (
    <Routes>
      <Route path="/" element={<Navigate to={isOnboarded ? "/dashboard" : "/auth/splash"} replace />} />
      <Route path="/auth/splash" element={<Splash />} />
      <Route path="/auth/alias" element={<AliasScreen />} />
      <Route element={<AppShell />}>
        <Route path="/dashboard" element={<DashboardScreen />} />
        <Route path="/journal" element={<JournalScreen />} />
        <Route path="/journal/:id" element={<JournalEntryScreen />} />
        <Route path="/timeline" element={<TimelineScreen />} />
        <Route path="/insights" element={<InsightsScreen />} />
        <Route path="/insight/:id" element={<InsightsScreen />} />
        <Route path="/cbt" element={<CbtScreen />} />
        <Route path="/cbt/exercises" element={<CbtExercisesScreen />} />
        <Route path="/meditation" element={<MeditationScreen />} />
        <Route path="/settings" element={<SettingsScreen />} />
        <Route path="/safety-checkin" element={<SafetyCheckinScreen />} />
      </Route>
      <Route path="*" element={<Navigate to={isOnboarded ? "/dashboard" : "/auth/splash"} replace />} />
    </Routes>
  );
}

function App() {
  return (
    <BrowserRouter>
      <div className="min-h-screen bg-light-bg dark:bg-dark-bg text-light-text dark:text-dark-text font-sans">
        <AppRoutes />
      </div>
    </BrowserRouter>
  );
}

export default App;
