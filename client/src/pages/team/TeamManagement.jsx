import { useState } from "react";
import {
  Users,
  Plus,
  UserPlus,
  Trash2,
  Shield,
  RefreshCw,
  Check
} from "lucide-react";
import toast from "react-hot-toast";

import useAuth from "../../hooks/useAuth";
import useWorkspace from "../../hooks/useWorkspace";
import { teamApi } from "../../api/team.api";
import { hasRolePermission, PERMISSIONS } from "../../config/constants";
import { getApiError } from "../../utils/apiError";
import {
  getEntityId,
  getDisplayName,
  getInitials,
  formatDate
} from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import EmptyState from "../../components/ui/EmptyState";
import ErrorState from "../../components/ui/ErrorState";
import LoadingSkeleton from "../../components/ui/LoadingSkeleton";
import ConfirmDialog from "../../components/ui/ConfirmDialog";
import CreateTeamModal from "../../components/team/CreateTeamModal";
import AddMemberModal from "../../components/team/AddMemberModal";
import { cn } from "../../utils/cn";

export default function TeamManagement() {
  const { user } = useAuth();
  const {
    teams,
    selectedTeam,
    selectedTeamId,
    currentRole,
    loadingTeams,
    teamsError,
    selectTeam,
    refreshTeams,
    refreshSelectedTeam
  } = useWorkspace();

  const [createOpen, setCreateOpen] = useState(false);
  const [addMemberOpen, setAddMemberOpen] = useState(false);
  const [updatingUserId, setUpdatingUserId] = useState(null);
  const [memberToRemove, setMemberToRemove] = useState(null);
  const [removing, setRemoving] = useState(false);

  const canManageMembers = hasRolePermission(currentRole, PERMISSIONS.MEMBER_MANAGE);
  const members = Array.isArray(selectedTeam?.members) ? selectedTeam.members : [];
  const currentUserId = getEntityId(user);

  const handleTeamCreated = async (team) => {
    const newTeamId = getEntityId(team);
    await refreshTeams(newTeamId);
    if (newTeamId) {
      selectTeam(newTeamId);
    }
  };

  const handleMemberAdded = async () => {
    await refreshSelectedTeam(selectedTeamId);
    await refreshTeams(selectedTeamId);
  };

  const handleRoleChange = async (memberUserId, nextRole) => {
    setUpdatingUserId(memberUserId);
    try {
      await teamApi.updateMemberRole(selectedTeamId, memberUserId, { role: nextRole });
      toast.success("Member role updated");
      await refreshSelectedTeam(selectedTeamId);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setUpdatingUserId(null);
    }
  };

  const handleConfirmRemove = async () => {
    if (!memberToRemove) return;
    const targetId = getEntityId(memberToRemove.user);
    setRemoving(true);
    try {
      await teamApi.removeMember(selectedTeamId, targetId);
      toast.success("Member removed from team");
      setMemberToRemove(null);
      await refreshSelectedTeam(selectedTeamId);
      await refreshTeams(selectedTeamId);
    } catch (err) {
      toast.error(getApiError(err));
    } finally {
      setRemoving(false);
    }
  };

  return (
    <div>
      <PageHeader
        title="Team Management"
        description="Manage engineering workspaces, switch active teams, and control reviewer and developer roles."
        actions={
          <>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => refreshTeams(selectedTeamId)}
              loading={loadingTeams}
            >
              <RefreshCw size={15} />
              Refresh
            </Button>
            <Button size="sm" onClick={() => setCreateOpen(true)}>
              <Plus size={15} />
              New Team
            </Button>
          </>
        }
      />

      {teamsError && (
        <ErrorState
          title="Unable to load teams"
          message={teamsError}
          onRetry={() => refreshTeams()}
        />
      )}

      {!teamsError && loadingTeams && teams.length === 0 && (
        <LoadingSkeleton variant="detail" />
      )}

      {!teamsError && !loadingTeams && teams.length === 0 && (
        <EmptyState
          icon={Users}
          title="No teams yet"
          description="Create your first team to start organizing projects, logging AI-assisted activities, and assigning independent reviewers."
          action={
            <Button onClick={() => setCreateOpen(true)}>
              <Plus size={16} />
              Create your first team
            </Button>
          }
        />
      )}

      {!teamsError && teams.length > 0 && (
        <div className="grid gap-6 lg:grid-cols-12">
          {/* Teams list */}
          <div className="space-y-3 lg:col-span-4">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-muted">
              Your Teams ({teams.length})
            </h2>

            <div className="space-y-2">
              {teams.map(team => {
                const id = getEntityId(team);
                const isSelected = id === selectedTeamId;
                const memberCount = Array.isArray(team.members) ? team.members.length : 0;

                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => selectTeam(id)}
                    className={cn(
                      "w-full rounded-xl border p-4 text-left transition-colors",
                      isSelected
                        ? "border-primary/50 bg-primary/5"
                        : "border-border bg-surface hover:bg-surface-hover"
                    )}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <span className="font-semibold text-foreground">
                        {team.name}
                      </span>
                      {isSelected && (
                        <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2 py-0.5 text-[11px] font-medium text-primary">
                          <Check size={11} />
                          Active
                        </span>
                      )}
                    </div>
                    {team.description && (
                      <p className="mt-1 line-clamp-2 text-xs text-muted">
                        {team.description}
                      </p>
                    )}
                    <p className="mt-2.5 text-xs text-muted">
                      {memberCount} {memberCount === 1 ? "member" : "members"}
                    </p>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Selected team details & members */}
          <div className="space-y-6 lg:col-span-8">
            {selectedTeam && (
              <>
                <Card>
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <h2 className="text-xl font-bold text-foreground">
                          {selectedTeam.name}
                        </h2>
                        {currentRole && <Badge value={currentRole} />}
                      </div>
                      <p className="mt-1.5 text-sm text-muted">
                        {selectedTeam.description || "No team description provided."}
                      </p>
                      <p className="mt-3 text-xs text-muted">
                        Created {formatDate(selectedTeam.createdAt)} · {members.length} {members.length === 1 ? "member" : "members"}
                      </p>
                    </div>

                    {canManageMembers && (
                      <Button
                        size="sm"
                        onClick={() => setAddMemberOpen(true)}
                      >
                        <UserPlus size={15} />
                        Add Member
                      </Button>
                    )}
                  </div>
                </Card>

                <Card className="p-0 overflow-hidden">
                  <div className="flex items-center justify-between border-b border-border px-5 py-4">
                    <div className="flex items-center gap-2">
                      <Shield size={17} className="text-primary" />
                      <h3 className="text-sm font-semibold text-foreground">
                        Team Members
                      </h3>
                    </div>
                    {!canManageMembers && (
                      <span className="text-xs text-muted">
                        Only the team owner can manage members
                      </span>
                    )}
                  </div>

                  <div className="divide-y divide-border/70">
                    {members.map(member => {
                      const memberId = getEntityId(member.user);
                      const isOwner = member.role === "owner";
                      const isSelf = memberId === currentUserId;
                      const displayName = getDisplayName(member.user, "Team member");
                      const email = typeof member.user === "object" ? member.user?.email : "";

                      return (
                        <div
                          key={memberId || displayName}
                          className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            <div
                              aria-hidden="true"
                              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-background text-xs font-bold text-primary border border-border"
                            >
                              {getInitials(displayName)}
                            </div>
                            <div className="min-w-0">
                              <p className="truncate text-sm font-medium text-foreground">
                                {displayName}
                                {isSelf && (
                                  <span className="ml-2 text-xs text-muted">(you)</span>
                                )}
                              </p>
                              {email && (
                                <p className="truncate text-xs text-muted">
                                  {email}
                                </p>
                              )}
                              {member.joinedAt && (
                                <p className="text-[11px] text-muted/80">
                                  Joined {formatDate(member.joinedAt)}
                                </p>
                              )}
                            </div>
                          </div>

                          <div className="flex items-center gap-2.5 sm:shrink-0">
                            {canManageMembers && !isOwner ? (
                              <>
                                <select
                                  aria-label={`Change role for ${displayName}`}
                                  value={member.role}
                                  disabled={updatingUserId === memberId}
                                  onChange={event =>
                                    handleRoleChange(memberId, event.target.value)
                                  }
                                  className="rounded-lg border border-border bg-background px-2.5 py-1.5 text-xs font-medium text-foreground focus:border-primary focus:outline-none focus:ring-2 focus:ring-primary/20"
                                >
                                  <option value="developer" className="bg-sidebar">
                                    Developer
                                  </option>
                                  <option value="reviewer" className="bg-sidebar">
                                    Reviewer
                                  </option>
                                </select>

                                <Button
                                  variant="danger"
                                  size="sm"
                                  aria-label={`Remove ${displayName}`}
                                  onClick={() => setMemberToRemove(member)}
                                >
                                  <Trash2 size={14} />
                                </Button>
                              </>
                            ) : (
                              <Badge value={member.role} />
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </Card>

                <Card className="bg-sidebar/60">
                  <h3 className="text-sm font-semibold text-foreground">
                    Role Permissions Reference
                  </h3>
                  <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
                    <div className="rounded-lg border border-border bg-background p-3">
                      <Badge value="owner" className="mb-2" />
                      <p className="text-muted">
                        Full workspace control: manage members, projects, log activities, and review others&apos; work.
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-3">
                      <Badge value="developer" className="mb-2" />
                      <p className="text-muted">
                        Create and edit own AI activities, attach verification evidence, and submit for independent review.
                      </p>
                    </div>
                    <div className="rounded-lg border border-border bg-background p-3">
                      <Badge value="reviewer" className="mb-2" />
                      <p className="text-muted">
                        Read projects and activities, inspect evidence, and record independent review decisions.
                      </p>
                    </div>
                  </div>
                </Card>
              </>
            )}
          </div>
        </div>
      )}

      <CreateTeamModal
        open={createOpen}
        onClose={() => setCreateOpen(false)}
        onCreated={handleTeamCreated}
      />

      <AddMemberModal
        open={addMemberOpen}
        onClose={() => setAddMemberOpen(false)}
        teamId={selectedTeamId}
        onAdded={handleMemberAdded}
      />

      <ConfirmDialog
        open={Boolean(memberToRemove)}
        onClose={() => setMemberToRemove(null)}
        onConfirm={handleConfirmRemove}
        loading={removing}
        title="Remove team member"
        message={`Are you sure you want to remove ${getDisplayName(memberToRemove?.user, "this member")} from ${selectedTeam?.name || "this team"}? They will lose access to this team's projects and activities.`}
        confirmLabel="Remove member"
      />
    </div>
  );
}
