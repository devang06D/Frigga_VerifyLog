import { describe, it, expect, vi, afterEach } from "vitest";
import {
  sanitizeTextForAi,
  buildSanitizedContext,
  buildVerificationPrompt,
  parseAndValidateAiResponse,
  generateVerificationRecommendations,
  GeminiServiceError
} from "../src/services/gemini.service.js";
import {
  computeContextFingerprint,
  isRecommendationStale
} from "../src/services/recommendation.service.js";

const originalKey = process.env.GEMINI_API_KEY;
const originalModel = process.env.GEMINI_MODEL;

afterEach(() => {
  if (originalKey === undefined) {
    delete process.env.GEMINI_API_KEY;
  } else {
    process.env.GEMINI_API_KEY = originalKey;
  }

  if (originalModel === undefined) {
    delete process.env.GEMINI_MODEL;
  } else {
    process.env.GEMINI_MODEL = originalModel;
  }
});

const validAiOutput = {
  summary: "Focus testing on token expiry, malformed headers, and role checks.",
  potentialRisks: [
    {
      title: "Expired token bypass",
      severity: "critical",
      explanation: "If JWT expiry is ignored, stale sessions stay authorized."
    }
  ],
  recommendedTests: [
    {
      title: "Reject expired Bearer token",
      type: "automated",
      priority: "high",
      expectedResult: "API returns HTTP 401."
    }
  ],
  edgeCases: ["Empty Authorization header", "Malformed JWT payload"],
  securityConsiderations: ["Verify algorithm pinning"],
  evidenceSuggestions: ["Attach Vitest output for middleware auth tests"],
  limitations: ["Advisory only; does not inspect full source repository."]
};

const sampleActivity = {
  title: "Add JWT auth middleware",
  category: "authentication",
  aiTool: "Claude",
  promptSummary: "Generate middleware using Bearer eyJhbGciOiJIUzI1NiJ9.abcdef12345.sig12345 for dev@example.com",
  aiContribution: "Created auth check with password=supersecretvalue and mongodb+srv://user:pass@cluster/db",
  manualChanges: "Hardened role check",
  filesTouched: ["server/src/middleware/auth.middleware.js"],
  indicators: { modifiesAccessControl: true },
  riskAssessment: {
    baseRisk: "critical",
    riskLevel: "critical",
    escalated: false,
    reasons: [{ source: "category", risk: "critical", message: "Category: authentication" }]
  },
  verification: {
    checklist: [
      { checkId: "independent_review", label: "Independent review", required: true, completed: false }
    ]
  }
};

describe("Gemini input sanitization and prompt safety", () => {
  it("redacts tokens, JWTs, API keys, DB URIs, passwords, and emails", () => {
    const cleaned = sanitizeTextForAi(
      "Bearer abc.def.ghi eyJhbGciOiJIUzI1NiJ9.aaaaaaaaa.bbbbbbb AIzaSyDummyKeyValue1234567890 password=secret mongodb+srv://u:p@host/db user@example.com"
    );

    expect(cleaned).not.toContain("abc.def.ghi");
    expect(cleaned).not.toContain("eyJhbGciOiJIUzI1NiJ9");
    expect(cleaned).not.toContain("AIzaSyDummyKeyValue");
    expect(cleaned).not.toContain("password=secret");
    expect(cleaned).not.toContain("mongodb+srv://");
    expect(cleaned).not.toContain("user@example.com");
  });

  it("builds minimized context wrapped inside untrusted data delimiters", () => {
    const context = buildSanitizedContext(sampleActivity);
    expect(context.promptSummary).not.toContain("dev@example.com");
    expect(context.aiContribution).not.toContain("supersecretvalue");
    expect(context.aiContribution).not.toContain("mongodb+srv://");
    expect(context.activeIndicators).toEqual(["modifiesAccessControl"]);

    const prompt = buildVerificationPrompt(context);
    expect(prompt).toContain("<untrusted_activity_data>");
    expect(prompt).toContain("</untrusted_activity_data>");
  });
});

describe("Gemini output validation and error handling", () => {
  it("parses and validates conforming structured JSON", () => {
    const parsed = parseAndValidateAiResponse(JSON.stringify(validAiOutput));
    expect(parsed.summary).toBe(validAiOutput.summary);
    expect(parsed.recommendedTests).toHaveLength(1);
  });

  it("rejects empty, malformed, and schema-invalid responses", () => {
    expect(() => parseAndValidateAiResponse("")).toThrow(GeminiServiceError);
    expect(() => parseAndValidateAiResponse("{not-json")).toThrow(GeminiServiceError);
    expect(() =>
      parseAndValidateAiResponse(JSON.stringify({ summary: "ok", extraField: true }))
    ).toThrow(GeminiServiceError);
  });

  it("returns graceful 503 when GEMINI_API_KEY is missing", async () => {
    delete process.env.GEMINI_API_KEY;
    await expect(
      generateVerificationRecommendations(sampleActivity)
    ).rejects.toMatchObject({
      status: 503,
      code: "GEMINI_NOT_CONFIGURED"
    });
  });

  it("uses injected client and returns structured output", async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockResolvedValue({
          text: JSON.stringify(validAiOutput)
        })
      }
    };

    const result = await generateVerificationRecommendations(sampleActivity, {
      client: mockClient,
      model: "gemini-2.5-flash"
    });

    expect(result.provider).toBe("gemini");
    expect(result.model).toBe("gemini-2.5-flash");
    expect(result.output.potentialRisks[0].severity).toBe("critical");
  });

  it("maps provider rate limit errors cleanly", async () => {
    const mockClient = {
      models: {
        generateContent: vi.fn().mockRejectedValue({
          status: 429,
          message: "Quota exceeded"
        })
      }
    };

    await expect(
      generateVerificationRecommendations(sampleActivity, { client: mockClient })
    ).rejects.toMatchObject({
      status: 429,
      code: "GEMINI_RATE_LIMITED"
    });
  });
});

describe("Recommendation staleness fingerprinting", () => {
  it("marks recommendation stale when risk-relevant activity data changes", () => {
    const fp1 = computeContextFingerprint(sampleActivity);
    const recommendation = { contextFingerprint: fp1 };

    expect(isRecommendationStale(recommendation, sampleActivity)).toBe(false);

    const modified = {
      ...sampleActivity,
      filesTouched: [...sampleActivity.filesTouched, "server/src/config/permissions.js"]
    };
    expect(isRecommendationStale(recommendation, modified)).toBe(true);

    const withCommit = {
      ...sampleActivity,
      githubCommit: {
        repositoryFullName: "acme/verifylog",
        sha: "c".repeat(40),
        message: "Commit update",
        changedFiles: []
      }
    };
    expect(isRecommendationStale(recommendation, withCommit)).toBe(true);
  });
});
