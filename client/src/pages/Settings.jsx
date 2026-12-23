import {
  User,
  Shield,
  Lock,
  CheckCircle2,
  XCircle,
  LogOut
} from "lucide-react";

import useAuth from "../hooks/useAuth";
import useWorkspace from "../hooks/useWorkspace";
import {
  PERMISSION_LABELS,
  hasRolePermission
} from "../config/constants";
import { formatDateTime } from "../utils/format";

import PageHeader from "../components/ui/PageHeader";
import Card from "../components/ui/Card";
import Badge from "../components/ui/Badge";
import Button from "../components/ui/Button";

export default function Settings() {
  const { user, logout } = useAuth();
  const {
    selectedTeam,
    selectedProject,
    currentRole,
    teams,
    projects
  } = useWorkspace();

  return (
    <div className="space-y-6">
      <PageHeader
        title="Settings"
        description="Account details, active workspace permissions, and security architecture notes."
        actions={
          <Button variant="danger" size="sm" onClick={logout}>
            <LogOut size={15} />
            Sign out
          </Button>
        }
        className="mb-0"
      />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Account Information */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <User size={17} className="text-primary" />
            <h2 className="text-base font-semibold text-foreground">
              Authenticated Account
            </h2>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-muted">Full name</dt>
              <dd className="font-medium text-foreground">{user?.name || "—"}</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-muted">Email address</dt>
              <dd className="font-medium text-foreground">{user?.email || "—"}</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-muted">Account created</dt>
              <dd className="font-medium text-foreground">
                {formatDateTime(user?.createdAt)}
              </dd>
            </div>
          </dl>
        </Card>

        {/* Active Workspace Context */}
        <Card className="space-y-4">
          <div className="flex items-center gap-2 border-b border-border pb-3">
            <Shield size={17} className="text-primary" />
            <h2 className="text-base font-semibold text-foreground">
              Active Workspace Context
            </h2>
          </div>

          <dl className="space-y-3 text-sm">
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-muted">Accessible teams</dt>
              <dd className="font-medium text-foreground">{teams.length}</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-muted">Selected team</dt>
              <dd className="font-medium text-foreground">
                {selectedTeam?.name || "None selected"}
              </dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-muted">Your role in team</dt>
              <dd>{currentRole ? <Badge value={currentRole} /> : <span className="text-muted">—</span>}</dd>
            </div>
            <div className="flex flex-col gap-0.5 sm:flex-row sm:justify-between">
              <dt className="text-muted">Project filter</dt>
              <dd className="font-medium text-foreground">
                {selectedProject?.name || `All projects (${projects.length})`}
              </dd>
            </div>
          </dl>
        </Card>
      </div>

      {/* Role Permissions */}
      <Card className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Effective Permissions in Active Team
            </h2>
            <p className="mt-0.5 text-xs text-muted">
              Displayed for usability only. The Express backend remains the authoritative enforcement layer.
            </p>
          </div>
          {currentRole && <Badge value={currentRole} />}
        </div>

        {!currentRole ? (
          <p className="text-sm text-muted">
            Select or create a team to inspect role permissions.
          </p>
        ) : (
          <ul className="grid gap-2.5 sm:grid-cols-2">
            {PERMISSION_LABELS.map(item => {
              const allowed = hasRolePermission(currentRole, item.key);
              return (
                <li
                  key={item.key}
                  className="flex items-center gap-2.5 rounded-lg border border-border/70 bg-background px-3 py-2 text-xs"
                >
                  {allowed ? (
                    <CheckCircle2 size={15} className="shrink-0 text-success" />
                  ) : (
                    <XCircle size={15} className="shrink-0 text-muted/60" />
                  )}
                  <span className={allowed ? "text-foreground" : "text-muted"}>
                    {item.label}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>

      {/* Session Security Limitations */}
      <Card className="space-y-3 border-info/25 bg-info/5">
        <div className="flex items-center gap-2 text-info">
          <Lock size={17} />
          <h2 className="text-sm font-semibold">
            Session Security & Current Limitations
          </h2>
        </div>
        <ul className="list-disc space-y-1.5 pl-5 text-xs leading-relaxed text-muted">
          <li>
            Your JWT access token is stored strictly in JavaScript memory (never in <code className="text-foreground">localStorage</code> or <code className="text-foreground">sessionStorage</code>). Refreshing the browser tab ends your session and prompts you to sign in again.
          </li>
          <li>
            Only non-sensitive workspace identifiers (selected team ID and project ID) are remembered locally and are re-validated against your authorized backend teams on sign-in.
          </li>
          <li>
            Profile editing, password rotation, GitHub commit synchronization, and automated AI report exports are not part of Phase 6.
          </li>
        </ul>
      </Card>
    </div>
  );
}
