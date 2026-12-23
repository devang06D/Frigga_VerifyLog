import mongoose from "mongoose";

export const TEAM_ROLES = Object.freeze({
  OWNER: "owner",
  DEVELOPER: "developer",
  REVIEWER: "reviewer"
});

const memberSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true
    },

    role: {
      type: String,
      enum: Object.values(TEAM_ROLES),
      required: true,
      default: TEAM_ROLES.DEVELOPER
    },

    joinedAt: {
      type: Date,
      default: Date.now
    }
  },
  {
    _id: false
  }
);

const teamSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Team name is required"],
      trim: true,
      minlength: 2,
      maxlength: 80
    },

    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: ""
    },

    owner: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      immutable: true
    },

    members: {
      type: [memberSchema],
      default: [],
      validate: {
        validator: function (members) {
          const ids = members.map(
            member => member.user?.toString()
          );

          const owners = members.filter(
            member => member.role === TEAM_ROLES.OWNER
          );

          return (
            ids.every(Boolean) &&
            new Set(ids).size === ids.length &&
            owners.length === 1 &&
            owners[0].user?.toString() ===
              this.owner?.toString()
          );
        },

        message:
          "Team must have unique members and exactly one matching owner"
      }
    }
  },
  {
    timestamps: true,
    optimisticConcurrency: true
  }
);

// Indexes for efficient team lookups
teamSchema.index({ "members.user": 1 });
teamSchema.index({ owner: 1 });

// Retrieve a member's role
teamSchema.methods.getMemberRole = function (userId) {
  const member = this.members.find(
    member =>
      member.user.toString() === userId.toString()
  );

  return member?.role || null;
};

// Check team membership
teamSchema.methods.isMember = function (userId) {
  return this.getMemberRole(userId) !== null;
};

const Team = mongoose.model("Team", teamSchema);

export default Team;