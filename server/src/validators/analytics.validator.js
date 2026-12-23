import mongoose from "mongoose";
import { z } from "zod";
import {
  AI_TOOLS,
  ACTIVITY_STATUS,
  ACTIVITY_OUTCOME
} from "../config/activity.config.js";
import {
  ACTIVITY_CATEGORIES,
  RISK_LEVELS
} from "../config/risk.config.js";

const MAX_DATE_RANGE_DAYS = 366;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

export function parseDateBound(raw, endOfDay = false) {
  if (typeof raw !== "string" || !raw.trim()) return null;
  const trimmed = raw.trim();

  if (DATE_ONLY_REGEX.test(trimmed)) {
    const iso = endOfDay
      ? `${trimmed}T23:59:59.999Z`
      : `${trimmed}T00:00:00.000Z`;
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return null;
    if (date.toISOString().slice(0, 10) !== trimmed) return null;
    return date;
  }

  const parsed = new Date(trimmed);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed;
}

const optionalEnum = (values) =>
  z.string().trim().optional().refine(
    value => !value || values.includes(value),
    { message: `Must be one of: ${values.join(", ")}` }
  );

export const analyticsQuerySchema = z.object({
  projectId: z.string().trim().optional().refine(
    value => !value || mongoose.isObjectIdOrHexString(value),
    { message: "Invalid project ID" }
  ),
  startDate: z.string().trim().optional(),
  endDate: z.string().trim().optional(),
  aiTool: optionalEnum(AI_TOOLS),
  category: optionalEnum(ACTIVITY_CATEGORIES),
  riskLevel: optionalEnum(Object.values(RISK_LEVELS)),
  status: optionalEnum(Object.values(ACTIVITY_STATUS)),
  outcome: optionalEnum(Object.values(ACTIVITY_OUTCOME)),
  includeArchived: z.enum(["true", "false"]).optional().default("false"),
  interval: z.enum(["day", "week"]).optional().default("day")
}).strict();

/**
 * Validates and normalizes analytics query parameters strictly in UTC.
 * Rejects invalid date formats, reversed ranges, and ranges > 366 days.
 */
export function parseAnalyticsFilters(rawQuery = {}) {
  const parsed = analyticsQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(issue => ({
        field: issue.path.join(".") || "query",
        message: issue.message
      }))
    };
  }

  const data = parsed.data;
  const startDate = data.startDate ? parseDateBound(data.startDate, false) : null;
  const endDate = data.endDate ? parseDateBound(data.endDate, true) : null;

  if (data.startDate && !startDate) {
    return {
      ok: false,
      errors: [{ field: "startDate", message: "Provide a valid ISO date (YYYY-MM-DD)" }]
    };
  }

  if (data.endDate && !endDate) {
    return {
      ok: false,
      errors: [{ field: "endDate", message: "Provide a valid ISO date (YYYY-MM-DD)" }]
    };
  }

  if (startDate && endDate && startDate.getTime() > endDate.getTime()) {
    return {
      ok: false,
      errors: [{ field: "dateRange", message: "startDate must not be after endDate" }]
    };
  }

  if (startDate && endDate) {
    const diffDays = (endDate.getTime() - startDate.getTime()) / (24 * 60 * 60 * 1000);
    if (diffDays > MAX_DATE_RANGE_DAYS) {
      return {
        ok: false,
        errors: [{ field: "dateRange", message: `Date range must not exceed ${MAX_DATE_RANGE_DAYS} days` }]
      };
    }
  }

  return {
    ok: true,
    filters: {
      projectId: data.projectId || null,
      startDate,
      endDate,
      startDateRaw: data.startDate || null,
      endDateRaw: data.endDate || null,
      aiTool: data.aiTool || null,
      category: data.category || null,
      riskLevel: data.riskLevel || null,
      status: data.status || null,
      outcome: data.outcome || null,
      includeArchived: data.includeArchived === "true",
      interval: data.interval || "day"
    }
  };
}
