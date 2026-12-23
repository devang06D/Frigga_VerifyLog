import mongoose from "mongoose";

export const PROJECT_STATUS = Object.freeze({
  ACTIVE: "active",
  ARCHIVED: "archived"
});

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Project name is required"],
      trim: true,
      minlength: 2,
      maxlength: 100
    },

    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: ""
    },

    team: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Team",
      required: true,
      immutable: true
    },

    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    repositoryUrl: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
      validate: {
        validator: function (value) {
          return (
            value === "" ||
            /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(value)
          );
        },
        message: "Invalid GitHub repository URL"
      }
    },

    status: {
      type: String,
      enum: Object.values(PROJECT_STATUS),
      default: PROJECT_STATUS.ACTIVE
    }
  },
  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

projectSchema.index({
  team: 1,
  name: 1
}, {
  unique: true
});

projectSchema.index({
  team: 1,
  status: 1
});

const Project = mongoose.model(
  "Project",
  projectSchema
);

export default Project;