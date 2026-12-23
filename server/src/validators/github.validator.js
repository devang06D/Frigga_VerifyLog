import { z } from "zod";

export const COMMIT_SHA_REGEX = /^[a-f0-9]{7,40}$/i;

export const linkCommitSchema = z.object({
  sha: z
    .string()
    .trim()
    .regex(COMMIT_SHA_REGEX, "Provide a valid GitHub commit SHA (7-40 hex characters)"),

  syncFiles: z
    .boolean()
    .optional()
    .default(false)
}).strict();
