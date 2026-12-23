import mongoose from "mongoose";
import Project from "../models/Project.js";

export const requireProjectAccess = async (
  req,
  res,
  next
) => {

  try {

    const { projectId } = req.params;

    if (!req.team) {
      return res.status(403).json({
        success: false,
        message: "Team access required"
      });
    }

    if (
      !mongoose.isObjectIdOrHexString(projectId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid project ID"
      });
    }

    const project = await Project.findOne({
      _id: projectId,
      team: req.team._id
    });

    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found"
      });
    }

    req.project = project;

    next();

  } catch (error) {

    console.error(
      "Project authorization failed:",
      error.name
    );

    return res.status(500).json({
      success: false,
      message: "Project authorization failed"
    });
  }
};

export const requireActiveProject = (
  req,
  res,
  next
) => {

  if (req.project?.status !== "active") {

    return res.status(409).json({
      success: false,
      message: "Project is archived or inactive"
    });
  }

  next();
};