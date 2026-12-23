import { useState, useEffect, useCallback } from "react";
import {
  Sparkles,
  Copy,
  RefreshCw,
  AlertTriangle,
  Info,
  ShieldAlert,
  CheckSquare,
  AlertCircle
} from "lucide-react";
import toast from "react-hot-toast";

import Card from "../ui/Card";
import Badge from "../ui/Badge";
import Button from "../ui/Button";
import { recommendationApi } from "../../api/recommendation.api";
import { getApiError, isCanceledError } from "../../utils/apiError";
import { formatDateTime } from "../../utils/format";

export default function AiRecommendationsPanel({
  teamId,
  projectId,
  activityId,
  refreshKey = ""
}) {
  const [configured, setConfigured] = useState(null);
  const [modelName, setModelName] = useState("");
  const [recommendation, setRecommendation] = useState(null);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState("");

  const loadLatest = useCallback(async (signal) => {
    if (!teamId || !projectId || !activityId) return;
    setLoading(true);
    setError("");
    try {
      const data = await recommendationApi.getLatest(teamId, projectId, activityId, { signal });
      setConfigured(Boolean(data.configured));
      setModelName(data.model || "");
      setRecommendation(data.recommendation || null);
    } catch (err) {
      if (isCanceledError(err)) return;
      setError(getApiError(err));
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }, [teamId, projectId, activityId]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => {
      if (!controller.signal.aborted) {
        loadLatest(controller.signal);
      }
    });
    return () => controller.abort();
  }, [loadLatest, refreshKey]);

  const handleGenerate = async (forceRefresh = false) => {
    setGenerating(true);
    setError("");
    try {
      const data = await recommendationApi.generate(teamId, projectId, activityId, {
        forceRefresh
      });
      setConfigured(true);
      setRecommendation(data.recommendation || null);
      toast.success(
        data.cached
          ? "Loaded cached AI recommendations"
          : "AI verification recommendations generated"
      );
    } catch (err) {
      const msg = getApiError(err);
      setError(msg);
      toast.error(msg);
    } finally {
      setGenerating(false);
    }
  };

  const handleCopy = async (text, label = "Copied to clipboard") => {
    try {
      await navigator.clipboard.writeText(text);
      toast.success(label);
    } catch {
      toast.error("Unable to copy to clipboard");
    }
  };

  const output = recommendation?.output;

  return (
    <Card className="space-y-4">
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-border pb-3">
        <div className="flex items-center gap-2.5">
          <div className="rounded-lg bg-primary/10 p-2 text-primary">
            <Sparkles size={18} />
          </div>
          <div>
            <h2 className="text-base font-semibold text-foreground">
              AI Verification Assistant (Gemini)
            </h2>
            <p className="text-xs text-muted">
              Advisory only — never approves activities, completes checks, or modifies coverage.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {recommendation && (
            <Button
              variant="secondary"
              size="sm"
              loading={generating}
              disabled={configured === false}
              onClick={() => handleGenerate(true)}
            >
              <RefreshCw size={14} />
              Regenerate
            </Button>
          )}
          {!recommendation && (
            <Button
              size="sm"
              loading={generating}
              disabled={configured === false || loading}
              onClick={() => handleGenerate(false)}
            >
              <Sparkles size={14} />
              Generate recommendations
            </Button>
          )}
        </div>
      </div>

      {/* Data-sharing disclosure */}
      <div className="flex items-start gap-2 rounded-lg border border-info/25 bg-info/5 p-3 text-xs text-muted">
        <Info size={14} className="mt-0.5 shrink-0 text-info" />
        <p className="leading-relaxed">
          <span className="font-semibold text-foreground">External AI notice:</span>{" "}
          Clicking Generate sends sanitized, minimized activity metadata (title, category, summaries, risk reasons, file paths, and checklist labels — not source code, secrets, or emails) to Google Gemini. Requests are never sent automatically.
        </p>
      </div>

      {configured === false && (
        <div className="flex items-start gap-2 rounded-lg border border-warning/30 bg-warning/10 p-3 text-xs text-warning">
          <AlertCircle size={15} className="mt-0.5 shrink-0" />
          <span>
            AI recommendations are unavailable because <code className="text-foreground">GEMINI_API_KEY</code> is not configured on the server. Core verification workflows remain fully operational.
          </span>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-danger/30 bg-danger/10 p-3 text-xs text-danger"
        >
          {error}
        </div>
      )}

      {loading && (
        <div className="space-y-2.5">
          <div className="h-4 w-3/4 animate-pulse rounded bg-background" />
          <div className="h-20 animate-pulse rounded-lg bg-background" />
        </div>
      )}

      {!loading && !recommendation && configured !== false && !error && (
        <div className="rounded-lg border border-dashed border-border bg-background/40 p-5 text-center text-xs text-muted">
          No AI recommendations have been requested for this activity yet. Click <span className="font-semibold text-foreground">Generate recommendations</span> for advisory testing, edge-case, and security suggestions.
        </div>
      )}

      {!loading && recommendation && output && (
        <div className="space-y-4">
          {/* Mandatory advisory disclaimer + stale warning */}
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-warning/30 bg-warning/10 px-3.5 py-2.5 text-xs text-warning">
            <span className="font-semibold">
              AI-generated recommendations — independently verify before use.
            </span>
            <span className="text-[11px] opacity-90">
              {recommendation.provider} / {recommendation.model || modelName} · {formatDateTime(recommendation.createdAt)}
            </span>
          </div>

          {recommendation.stale && (
            <div className="flex items-start gap-2 rounded-lg border border-danger/30 bg-danger/10 px-3.5 py-2.5 text-xs text-danger">
              <AlertTriangle size={14} className="mt-0.5 shrink-0" />
              <span>
                This activity or its linked GitHub commit changed after these recommendations were generated. Regenerate to refresh suggestions for the current context.
              </span>
            </div>
          )}

          {/* Summary */}
          <div className="rounded-lg border border-border bg-background p-4">
            <h3 className="text-xs font-semibold uppercase tracking-wide text-muted">
              Verification Summary
            </h3>
            <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-foreground">
              {output.summary}
            </p>
          </div>

          {/* Potential Risks */}
          {output.potentialRisks?.length > 0 && (
            <div className="space-y-2">
              <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                <ShieldAlert size={13} className="text-warning" />
                Potential Risks ({output.potentialRisks.length})
              </h3>
              <ul className="space-y-2">
                {output.potentialRisks.map((risk, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-border bg-background p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{risk.title}</span>
                      <Badge value={risk.severity} className="px-2 py-0 text-[10px]" />
                    </div>
                    <p className="mt-1 text-muted">{risk.explanation}</p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Recommended Tests */}
          {output.recommendedTests?.length > 0 && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <h3 className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted">
                  <CheckSquare size={13} className="text-primary" />
                  Recommended Tests ({output.recommendedTests.length})
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      output.recommendedTests
                        .map(
                          test =>
                            `- [${test.type.toUpperCase()} / ${test.priority}] ${test.title} — Expected: ${test.expectedResult}`
                        )
                        .join("\n"),
                      "Suggested tests copied"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-background px-2 py-1 text-[11px] font-medium text-muted hover:text-foreground"
                >
                  <Copy size={11} />
                  Copy tests
                </button>
              </div>
              <ul className="space-y-2">
                {output.recommendedTests.map((test, index) => (
                  <li
                    key={index}
                    className="rounded-lg border border-border bg-background p-3 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-semibold text-foreground">{test.title}</span>
                      <div className="flex items-center gap-1.5">
                        <span className="rounded-full border border-border bg-surface px-2 py-0 text-[10px] capitalize text-muted">
                          {test.type}
                        </span>
                        <Badge
                          value={test.priority === "high" ? "high" : test.priority === "medium" ? "medium" : "low"}
                          label={`${test.priority} priority`}
                          className="px-2 py-0 text-[10px]"
                        />
                      </div>
                    </div>
                    <p className="mt-1 text-muted">
                      <span className="text-foreground/80">Expected:</span> {test.expectedResult}
                    </p>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* Edge Cases & Security Considerations */}
          <div className="grid gap-4 md:grid-cols-2">
            {output.edgeCases?.length > 0 && (
              <div className="rounded-lg border border-border bg-background p-3.5 text-xs">
                <h3 className="mb-2 font-semibold uppercase tracking-wide text-muted">
                  Edge Cases
                </h3>
                <ul className="list-disc space-y-1 pl-4 text-foreground/90">
                  {output.edgeCases.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            )}

            {output.securityConsiderations?.length > 0 && (
              <div className="rounded-lg border border-border bg-background p-3.5 text-xs">
                <h3 className="mb-2 font-semibold uppercase tracking-wide text-muted">
                  Security Considerations
                </h3>
                <ul className="list-disc space-y-1 pl-4 text-foreground/90">
                  {output.securityConsiderations.map((item, index) => (
                    <li key={index}>{item}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Evidence Suggestions */}
          {output.evidenceSuggestions?.length > 0 && (
            <div className="rounded-lg border border-border bg-background p-3.5 text-xs">
              <div className="mb-2 flex items-center justify-between gap-2">
                <h3 className="font-semibold uppercase tracking-wide text-muted">
                  Evidence Suggestions (perform tests before recording evidence)
                </h3>
                <button
                  type="button"
                  onClick={() =>
                    handleCopy(
                      output.evidenceSuggestions.map(item => `- ${item}`).join("\n"),
                      "Evidence checklist copied"
                    )
                  }
                  className="inline-flex items-center gap-1 rounded-md border border-border bg-surface px-2 py-0.5 text-[11px] font-medium text-muted hover:text-foreground"
                >
                  <Copy size={11} />
                  Copy
                </button>
              </div>
              <ul className="list-disc space-y-1 pl-4 text-foreground/90">
                {output.evidenceSuggestions.map((item, index) => (
                  <li key={index}>{item}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Limitations */}
          {output.limitations?.length > 0 && (
            <div className="rounded-lg border border-border/70 bg-sidebar/60 p-3 text-[11px] text-muted">
              <span className="font-semibold text-foreground">Limitations:</span>{" "}
              {output.limitations.join(" · ")}
            </div>
          )}
        </div>
      )}
    </Card>
  );
}
