import { Fragment } from "react";
import { Link, useLocation } from "react-router-dom";
import { Menu, ChevronRight, FolderKanban, Plus } from "lucide-react";

import useWorkspace from "../../hooks/useWorkspace";
import { buildBreadcrumbs } from "../../config/navigation";
import { getEntityId } from "../../utils/format";
import { hasRolePermission, PERMISSIONS } from "../../config/constants";
import Badge from "../ui/Badge";

export default function Navbar({ onOpenMobile }) {
  const { pathname } = useLocation();
  const {
    selectedTeam,
    projects,
    selectedProjectId,
    selectProject,
    currentRole
  } = useWorkspace();

  const breadcrumbs = buildBreadcrumbs(pathname);
  const canCreateActivity = hasRolePermission(currentRole, PERMISSIONS.ACTIVITY_CREATE);
  const activeProjects = projects.filter(p => p.status === "active");

  return (
    <header className="sticky top-0 z-20 flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-background/90 px-4 backdrop-blur-md sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="rounded-lg border border-border bg-surface p-2 text-muted hover:text-foreground lg:hidden"
        >
          <Menu size={18} />
        </button>

        <nav aria-label="Breadcrumb" className="min-w-0">
          <ol className="flex items-center gap-1.5 text-sm">
            {selectedTeam && (
              <li className="hidden items-center gap-1.5 text-muted md:flex">
                <span className="max-w-[140px] truncate">{selectedTeam.name}</span>
                <ChevronRight size={14} className="shrink-0 text-muted/60" />
              </li>
            )}
            {breadcrumbs.map((crumb, index) => (
              <Fragment key={`${crumb.label}-${index}`}>
                {index > 0 && (
                  <ChevronRight size={14} className="shrink-0 text-muted/60" />
                )}
                <li className="min-w-0">
                  {crumb.to ? (
                    <Link
                      to={crumb.to}
                      className="truncate text-muted transition-colors hover:text-foreground"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="truncate font-semibold text-foreground">
                      {crumb.label}
                    </span>
                  )}
                </li>
              </Fragment>
            ))}
          </ol>
        </nav>
      </div>

      <div className="flex shrink-0 items-center gap-2.5">
        {selectedTeam && projects.length > 0 && (
          <div className="hidden items-center gap-2 sm:flex">
            <FolderKanban size={15} className="text-muted" />
            <label htmlFor="navbar-project-select" className="sr-only">
              Filter by project
            </label>
            <select
              id="navbar-project-select"
              value={selectedProjectId}
              onChange={event => selectProject(event.target.value)}
              className="max-w-[190px] rounded-lg border border-border bg-surface px-2.5 py-1.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
            >
              <option value="" className="bg-sidebar">
                All projects ({projects.length})
              </option>
              {projects.map(project => {
                const id = getEntityId(project);
                return (
                  <option key={id} value={id} className="bg-sidebar">
                    {project.name}
                    {project.status === "archived" ? " (Archived)" : ""}
                  </option>
                );
              })}
            </select>
          </div>
        )}

        {currentRole && (
          <Badge value={currentRole} className="hidden md:inline-flex" />
        )}

        {canCreateActivity && activeProjects.length > 0 && (
          <Link
            to="/activities/new"
            className="inline-flex items-center gap-1.5 rounded-lg bg-primary px-3 py-1.5 text-xs font-semibold text-slate-950 transition-colors hover:bg-primary-hover"
          >
            <Plus size={14} />
            <span className="hidden sm:inline">Log Activity</span>
          </Link>
        )}
      </div>
    </header>
  );
}
