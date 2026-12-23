import mongoose from "mongoose";

import {
  ACTIVITY_STATUS,
  ACTIVITY_OUTCOME,
  AI_TOOLS
} from "../config/activity.config.js";

import {
  ACTIVITY_CATEGORIES,
  RISK_LEVELS,
  RISK_INDICATORS
} from "../config/risk.config.js";

import {
  VERIFICATION_CHECKS
} from "../config/verification.config.js";

const ObjectId = mongoose.Schema.Types.ObjectId;

// Individual verification check
const verificationCheckSchema = new mongoose.Schema(
  {
    checkId: {
      type: String,
      enum: Object.keys(VERIFICATION_CHECKS),
      required: true
    },

    label: {
      type: String,
      required: true
    },

    description: {
      type: String,
      default: ""
    },

    weight: {
      type: Number,
      required: true,
      min: 1,
      max: 100
    },

    required: {
      type: Boolean,
      required: true
    },

    evidenceRequired: {
      type: Boolean,
      default: false
    },

    completed: {
      type: Boolean,
      default: false
    },

    evidence: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: ""
    },

    completedBy: {
      type: ObjectId,
      ref: "User",
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

// Explainable risk classification
const riskReasonSchema = new mongoose.Schema(
  {
    source: {
      type: String,
      enum: ["category", "file", "indicator"],
      required: true
    },

    risk: {
      type: String,
      enum: Object.values(RISK_LEVELS),
      required: true
    },

    message: {
      type: String,
      required: true
    }
  },
  { _id: false }
);

// Risk assessment snapshot
const riskAssessmentSchema = new mongoose.Schema(
  {
    category: {
      type: String,
      enum: ACTIVITY_CATEGORIES,
      required: true
    },

    baseRisk: {
      type: String,
      enum: Object.values(RISK_LEVELS),
      required: true
    },

    riskLevel: {
      type: String,
      enum: Object.values(RISK_LEVELS),
      required: true
    },

    riskScore: {
      type: Number,
      min: 1,
      max: 4,
      required: true
    },

    escalated: {
      type: Boolean,
      default: false
    },

    reasons: {
      type: [riskReasonSchema],
      default: []
    },

    policyVersion: {
      type: String,
      required: true
    }
  },
  { _id: false }
);

// Verification policy snapshot
const verificationSchema = new mongoose.Schema(
  {
    policyVersion: {
      type: String,
      required: true
    },

    riskLevel: {
      type: String,
      enum: Object.values(RISK_LEVELS),
      required: true
    },

    minimumCoverage: {
      type: Number,
      min: 0,
      max: 100,
      required: true
    },

    independentReviewRequired: {
      type: Boolean,
      default: true
    },

    totalApplicableWeight: {
      type: Number,
      min: 1,
      max: 100,
      required: true
    },

    requiredCheckCount: {
      type: Number,
      min: 0,
      required: true
    },

    optionalCheckCount: {
      type: Number,
      min: 0,
      required: true
    },

    checklist: {
      type: [verificationCheckSchema],
      required: true,
      validate: {
        validator: function (checks) {
          const ids = checks.map(c => c.checkId);

          return (
            checks.length > 0 &&
            new Set(ids).size === ids.length
          );
        },

        message: "Verification checks must be unique"
      }
    }
  },
  { _id: false }
);

// Human review decision
const reviewSchema = new mongoose.Schema(
  {
    reviewer: {
      type: ObjectId,
      ref: "User",
      default: null
    },

    comments: {
      type: String,
      trim: true,
      maxlength: 5000,
      default: ""
    },

    reviewedAt: {
      type: Date,
      default: null
    }
  },
  { _id: false }
);

// Snapshot of changed file metadata from GitHub commit
const githubChangedFileSchema = new mongoose.Schema(
  {
    filename: {
      type: String,
      trim: true,
      maxlength: 500,
      required: true
    },

    status: {
      type: String,
      trim: true,
      maxlength: 40,
      default: "modified"
    },

    additions: {
      type: Number,
      min: 0,
      default: 0
    },

    deletions: {
      type: Number,
      min: 0,
      default: 0
    },

    changes: {
      type: Number,
      min: 0,
      default: 0
    }
  },
  { _id: false }
);

// Optional immutable-snapshot reference to a verified GitHub commit
const githubCommitSchema = new mongoose.Schema(
  {
    repositoryFullName: {
      type: String,
      trim: true,
      maxlength: 200,
      required: true
    },

    repositoryUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      required: true
    },

    sha: {
      type: String,
      trim: true,
      maxlength: 40,
      required: true
    },

    message: {
      type: String,
      trim: true,
      maxlength: 2000,
      default: ""
    },

    url: {
      type: String,
      trim: true,
      maxlength: 400,
      required: true
    },

    authorName: {
      type: String,
      trim: true,
      maxlength: 120,
      default: ""
    },

    committedAt: {
      type: Date,
      default: null
    },

    changedFiles: {
      type: [githubChangedFileSchema],
      default: []
    },

    linkedAt: {
      type: Date,
      default: Date.now
    },

    linkedBy: {
      type: ObjectId,
      ref: "User",
      default: null
    }
  },
  { _id: false }
);

// Generate Boolean fields for risk indicators
const indicatorFields = Object.fromEntries(
  Object.keys(RISK_INDICATORS).map(key => [
    key,
    {
      type: Boolean,
      default: false
    }
  ])
);

const indicatorSchema = new mongoose.Schema(
  indicatorFields,
  { _id: false }
);

// Main Activity schema
const activitySchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: true,
      trim: true,
      minlength: 3,
      maxlength: 150
    },

    team: {
      type: ObjectId,
      ref: "Team",
      required: true,
      immutable: true
    },

    project: {
      type: ObjectId,
      ref: "Project",
      required: true,
      immutable: true
    },

    createdBy: {
      type: ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    aiTool: {
      type: String,
      enum: AI_TOOLS,
      required: true
    },

    customToolName: {
      type: String,
      trim: true,
      maxlength: 80,
      default: ""
    },

    promptSummary: {
      type: String,
      required: true,
      trim: true,
      minlength: 10,
      maxlength: 5000
    },

    aiContribution: {
      type: String,
      trim: true,
      maxlength: 10000,
      default: ""
    },

    manualChanges: {
      type: String,
      trim: true,
      maxlength: 10000,
      default: ""
    },

    category: {
      type: String,
      enum: ACTIVITY_CATEGORIES,
      required: true
    },

    filesTouched: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: 500
        }
      ],

      default: [],

      validate: {
        validator: files => files.length <= 100,
        message: "Maximum 100 files per activity"
      }
    },

    indicators: {
      type: indicatorSchema,
      default: () => ({})
    },

    riskAssessment: {
      type: riskAssessmentSchema,
      required: true
    },

    verification: {
      type: verificationSchema,
      required: true
    },

    coverage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },

    status: {
      type: String,
      enum: Object.values(ACTIVITY_STATUS),
      default: ACTIVITY_STATUS.DRAFT
    },

    outcome: {
      type: String,
      enum: Object.values(ACTIVITY_OUTCOME),
      default: ACTIVITY_OUTCOME.PENDING
    },

    review: {
      type: reviewSchema,
      default: () => ({})
    },

    githubCommit: {
      type: githubCommitSchema,
      default: null
    },

    submittedAt: {
      type: Date,
      default: null
    },

    completedAt: {
      type: Date,
      default: null
    },

    archived: {
      type: Boolean,
      default: false
    }
  },
  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

