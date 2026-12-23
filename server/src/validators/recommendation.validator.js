import { z } from "zod";

export const generateRecommendationSchema = z.object({
  forceRefresh: z.boolean().optional().default(false)
}).strict();

const potentialRiskSchema = z.object({
  title: z.string().trim().min(1).max(200),
  severity: z.enum(["low", "medium", "high", "critical"]),
  explanation: z.string().trim().min(1).max(600)
}).strict();

const recommendedTestSchema = z.object({
  title: z.string().trim().min(1).max(200),
  type: z.enum(["manual", "automated"]),
  priority: z.enum(["low", "medium", "high"]),
  expectedResult: z.string().trim().min(1).max(500)
}).strict();

export const recommendationOutputSchema = z.object({
  summary: z.string().trim().min(1).max(1500),
  potentialRisks: z.array(potentialRiskSchema).max(10).default([]),
  recommendedTests: z.array(recommendedTestSchema).max(12).default([]),
  edgeCases: z.array(z.string().trim().min(1).max(400)).max(12).default([]),
  securityConsiderations: z.array(z.string().trim().min(1).max(400)).max(10).default([]),
  evidenceSuggestions: z.array(z.string().trim().min(1).max(400)).max(10).default([]),
  limitations: z.array(z.string().trim().min(1).max(400)).max(8).default([])
}).strict();
