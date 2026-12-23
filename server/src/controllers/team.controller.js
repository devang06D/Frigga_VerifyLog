import mongoose from "mongoose";
import Team, { TEAM_ROLES } from "../models/Team.js";
import User from "../models/User.js";

// Reusable error response
const fail = (res, status, message) => {
  return res.status(status).json({
    success: false,
    message
  });
};

// Handle database and concurrency errors
const handleError = (res, error) => {
  if (error.name === "VersionError") {
    return fail(
      res,
      409,
      "Team was modified. Refresh and try again."
    );
  }

  if (error.name === "ValidationError") {
    return fail(res, 400, "Invalid team data");
  }

  console.error("Team operation failed:", error.name);

  return fail(res, 500, "Team operation failed");
};

// Retrieve team and verify access
const findAccessibleTeam = async (
  req,
  res,
  ownerOnly = false
) => {
  const { teamId } = req.params;

  if (!mongoose.isObjectIdOrHexString(teamId)) {
    fail(res, 400, "Invalid team ID");
    return null;
  }

  const team = await Team.findOne({
    _id: teamId,
    "members.user": req.user._id
  });

  if (!team) {
    fail(res, 404, "Team not found");
    return null;
  }

  const role = team.getMemberRole(req.user._id);

  if (ownerOnly && role !== TEAM_ROLES.OWNER) {
    fail(res, 403, "Only the team owner can perform this action");
    return null;
  }

  return team;
};

// POST /api/teams
export const createTeam = async (req, res) => {
  try {
    const { name, description } = req.body;

    const team = await Team.create({
      name,
      description,
      owner: req.user._id,
      members: [
        {
          user: req.user._id,
          role: TEAM_ROLES.OWNER
        }
      ]
    });

    return res.status(201).json({
      success: true,
      message: "Team created successfully",
      data: { team }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/teams
export const getMyTeams = async (req, res) => {
  try {
    const teams = await Team.find({
      "members.user": req.user._id
    })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      data: { teams }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// GET /api/teams/:teamId
export const getTeam = async (req, res) => {
  try {
    const team = await findAccessibleTeam(req, res);

    if (!team) return;

    const myRole = team.getMemberRole(req.user._id);

    await team.populate(
      "members.user",
      "name email"
    );

    return res.status(200).json({
      success: true,
      data: {
        team,
        myRole
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// POST /api/teams/:teamId/members
export const addMember = async (req, res) => {
  try {
    const team = await findAccessibleTeam(
      req,
      res,
      true
    );

    if (!team) return;

    const { email, role } = req.body;

    const user = await User.findOne({ email });

    if (!user) {
      return fail(res, 404, "Registered user not found");
    }

    if (team.isMember(user._id)) {
      return fail(res, 409, "User is already a team member");
    }

    if (team.members.length >= 100) {
      return fail(res, 400, "Team member limit reached");
    }

    team.members.push({
      user: user._id,
      role
    });

    await team.save();

    return res.status(201).json({
      success: true,
      message: "Member added successfully",
      data: { team }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// PATCH /api/teams/:teamId/members/:userId
export const updateMemberRole = async (req, res) => {
  try {
    const team = await findAccessibleTeam(
      req,
      res,
      true
    );

    if (!team) return;

    const { userId } = req.params;
    const { role } = req.body;

    if (!mongoose.isObjectIdOrHexString(userId)) {
      return fail(res, 400, "Invalid user ID");
    }

    const member = team.members.find(
      member => member.user.toString() === userId
    );

    if (!member) {
      return fail(res, 404, "Team member not found");
    }

    if (member.role === TEAM_ROLES.OWNER) {
      return fail(res, 403, "Owner role cannot be changed");
    }

    member.role = role;

    await team.save();

    return res.status(200).json({
      success: true,
      message: "Member role updated",
      data: { team }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// DELETE /api/teams/:teamId/members/:userId
export const removeMember = async (req, res) => {
  try {
    const team = await findAccessibleTeam(
      req,
      res,
      true
    );

    if (!team) return;

    const { userId } = req.params;

    if (!mongoose.isObjectIdOrHexString(userId)) {
      return fail(res, 400, "Invalid user ID");
    }

    const member = team.members.find(
      member => member.user.toString() === userId
    );

    if (!member) {
      return fail(res, 404, "Team member not found");
    }

    if (member.role === TEAM_ROLES.OWNER) {
      return fail(res, 403, "Team owner cannot be removed");
    }

    team.members = team.members.filter(
      member => member.user.toString() !== userId
    );

    await team.save();

    return res.status(200).json({
      success: true,
      message: "Member removed successfully",
      data: { team }
    });

  } catch (error) {
    return handleError(res, error);
  }
};