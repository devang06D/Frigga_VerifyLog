import { describe, it, expect } from "vitest";
import {
  escapeMarkdownInline,
  toSafeBlockquote,
  toSafeCodeFence,
  buildSafeFilename,
  sanitizeExternalLink
} from "../src/utils/markdown.js";
import {
  buildActivityReportMarkdown,
  buildAiUsageReportMarkdown,
  MAX_REPORT_BYTES
} from "../src/services/report.service.js";

describe("Markdown escaping and filename safety", () => {
  it("escapes HTML, table pipes, and Markdown syntax in inline text", () => {
    const escaped = escapeMarkdownInline("<script>alert(1)</script> | # Heading *bold*");
    expect(escaped).not.toContain("<script>");
    expect(escaped).toContain("&lt;script&gt;");
    expect(escaped).toContain("\\|");
    expect(escaped).toContain("\\#");
    expect(escaped).toContain("\\*bold\\*");
  });

  it("uses dynamic fence length so embedded backticks cannot escape code blocks", () => {
    const fenced = toSafeCodeFence("hello ```world```", "js");
    expect(fenced.startsWith("````js\n")).toBe(true);
    expect(fenced.endsWith("\n````")).toBe(true);
  });

  it("escapes angle brackets in blockquotes", () => {
    const quote = toSafeBlockquote("Line 1\n<img src=x onerror=alert(1)>");
    expect(quote).not.toContain("<img");
    expect(quote).toContain("&lt;img");
  });

  it("sanitizes filenames against path traversal and special characters", () => {
    const filename = buildSafeFilename("report", "../../../etc/passwd!@#$");
    expect(filename).not.toContain("..");
    expect(filename).not.toContain("/");
    expect(filename).not.toContain("\\");
    expect(filename.endsWith(".md")).toBe(true);
  });

  it("rejects unsafe URL schemes", () => {
    expect(sanitizeExternalLink("javascript:alert(1)")).toBeNull();
    expect(sanitizeExternalLink("https://github.com/org/repo")).toBe("https://github.com/org/repo");
  });
});

describe("Report generators", () => {
  it("marks draft/incomplete activity reports clearly as pending verification", () => {
    const report = buildActivityReportMarkdown({
      team: { name: "Platform" },
      project: { name: "Core API", repositoryUrl: "https://github.com/acme/core" },
      activity: {
        title: "Add user export <script>",
        aiTool: "Claude",
        category: "backend",
        status: "draft",
        outcome: "pending",
        coverage: 20,
        promptSummary: "Generate CSV export route",
        aiContribution: "",
        manualChanges: "",
        filesTouched: [],
        riskAssessment: {
          baseRisk: "high",
          riskLevel: "high",
          riskScore: 3,
          escalated: false,
          policyVersion: "1.0.0",
          reasons: [{ source: "category", risk: "high", message: "Category: backend" }]
        },
        verification: {
          minimumCoverage: 85,
          checklist: [
            { checkId: "independent_review", label: "Independent review", required: true, weight: 20, completed: false, evidence: "" }
          ]
        }
      },
      auditLogs: []
    });

    expect(report.filename).toMatch(/^activity-report-.*\.md$/);
    expect(report.content).toContain("Pending Verification Notice");
    expect(report.content).toContain("not** completed or approved");
    expect(report.content).not.toContain("<script>");
    expect(Buffer.byteLength(report.content, "utf8")).toBeLessThanOrEqual(MAX_REPORT_BYTES);
  });

  it("preserves actual AI tools in disclosure report and never relabels them as Code0", () => {
    const report = buildAiUsageReportMarkdown({
      team: { name: "Frigga Intern Team" },
      activities: [
        {
          title: "Frontend Dashboard",
          project: { name: "VerifyLog" },
          aiTool: "Other",
          customToolName: "Antigravity",
          category: "frontend",
          status: "draft",
          outcome: "pending",
          coverage: 0,
          promptSummary: "Build dashboard charts",
          aiContribution: "Created Recharts components",
          manualChanges: "Pending review",
          riskAssessment: { riskLevel: "medium" },
          verification: { checklist: [{ checkId: "independent_review", label: "Independent review", required: true, completed: false }] }
        }
      ]
    });

    expect(report.content).toContain("Other (Antigravity)");
    expect(report.content).toContain("Pending / Not yet completed.");
    expect(report.content).toContain("never** relabeled as Code0");
  });
});
