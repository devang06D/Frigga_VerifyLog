import { useState, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  FolderKanban,
  Plus,
  ExternalLink,
  RefreshCw,
  ArrowRight,
  Users
} from "lucide-react";

import useWorkspace from "../../hooks/useWorkspace";
import { hasRolePermission, PERMISSIONS } from "../../config/constants";
import {
  getEntityId,
  formatDate,
  getSafeExternalUrl,
  buildProjectUrl
} from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";
import SearchInput from "../../components/ui/SearchInput";
import ProjectFormModal from "../../components/project/ProjectFormModal";

export default function Projects() {
  const {
    teams,
    selectedTeam,
    selectedTeamId,
    projects,
    currentRole,
    loadingTeams,
    loadingProjects,
    projectsError,
    refreshProjects
  } = useWorkspace();

  const [statusFilter, setStatusFilter] = useState("active");
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);

  const canCreateProject = hasRolePermission(currentRole, PERMISSIONS.PROJECT_CREATE);

  const filteredProjects = useMemo(() => {
    const query = search.trim().toLowerCase();
    return projects.filter(project => {
      if (statusFilter !== "all" && project.status !== statusFilter) {
        return false;
      }
      if (query) {
        return (
          project.name?.toLowerCase().includes(query) ||
          project.description?.toLowerCase().includes(query)
        );
      }
      return true;
    });
  }, [projects, statusFilter, search]);

  const counts = useMemo(() => ({
    all: projects.length,
    active: projects.filter(p => p.status === "active").length,
    archived: projects.filter(p => p.status === "archived").length
  }), [projects]);

  if (!loadingTeams && teams.length === 0) {
    return (
      <div>
        <PageHeader title="Projects" description="Organize AI-assisted development activities by repository or module." />
        <EmptyState
          icon={Users}
          title="Create a team first"
          description="Projects belong to a team workspace. Create or join a team before adding projects."
          action={
            <Link to="/team">
              <Button>Go to Team Management</Button>
            </Link>
          }
        />
      </div>
    );
  }

  return (
    <div>
      <PageHeader
        title="Projects"
        description={
          selectedTeam
            ? `Projects inside ${selectedTeam.name}.`
            : "Manage projects in your active team workspace."
        }
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => refreshProjects(selectedTeamId)}
              loading={loadingProjects}
              disabled={!selectedTeamId}
            >
              <RefreshCw size={15} />
              Refresh
            </Button>
            {canCreateProject && selectedTeamId && (
              <Button size="sm" onClick={() => setModalOpen(true)}>
                <Plus size={15} />
                New Project
              </Button>
            )}
          </>
        }
      />

      {projectsError && (
        <ErrorState
          title="Unable to load projects"
          message={projectsError}
          onRetry={() => refreshProjects(selectedTeamId)}
        />
      )}

      {!projectsError && (
        <>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Filter projects by status">
              {[
                { key: "active", label: `Active (${counts.active})` },
                { key: "archived", label: `Archived (${counts.archived})` },
                { key: "all", label: `All (${counts.all})` }
              ].map(tab => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={statusFilter === tab.key}
                  onClick={() => setStatusFilter(tab.key)}
                  className={
                    statusFilter === tab.key
                      ? "rounded-lg border border-primary/30 bg-primary/10 px-3 py-1.5 text-xs font-semibold text-primary"
                      : "rounded-lg border border-border bg-surface px-3 py-1.5 text-xs font-medium text-muted hover:text-foreground"
                  }
                >
                  {tab.label}
                </button>
              ))}
            </div>

            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Search projects..."
              ariaLabel="Search projects"
              className="sm:w-64"
            />
          </div>

          {loadingProjects && projects.length === 0 ? (
            <LoadingSkeleton variant="cards" count={3} />
          ) : filteredProjects.length === 0 ? (
            <EmptyState
              icon={FolderKanban}
              title={
                projects.length === 0
                  ? "No projects in this team yet"
                  : "No matching projects"
              }
              description={
                projects.length === 0
                  ? canCreateProject
                    ? "Create a project to begin recording AI-assisted development activities."
                    : "Ask the team owner to create a project in this workspace."
                  : "Try adjusting your status filter or search query."
              }
              action={
                projects.length === 0 && canCreateProject ? (
                  <Button onClick={() => setModalOpen(true)}>
                    <Plus size={15} />
                    Create project
                  </Button>
                ) : null
              }
            />
          ) : (
            <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
              {filteredProjects.map(project => {
                const projectId = getEntityId(project);
                const repoUrl = getSafeExternalUrl(project.repositoryUrl);

                return (
                  <Card
                    key={projectId}
                    className="flex flex-col justify-between transition-colors hover:border-primary/40"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <Link
                          to={buildProjectUrl(selectedTeamId, projectId)}
                          className="text-base font-semibold text-foreground hover:text-primary"
                        >
                          {project.name}
                        </Link>
                        <Badge value={project.status} />
                      </div>

                      <p className="mt-2 line-clamp-3 text-sm text-muted">
                        {project.description || "No description provided."}
                      </p>

                      {repoUrl && (
                        <a
                          href={repoUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="mt-3 inline-flex max-w-full items-center gap-1.5 text-xs text-primary hover:underline"
                        >
                          <ExternalLink size={12} className="shrink-0" />
                          <span className="truncate">
                            {repoUrl.replace(/^https:\/\/github\.com\//, "")}
                          </span>
                        </a>
                      )}
                    </div>

                    <div className="mt-5 flex items-center justify-between border-t border-border/70 pt-3.5 text-xs">
                      <span className="text-muted">
                        Created {formatDate(project.createdAt)}
                      </span>
                      <Link
                        to={buildProjectUrl(selectedTeamId, projectId)}
                        className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                      >
                        View details
                        <ArrowRight size={13} />
                      </Link>
                    </div>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <ProjectFormModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        teamId={selectedTeamId}
        onSaved={() => refreshProjects(selectedTeamId)}
      />
    </div>
  );
}
