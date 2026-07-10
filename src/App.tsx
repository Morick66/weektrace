import { useEffect, useRef } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import { AppShell } from "@/components/AppShell";
import { flushPendingSaves, useRepositoryStore } from "@/store/useRepositoryStore";
import { isTauri } from "@/lib/repository";
import { HistoryPage } from "@/pages/HistoryPage";
import { PeriodPage } from "@/pages/PeriodPage";
import { RepositoryPage } from "@/pages/RepositoryPage";
import { SettingsPage } from "@/pages/SettingsPage";
import { OrganizationPage } from "@/pages/OrganizationPage";
import { TasksPage } from "@/pages/TasksPage";
import { TodayPage } from "@/pages/TodayPage";

function RequireRepository() {
  const data = useRepositoryStore((state) => state.data);
  return data ? <AppShell /> : <Navigate to="/" replace />;
}

export function App() {
  const data = useRepositoryStore((state) => state.data);
  const isLoading = useRepositoryStore((state) => state.isLoading);
  const lastRepositoryPath = useRepositoryStore((state) => state.lastRepositoryPath);
  const recentRepositories = useRepositoryStore((state) => state.recentRepositories);
  const skipAutoOpen = useRepositoryStore((state) => state.skipAutoOpen);
  const openRepository = useRepositoryStore((state) => state.openRepository);
  const attempted = useRef(false);
  useEffect(() => {
    if (!isTauri()) return;
    let unlisten: (() => void) | undefined;
    let destroying = false;
    void import("@tauri-apps/api/window").then(async ({ getCurrentWindow }) => {
      const window = getCurrentWindow();
      unlisten = await window.onCloseRequested(async (event) => {
        if (destroying) return;
        event.preventDefault();
        await flushPendingSaves();
        if (useRepositoryStore.getState().saveError) return;
        destroying = true;
        await window.destroy();
      });
    });
    return () => unlisten?.();
  }, []);
  const restorePath = skipAutoOpen ? null : lastRepositoryPath ?? recentRepositories[0]?.path;
  useEffect(() => {
    if (attempted.current || data || skipAutoOpen) return;
    const path = restorePath;
    if (!path) return;
    attempted.current = true;
    void openRepository(path).catch(() => undefined);
  }, [data, openRepository, restorePath, skipAutoOpen]);
  if (!data && (isLoading || (restorePath && !attempted.current))) return <div className="repository-loading"><img src="/app-icon.png" alt="" /><strong>正在打开上次的仓库…</strong></div>;
  return <Routes><Route path="/" element={data ? <Navigate to="/today" replace /> : <RepositoryPage />} /><Route element={<RequireRepository />}><Route path="/today" element={<TodayPage />} /><Route path="/week" element={<PeriodPage type="week" />} /><Route path="/month" element={<PeriodPage type="month" />} /><Route path="/tasks" element={<TasksPage />} /><Route path="/summaries" element={<Navigate to="/week" replace />} /><Route path="/history" element={<HistoryPage />} /><Route path="/organization" element={<OrganizationPage />} /><Route path="/projects" element={<Navigate to="/organization?tab=projects" replace />} /><Route path="/types" element={<Navigate to="/organization?tab=types" replace />} /><Route path="/settings" element={<SettingsPage />} /></Route><Route path="*" element={<Navigate to={data ? "/today" : "/"} replace />} /></Routes>;
}
