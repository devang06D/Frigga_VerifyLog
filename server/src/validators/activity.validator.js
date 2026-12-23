import { z } from "zod";

import {
  AI_TOOLS
} from "../config/activity.config.js";

import {
  ACTIVITY_CATEGORIES,
  RISK_INDICATORS
} from "../config/risk.config.js";

const indicatorsSchema = z.object(
  Object.fromEntries(
    Object.keys(RISK_INDICATORS).map(key => [
      key,
      z.boolean().optional().default(false)
    ])
  )
).strict();

const activityFields = {

  title: z.string().trim().min(3).max(150),

  aiTool: z.enum(AI_TOOLS),

  customToolName: z.string()
    .trim()
    .max(80)
    .optional()
    .default(""),

  promptSummary: z.string()
    .trim()
    .min(10)
    .max(5000),

  aiContribution: z.string()
    .trim()
    .max(10000)
    .optional()
    .default(""),

  manualChanges: z.string()
    .trim()
    .max(10000)
    .optional()
    .default(""),

  category: z.enum(ACTIVITY_CATEGORIES),

  filesTouched: z.array(
    z.string().trim().min(1).max(500)
  )
    .max(100)
    .optional()
    .default([]),

  indicators: indicatorsSchema
    .optional()
    .default({})
};

export const createActivitySchema = z
  .object(activityFields)
  .strict()
  .refine(
    data =>
      data.aiTool !== "Other" ||
      Boolean(data.customToolName?.trim()),
    {
      message: "Custom AI tool name is required",
      path: ["customToolName"]
    }
  );

export const updateActivitySchema = z.object({

  title: activityFields.title.optional(),

  aiTool: activityFields.aiTool.optional(),

  customToolName: z.string()
    .trim()
    .max(80)
    .optional(),

  promptSummary:
    activityFields.promptSummary.optional(),

  aiContribution: z.string()
    .trim()
    .max(10000)
    .optional(),

  manualChanges: z.string()
    .trim()
    .max(10000)
    .optional(),

  category: activityFields.category.optional(),

  filesTouched: z.array(
    z.string().trim().min(1).max(500)
  ).max(100).optional(),

  indicators: indicatorsSchema
    .partial()
    .optional()

}).strict().refine(
  data => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided"
  }
);