import { z } from "zod";

const memberRoleSchema = z.enum([
  "developer",
  "reviewer"
]);

export const createTeamSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2)
    .max(80),

  description: z
    .string()
    .trim()
    .max(500)
    .optional()
    .default("")
}).strict();

export const addMemberSchema = z.object({
  email: z
    .string()
    .trim()
    .toLowerCase()
    .email()
    .max(254),

  role: memberRoleSchema.default("developer")
}).strict();

export const updateMemberRoleSchema = z.object({
  role: memberRoleSchema
}).strict();