// Validate consistency between related fields
activitySchema.pre("validate", function () {

  if (
    this.aiTool === "Other" &&
    !this.customToolName?.trim()
  ) {
    this.invalidate(
      "customToolName",
      "Custom AI tool name is required"
    );
  }

  if (
    this.riskAssessment &&
    this.riskAssessment.category !== this.category
  ) {
    this.invalidate(
      "riskAssessment",
      "Risk assessment category must match activity category"
    );
  }

  if (
    this.riskAssessment &&
    this.verification &&
    this.riskAssessment.riskLevel !==
      this.verification.riskLevel
  ) {
    this.invalidate(
      "verification",
      "Verification policy must match activity risk"
    );
  }

  if (
    this.status === ACTIVITY_STATUS.COMPLETED &&
    this.outcome === ACTIVITY_OUTCOME.PENDING
  ) {
    this.invalidate(
      "outcome",
      "Completed activities require a final outcome"
    );
  }

  if (
    this.status !== ACTIVITY_STATUS.COMPLETED &&
    this.outcome !== ACTIVITY_OUTCOME.PENDING
  ) {
    this.invalidate(
      "outcome",
      "Uncompleted activities must have a pending outcome"
    );
  }

  if (this.status === ACTIVITY_STATUS.COMPLETED) {

    if (
      !this.review?.reviewer ||
      !this.review?.reviewedAt ||
      !this.completedAt
    ) {
      this.invalidate(
        "review",
        "Completed activities require review details"
      );
    }
  }

  if (
    this.review?.reviewer &&
    this.review.reviewer.toString() ===
      this.createdBy?.toString()
  ) {
    this.invalidate(
      "review.reviewer",
      "Users cannot review their own activities"
    );
  }
});

// Indexes for dashboard and activity queries
activitySchema.index({
  team: 1,
  project: 1,
  createdAt: -1
});

activitySchema.index({
  team: 1,
  status: 1
});

activitySchema.index({
  team: 1,
  "riskAssessment.riskLevel": 1
});

activitySchema.index({
  createdBy: 1,
  createdAt: -1
});

const Activity = mongoose.model(
  "Activity",
  activitySchema
);

export default Activity;