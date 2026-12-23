import mongoose from "mongoose";
import { z } from "zod";

export const MAX_AI_USAGE_ACTIVITIES = 50;

const objectIdString = z.string().trim().refine(
  value => mongoose.isObjectIdOrHexString(value),
  { message: "Invalid ObjectId" }
);

export const aiUsageReportSchema = z.object({
  activityIds: z
    .array(objectIdString)
    .min(1, "Select at least one activity")
    .max(MAX_AI_USAGE_ACTIVITIES, `Maximum ${MAX_AI_USAGE_ACTIVITIES} activities per report`),

  title: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .optional(),

  notes: z
    .string()
    .trim()
    .max(2000)
    .optional()
    .default("")
}).strict();
