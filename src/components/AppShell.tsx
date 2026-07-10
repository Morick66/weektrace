import { CalendarDays, ChevronDown, Clock3, History, Layers3, ListChecks, Menu, Search, Settings } from "lucide-react";
import { useEffect, useState } from "react";
import { NavLink, Outlet, useNavigate } from "react-router-dom";
import { useRepositoryStore } from "@/store/useRepositoryStore";
import { cn } from "@/lib/utils";
import { WindowDragRegion } from "@/components/WindowDragRegion";

const navItems = [
  { to: "/today", label: "今日记录", icon: CalendarDays },
  { to: "/week", label: "本周视图", icon: Clock3 },
  { to: "/month", label: "本月视图", icon: CalendarDays },
  { to: "/tasks", label: "任务记录", icon: ListChecks },
  { to: "/history", label: "历史记录", icon: History },
  { to: "/organization", label: "组织管理", icon: Layers3 },
  { to: "/settings", label: "设置", icon: Settings },
];

export function AppShell() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [search, setSearch] = useState("");
  const data = useRepositoryStore((state) => state.data)!;
  const closeRepository = useRepositoryStore((state) => state.closeRepository);
  const saveError = useRepositoryStore((state) => state.saveError);
  const clearSaveError = useRepositoryStore((state) => state.clearSaveError);
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.dataset.accent = data.preferences.accentColor;
  }, [data.preferences.accentColor]);

  useEffect(() => {
    document.documentElement.dataset.theme = data.preferences.themeMode;
    document.documentElement.style.colorScheme = data.preferences.themeMode === "dark" ? "dark" : data.preferences.themeMode === "light" ? "light" : "light dark";
  }, [data.preferences.themeMode]);

  function submitSearch(event: React.FormEvent) {
    event.preventDefault();
    navigate(`/history?q=${encodeURIComponent(search)}`);
  }

  return (
    <div className="app-shell">
      <WindowDragRegion />
      <aside className={cn("sidebar", mobileOpen && "sidebar--open")}>
        <form className="sidebar-search" onSubmit={submitSearch}>
          <Search /><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="搜索记录" aria-label="搜索记录内容" /><kbd>⌘K</kbd>
        </form>
        <nav className="primary-nav" aria-label="主导航">
          {navItems.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} className={({ isActive }) => cn("nav-item", isActive && "nav-item--active")} onClick={() => setMobileOpen(false)}>
              <Icon /><span>{label}</span>
            </NavLink>
          ))}
        </nav>
        <div className="sidebar-foot">
          <button className="repository-switcher repository-switcher--bottom" onClick={async () => { await closeRepository(); if (!useRepositoryStore.getState().data) navigate("/"); }}>
            <span><small>当前仓库</small><strong>{data.name}</strong><em title={useRepositoryStore.getState().repositoryPath ?? ""}>{useRepositoryStore.getState().repositoryPath}</em></span><ChevronDown />
          </button>
        </div>
      </aside>
      <div className="main-column">
        <button className="icon-button mobile-menu mobile-menu--floating" aria-label="打开导航" onClick={() => setMobileOpen(true)}><Menu /></button>
        <main className="page-container"><Outlet /></main>
      </div>
      {mobileOpen ? <button className="sidebar-scrim" aria-label="关闭导航" onClick={() => setMobileOpen(false)} /> : null}
      {saveError ? <div className="save-error" role="alert"><span>保存失败：{saveError}</span><button type="button" onClick={clearSaveError}>关闭</button></div> : null}
    </div>
  );
}
