import { useEffect } from "react";
import { NavLink, Link } from "react-router-dom";
import { ShieldCheck, X, LogOut, ChevronDown } from "lucide-react";

import useAuth from "../../hooks/useAuth";
import useWorkspace from "../../hooks/useWorkspace";
import { NAVIGATION_SECTIONS } from "../../config/navigation";
import { getEntityId, getInitials } from "../../utils/format";
import Badge from "../ui/Badge";
import { cn } from "../../utils/cn";

export default function Sidebar({ mobileOpen, onCloseMobile }) {
  const { user, logout } = useAuth();
  const {
    teams,
    selectedTeamId,
    currentRole,
    loadingTeams,
    selectTeam
  } = useWorkspace();

  useEffect(() => {
    if (!mobileOpen) return;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") {
        onCloseMobile?.();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  const sidebarContent = (
    <div className="flex h-full flex-col bg-sidebar border-r border-border">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-border px-5">
        <Link
          to="/dashboard"
          onClick={onCloseMobile}
          className="flex items-center gap-2.5 focus:outline-none"
        >
          <div className="rounded-lg bg-primary/10 p-1.5">
            <ShieldCheck size={22} className="text-primary" />
          </div>
          <span className="text-lg font-bold tracking-tight text-foreground">
            Verify<span className="text-primary">Log</span>
          </span>
        </Link>

        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-foreground lg:hidden"
        >
          <X size={18} />
        </button>
      </div>

      {/* Workspace / Team Selector */}
      <div className="border-b border-border px-4 py-4">
        <label
          htmlFor="sidebar-team-select"
          className="mb-1.5 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider text-muted"
        >
          <span>Workspace Team</span>
          {currentRole && <Badge value={currentRole} className="px-2 py-0 text-[10px]" />}
        </label>

        {loadingTeams && teams.length === 0 ? (
          <div className="h-9 w-full animate-pulse rounded-lg bg-surface" />
        ) : teams.length === 0 ? (
          <Link
            to="/team"
            onClick={onCloseMobile}
            className="block rounded-lg border border-dashed border-border bg-background px-3 py-2 text-xs text-primary transition-colors hover:border-primary/50 hover:bg-surface"
          >
            + Create your first team
          </Link>
        ) : (
          <div className="relative">
            <select
              id="sidebar-team-select"
              value={selectedTeamId}
              onChange={event => selectTeam(event.target.value)}
              className="w-full appearance-none rounded-lg border border-border bg-background py-2 pl-3 pr-8 text-sm font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              {teams.map(team => {
                const id = getEntityId(team);
                return (
                  <option key={id} value={id} className="bg-sidebar text-foreground">
                    {team.name}
                  </option>
                );
              })}
            </select>
            <ChevronDown
              size={15}
              className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-muted"
            />
          </div>
        )}
      </div>

      {/* Navigation */}
      <nav
        aria-label="Main navigation"
        className="flex-1 overflow-y-auto px-3 py-4 space-y-6"
      >
        {NAVIGATION_SECTIONS.map(section => (
          <div key={section.title}>
            <p className="mb-2 px-3 text-[11px] font-semibold uppercase tracking-wider text-muted/80">
              {section.title}
            </p>
            <ul className="space-y-1">
              {section.items.map(item => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onCloseMobile}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive
                          ? "bg-primary/10 text-primary border border-primary/20"
                          : "text-muted border border-transparent hover:bg-surface hover:text-foreground"
                      )
                    }
                  >
                    <item.icon size={18} className="shrink-0" />
                    <span className="truncate">{item.label}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Authenticated user footer */}
      <div className="shrink-0 border-t border-border p-4">
        <div className="flex items-center gap-3">
          <div
            aria-hidden="true"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/15 text-xs font-bold text-primary"
          >
            {getInitials(user?.name)}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-foreground">
              {user?.name || "User"}
            </p>
            <p className="truncate text-xs text-muted">
              {user?.email || ""}
            </p>
          </div>
          <button
            type="button"
            onClick={logout}
            title="Sign out"
            aria-label="Sign out"
            className="rounded-lg p-2 text-muted transition-colors hover:bg-danger/10 hover:text-danger"
          >
            <LogOut size={16} />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-black/70 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] shadow-2xl">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}
