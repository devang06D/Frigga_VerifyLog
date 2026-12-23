import mongoose from "mongoose";

const ObjectId = mongoose.Schema.Types.ObjectId;

const potentialRiskSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    severity: {
      type: String,
      enum: ["low", "medium", "high", "critical"],
      required: true
    },
    explanation: { type: String, required: true, trim: true, maxlength: 600 }
  },
  { _id: false }
);

const recommendedTestSchema = new mongoose.Schema(
  {
    title: { type: String, required: true, trim: true, maxlength: 200 },
    type: {
      type: String,
      enum: ["manual", "automated"],
      required: true
    },
    priority: {
      type: String,
      enum: ["low", "medium", "high"],
      required: true
    },
    expectedResult: { type: String, required: true, trim: true, maxlength: 500 }
  },
  { _id: false }
);

const recommendationOutputSchema = new mongoose.Schema(
  {
    summary: { type: String, required: true, trim: true, maxlength: 1500 },
    potentialRisks: { type: [potentialRiskSchema], default: [] },
    recommendedTests: { type: [recommendedTestSchema], default: [] },
    edgeCases: { type: [{ type: String, trim: true, maxlength: 400 }], default: [] },
    securityConsiderations: {
      type: [{ type: String, trim: true, maxlength: 400 }],
      default: []
    },
    evidenceSuggestions: {
      type: [{ type: String, trim: true, maxlength: 400 }],
      default: []
    },
    limitations: {
      type: [{ type: String, trim: true, maxlength: 400 }],
      default: []
    }
  },
  { _id: false }
);

const recommendationSchema = new mongoose.Schema(
  {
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
    activity: {
      type: ObjectId,
      ref: "Activity",
      required: true,
      immutable: true
    },
    requestedBy: {
      type: ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },
    provider: {
      type: String,
      required: true,
      trim: true,
      maxlength: 40,
      default: "gemini"
    },
    model: {
      type: String,
      required: true,
      trim: true,
      maxlength: 80
    },
    promptVersion: {
      type: String,
      required: true,
      trim: true,
      maxlength: 20
    },
    contextFingerprint: {
      type: String,
      required: true,
      trim: true,
      maxlength: 64
    },
    output: {
      type: recommendationOutputSchema,
      required: true
    }
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false
    }
  }
);

recommendationSchema.index({ activity: 1, createdAt: -1 });
recommendationSchema.index({ team: 1, project: 1, activity: 1 });

const Recommendation = mongoose.model("Recommendation", recommendationSchema);

export default Recommendation;
