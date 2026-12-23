import { Link } from "react-router-dom";
import { ArrowRight, Archive, Pencil } from "lucide-react";

import useAuth from "../../hooks/useAuth";
import useWorkspace from "../../hooks/useWorkspace";
import {
  getEntityId,
  getDisplayName,
  formatCategory,
  formatToolName,
  formatDate,
  formatPercentage,
  buildActivityUrl,
  canEditActivity,
  canArchiveActivity
} from "../../utils/format";
import Badge from "../ui/Badge";
import ProgressBar from "../ui/ProgressBar";
import DataTable from "../ui/DataTable";

export default function ActivityTable({
  activities,
  showProject = false,
  onArchive,
  emptyContent
}) {
  const { user } = useAuth();
  const { selectedTeamId, currentRole } = useWorkspace();

  const columns = [
    {
      key: "title",
      header: "Activity",
      render: row => {
        const teamId = row._teamId || selectedTeamId;
        const projectId = row._projectId || getEntityId(row.project);
        const activityId = getEntityId(row);

        return (
          <div className="min-w-[180px] max-w-[280px]">
            <Link
              to={buildActivityUrl(teamId, projectId, activityId)}
              className="font-semibold text-foreground hover:text-primary"
            >
              {row.title}
            </Link>
            {showProject && row._projectName && (
              <p className="mt-0.5 truncate text-xs text-muted">
                {row._projectName}
              </p>
            )}
          </div>
        );
      }
    },
    {
      key: "aiTool",
      header: "AI Tool",
      cellClassName: "whitespace-nowrap text-xs text-foreground",
      render: row => formatToolName(row)
    },
    {
      key: "category",
      header: "Category",
      cellClassName: "whitespace-nowrap text-xs text-muted",
      render: row => formatCategory(row.category)
    },
    {
      key: "risk",
      header: "Risk",
      render: row => (
        <Badge value={row.riskAssessment?.riskLevel} />
      )
    },
    {
      key: "coverage",
      header: "Coverage",
      render: row => (
        <div className="w-24">
          <div className="mb-1 flex justify-between text-[11px]">
            <span className="font-semibold text-foreground">
              {formatPercentage(row.coverage)}
            </span>
          </div>
          <ProgressBar
            value={row.coverage}
            threshold={row.verification?.minimumCoverage}
            size="sm"
          />
        </div>
      )
    },
    {
      key: "status",
      header: "Status",
      render: row => <Badge value={row.status} />
    },
    {
      key: "outcome",
      header: "Outcome",
      render: row => <Badge value={row.outcome} />
    },
    {
      key: "createdBy",
      header: "Created by",
      cellClassName: "whitespace-nowrap text-xs text-muted",
      render: row => getDisplayName(row.createdBy)
    },
    {
      key: "createdAt",
      header: "Created",
      cellClassName: "whitespace-nowrap text-xs text-muted",
      render: row => formatDate(row.createdAt)
    },
    {
      key: "actions",
      header: "Actions",
      headerClassName: "text-right",
      cellClassName: "text-right whitespace-nowrap",
      render: row => {
        const teamId = row._teamId || selectedTeamId;
        const projectId = row._projectId || getEntityId(row.project);
        const activityId = getEntityId(row);
        const isProjectActive = row._projectStatus !== "archived";
        const editable = isProjectActive && canEditActivity(row, user, currentRole);
        const archivable = isProjectActive && canArchiveActivity(row, user, currentRole);

        return (
          <div className="inline-flex items-center justify-end gap-1.5">
            {editable && (
              <Link
                to={buildActivityUrl(teamId, projectId, activityId, "/edit")}
                aria-label={`Edit ${row.title}`}
                title="Edit activity"
                className="rounded-lg p-1.5 text-muted hover:bg-surface hover:text-foreground"
              >
                <Pencil size={14} />
              </Link>
            )}
            {archivable && onArchive && (
              <button
                type="button"
                onClick={() => onArchive(row)}
                aria-label={`Archive ${row.title}`}
                title="Archive activity"
                className="rounded-lg p-1.5 text-muted hover:bg-danger/10 hover:text-danger"
              >
                <Archive size={14} />
              </button>
            )}
            <Link
              to={buildActivityUrl(teamId, projectId, activityId)}
              aria-label={`View details for ${row.title}`}
              className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2.5 py-1 text-xs font-medium text-primary hover:border-primary/40 hover:bg-surface"
            >
              Open
              <ArrowRight size={12} />
            </Link>
          </div>
        );
      }
    }
  ];

  return (
    <DataTable
      columns={columns}
      data={activities}
      rowKey={row => getEntityId(row)}
      emptyContent={emptyContent}
    />
  );
}
