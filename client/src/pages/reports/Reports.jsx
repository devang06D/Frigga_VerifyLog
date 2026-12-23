import { useState, useMemo } from "react";
import { FileText, Download, FolderKanban, ShieldCheck } from "lucide-react";
import toast from "react-hot-toast";

import useWorkspace from "../../hooks/useWorkspace";
import useScopedActivities from "../../hooks/useScopedActivities";
import { reportApi, triggerMarkdownDownload } from "../../api/report.api";
import { getApiError } from "../../utils/apiError";
import { getEntityId, formatToolName, formatDate } from "../../utils/format";

import PageHeader from "../../components/ui/PageHeader";
import Card from "../../components/ui/Card";
import Button from "../../components/ui/Button";
import Badge from "../../components/ui/Badge";
import Input from "../../components/ui/Input";
import Select from "../../components/ui/Select";
import Textarea from "../../components/ui/Textarea";
import SearchInput from "../../components/ui/SearchInput";
import EmptyState from "../../components/ui/EmptyState";
import ReportModal from "../../components/reports/ReportModal";

export default function Reports() {
  const {
    selectedTeam,
    selectedTeamId,
    projects,
    selectedProjectId
  } = useWorkspace();

  const { activities, loading: loadingActivities } = useScopedActivities({
    teamId: selectedTeamId,
    projects,
    projectId: ""
  });

  // Project report state
  const [reportProjectId, setReportProjectId] = useState(selectedProjectId || "");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [includeArchived, setIncludeArchived] = useState(false);

  // AI usage report builder state
  const [search, setSearch] = useState("");
  const [selectedActivityIds, setSelectedActivityIds] = useState([]);
  const [disclosureTitle, setDisclosureTitle] = useState("AI Usage Disclosure Report");
  const [disclosureNotes, setDisclosureNotes] = useState("");

  // Shared preview modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [modalTitle, setModalTitle] = useState("Report Preview");
  const [modalLoading, setModalLoading] = useState(false);
  const [modalError, setModalError] = useState("");
  const [reportData, setReportData] = useState({ content: "", filename: "" });

  const effectiveProjectId =
    reportProjectId && projects.some(p => getEntityId(p) === reportProjectId)
      ? reportProjectId
      : (projects[0] ? getEntityId(projects[0]) : "");

  const filteredActivities = useMemo(() => {
    const query = search.trim().toLowerCase();
    if (!query) return activities;
    return activities.filter(
      a =>
        a.title?.toLowerCase().includes(query) ||
        formatToolName(a).toLowerCase().includes(query) ||
        a._projectName?.toLowerCase().includes(query)
    );
  }, [activities, search]);

  const toggleActivity = (id) => {
    setSelectedActivityIds(prev =>
      prev.includes(id)
        ? prev.filter(item => item !== id)
        : prev.length < 50
          ? [...prev, id]
          : prev
    );
  };

  const handleGenerateProjectReport = async (downloadImmediately = false) => {
    if (!selectedTeamId || !effectiveProjectId) {
      toast.error("Select a project first");
      return;
    }

    setModalTitle("Project Verification Report");
    setModalError("");
    setModalLoading(true);
    setReportData({ content: "", filename: "" });
    if (!downloadImmediately) setModalOpen(true);

    try {
      const result = await reportApi.getProjectReport(selectedTeamId, effectiveProjectId, {
        startDate: startDate || undefined,
        endDate: endDate || undefined,
        includeArchived: includeArchived ? "true" : "false"
      });
      setReportData(result);
      if (downloadImmediately) {
        triggerMarkdownDownload(result.content, result.filename);
        toast.success(`Downloaded ${result.filename}`);
      }
    } catch (err) {
      const msg = getApiError(err);
      setModalError(msg);
      toast.error(msg);
    } finally {
      setModalLoading(false);
    }
  };

  const handleGenerateDisclosure = async (downloadImmediately = false) => {
    if (selectedActivityIds.length === 0) {
      toast.error("Select at least one activity for the disclosure report");
      return;
    }

    setModalTitle("AI Usage Disclosure Report");
    setModalError("");
    setModalLoading(true);
    setReportData({ content: "", filename: "" });
    if (!downloadImmediately) setModalOpen(true);

    try {
      const result = await reportApi.createAiUsageReport(selectedTeamId, {
        activityIds: selectedActivityIds,
        title: disclosureTitle.trim() || "AI Usage Disclosure Report",
        notes: disclosureNotes.trim()
      });
      setReportData(result);
      if (downloadImmediately) {
        triggerMarkdownDownload(result.content, result.filename);
        toast.success(`Downloaded ${result.filename}`);
      }
    } catch (err) {
      const msg = getApiError(err);
      setModalError(msg);
      toast.error(msg);
    } finally {
      setModalLoading(false);
    }
  };

  if (!selectedTeamId) {
    return (
      <div>
        <PageHeader title="Reports Center" description="Generate portable Markdown verification and AI disclosure reports." />
        <EmptyState
          icon={FileText}
          title="No workspace team selected"
          description="Create or select a team workspace to generate reports."
        />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <PageHeader
        title="Reports Center"
        description={`Generate downloadable Markdown reports from authorized records in ${selectedTeam?.name || "your team"}.`}
        className="mb-0"
      />

      {/* Project Verification Report */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5 border-b border-border pb-3">
          <div className="rounded-lg bg-info/10 p-2 text-info">
            <FolderKanban size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              Project Verification Report
            </h2>
            <p className="text-xs text-muted">
              Includes summary metrics, distributions, bottlenecks, activity table, and recent audit history.
            </p>
          </div>
        </div>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Select
            label="Project"
            value={effectiveProjectId}
            onChange={e => setReportProjectId(e.target.value)}
            options={projects.map(p => ({ value: getEntityId(p), label: p.name }))}
            className="py-2 text-xs"
            containerClassName="space-y-1"
          />

          <Input
            label="Start date (UTC)"
            type="date"
            value={startDate}
            onChange={e => setStartDate(e.target.value)}
            className="py-2 text-xs"
          />

          <Input
            label="End date (UTC)"
            type="date"
            value={endDate}
            onChange={e => setEndDate(e.target.value)}
            className="py-2 text-xs"
          />

          <div className="flex items-end pb-2">
            <label className="flex items-center gap-2 text-xs text-muted cursor-pointer">
              <input
                type="checkbox"
                checked={includeArchived}
                onChange={e => setIncludeArchived(e.target.checked)}
                className="h-3.5 w-3.5 rounded accent-primary"
              />
              Include archived activities
            </label>
          </div>
        </div>

        <div className="flex flex-wrap justify-end gap-2.5">
          <Button
            variant="secondary"
            size="sm"
            disabled={!effectiveProjectId}
            onClick={() => handleGenerateProjectReport(false)}
          >
            <FileText size={14} />
            Preview Markdown
          </Button>
          <Button
            size="sm"
            disabled={!effectiveProjectId}
            loading={modalLoading && modalTitle === "Project Verification Report"}
            onClick={() => handleGenerateProjectReport(true)}
          >
            <Download size={14} />
            Download .md
          </Button>
        </div>
      </Card>

      {/* AI Usage Disclosure Report Builder */}
      <Card className="space-y-4">
        <div className="flex items-center gap-2.5 border-b border-border pb-3">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <ShieldCheck size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              AI Usage Disclosure Report Builder
            </h2>
            <p className="text-xs text-muted">
              Select activities to document actual AI tools used, verification performed, manual edits, and review outcomes. Non-Code0 tools are never relabeled as Code0.
            </p>
          </div>
        </div>

        <div className="grid gap-4 md:grid-cols-2">
          <Input
            label="Report title"
            value={disclosureTitle}
            onChange={e => setDisclosureTitle(e.target.value)}
            maxLength={120}
          />
          <div className="flex items-end">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Filter activities by title, tool, or project..."
              className="w-full"
            />
          </div>
        </div>

        <Textarea
          label="Optional author notes"
          placeholder="Add context about the reporting period, assessment scope, or known tooling limitations..."
          value={disclosureNotes}
          onChange={e => setDisclosureNotes(e.target.value)}
          rows={2}
          maxLength={2000}
        />

        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-muted">
              Selected: <strong className="text-foreground">{selectedActivityIds.length}</strong> / 50 max
            </span>
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() =>
                  setSelectedActivityIds(filteredActivities.slice(0, 50).map(a => getEntityId(a)))
                }
                className="text-primary hover:underline"
              >
                Select visible
              </button>
              <button
                type="button"
                onClick={() => setSelectedActivityIds([])}
                className="text-muted hover:text-foreground"
              >
                Clear
              </button>
            </div>
          </div>

          {loadingActivities ? (
            <div className="h-32 animate-pulse rounded-lg bg-background" />
          ) : filteredActivities.length === 0 ? (
            <p className="rounded-lg border border-dashed border-border bg-background/40 p-5 text-center text-xs text-muted">
              No activities available in this team.
            </p>
          ) : (
            <ul className="max-h-72 space-y-1.5 overflow-y-auto pr-1">
              {filteredActivities.map(activity => {
                const id = getEntityId(activity);
                const checked = selectedActivityIds.includes(id);
                return (
                  <li key={id}>
                    <label
                      className={
                        checked
                          ? "flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-primary/50 bg-primary/5 px-3 py-2.5 text-xs"
                          : "flex cursor-pointer items-center justify-between gap-3 rounded-lg border border-border bg-background px-3 py-2.5 text-xs hover:border-slate-500"
                      }
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleActivity(id)}
                          className="h-4 w-4 shrink-0 rounded accent-primary"
                        />
                        <div className="min-w-0">
                          <p className="truncate font-medium text-foreground">
                            {activity.title}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {activity._projectName} · {formatToolName(activity)} · {formatDate(activity.createdAt)}
                          </p>
                        </div>
                      </div>
                      <div className="flex shrink-0 items-center gap-1.5">
                        <Badge value={activity.riskAssessment?.riskLevel} className="px-2 py-0 text-[10px]" />
                        <Badge value={activity.status} className="px-2 py-0 text-[10px]" />
                      </div>
                    </label>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex flex-wrap justify-end gap-2.5 border-t border-border pt-3">
          <Button
            variant="secondary"
            size="sm"
            disabled={selectedActivityIds.length === 0}
            onClick={() => handleGenerateDisclosure(false)}
          >
            <FileText size={14} />
            Preview Markdown
          </Button>
          <Button
            size="sm"
            disabled={selectedActivityIds.length === 0}
            loading={modalLoading && modalTitle === "AI Usage Disclosure Report"}
            onClick={() => handleGenerateDisclosure(true)}
          >
            <Download size={14} />
            Download .md
          </Button>
        </div>
      </Card>

      <ReportModal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={modalTitle}
        filename={reportData.filename}
        content={reportData.content}
        loading={modalLoading}
        error={modalError}
      />
    </div>
  );
}
