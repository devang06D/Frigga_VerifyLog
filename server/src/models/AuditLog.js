import mongoose from "mongoose";

import {
  AUDIT_ACTIONS
} from "../config/audit.config.js";

const ObjectId = mongoose.Schema.Types.ObjectId;

const auditLogSchema = new mongoose.Schema(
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

    actor: {
      type: ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    actorRole: {
      type: String,
      enum: ["owner", "developer", "reviewer"],
      required: true,
      immutable: true
    },

    action: {
      type: String,
      enum: Object.values(AUDIT_ACTIONS),
      required: true,
      immutable: true
    },

    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: () => ({}),
      immutable: true
    }
  },
  {
    timestamps: {
      createdAt: true,
      updatedAt: false
    }
  }
);

auditLogSchema.index({
  team: 1,
  project: 1,
  createdAt: -1
});

auditLogSchema.index({
  activity: 1,
  createdAt: -1
});

const AuditLog = mongoose.model(
  "AuditLog",
  auditLogSchema
);

export default AuditLog;