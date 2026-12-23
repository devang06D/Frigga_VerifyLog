import mongoose from "mongoose";
import Team from "../models/Team.js";

import {
  hasPermission
} from "../config/permissions.js";

export const requireTeamMembership = async (
  req,
  res,
  next
) => {
  try {
    const { teamId } = req.params;

    if (!req.user?._id) {
      return res.status(401).json({
        success: false,
        message: "Authentication required"
      });
    }

    if (!mongoose.isObjectIdOrHexString(teamId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid team ID"
      });
    }

    const team = await Team.findOne({
      _id: teamId,
      "members.user": req.user._id
    });

    if (!team) {
      return res.status(404).json({
        success: false,
        message: "Team not found"
      });
    }

    const role = team.getMemberRole(req.user._id);

    if (!role) {
      return res.status(404).json({
        success: false,
        message: "Team not found"
      });
    }

    req.team = team;
    req.teamRole = role;

    next();

  } catch (error) {
    console.error(
      "Team authorization failed:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Team authorization failed"
    });
  }
};

export const requirePermission = (permission) => {
  return (req, res, next) => {

    if (
      !req.user ||
      !req.team ||
      !req.teamRole ||
      !hasPermission(req.teamRole, permission)
    ) {
      return res.status(403).json({
        success: false,
        message: "Insufficient permissions"
      });
    }

    next();
  };
};