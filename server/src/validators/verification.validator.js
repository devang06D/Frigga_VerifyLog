import { z } from "zod";

import {
  ACTIVITY_OUTCOME
} from "../config/activity.config.js";

export const updateCheckSchema = z.object({
  completed: z.boolean(),

  evidence: z.string()
    .trim()
    .max(5000)
    .optional()
    .default("")
}).strict();

export const submitVerificationSchema =
  z.object({}).strict();

export const reviewActivitySchema = z.object({

  outcome: z.enum([
    ACTIVITY_OUTCOME.ACCEPTED,
    ACTIVITY_OUTCOME.MODIFIED_ACCEPTED,
    ACTIVITY_OUTCOME.REJECTED
  ]),

  comments: z.string()
    .trim()
    .min(10)
    .max(5000)

}).strict();