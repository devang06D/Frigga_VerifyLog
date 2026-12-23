import { z } from "zod";

const repositoryUrlSchema = z
  .string()
  .trim()
  .max(300)
  .refine(
    value =>
      value === "" ||
      /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(value),
    {
      message: "Provide a valid GitHub repository URL"
    }
  );

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(100),

  description: z
    .string()
    .trim()
    .max(1000)
    .optional()
    .default(""),

  repositoryUrl: repositoryUrlSchema
    .optional()
    .default("")
}).strict();

export const updateProjectSchema = z.object({
  name: z.string().trim().min(2).max(100).optional(),

  description: z
    .string()
    .trim()
    .max(1000)
    .optional(),

  repositoryUrl: repositoryUrlSchema.optional(),

  status: z.enum([
    "active",
    "archived"
  ]).optional()

}).strict().refine(
  data => Object.keys(data).length > 0,
  {
    message: "At least one field must be provided"
  }
);