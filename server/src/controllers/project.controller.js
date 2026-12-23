import mongoose from "mongoose";
import Project from "../models/Project.js";

const fail = (res, status, message) => {
  return res.status(status).json({
    success: false,
    message
  });
};

const handleError = (res, error) => {

  if (error.code === 11000) {
    return fail(
      res,
      409,
      "A project with this name already exists in the team"
    );
  }

  if (error.name === "VersionError") {
    return fail(
      res,
      409,
      "Project was modified. Refresh and try again."
    );
  }

  if (error.name === "ValidationError") {
    return fail(res, 400, "Invalid project data");
  }

  console.error(
    "Project operation failed:",
    error.name
  );

  return fail(res, 500, "Project operation failed");
};

const findProject = async (req, res) => {

  const { projectId } = req.params;

  if (!mongoose.isObjectIdOrHexString(projectId)) {
    fail(res, 400, "Invalid project ID");
    return null;
  }

  const project = await Project.findOne({
    _id: projectId,
    team: req.team._id
  });

  if (!project) {
    fail(res, 404, "Project not found");
    return null;
  }

  return project;
};

// Create project
export const createProject = async (req, res) => {
  try {

    const {
      name,
      description,
      repositoryUrl
    } = req.body;

    const project = await Project.create({
      name,
      description,
      repositoryUrl,
      team: req.team._id,
      createdBy: req.user._id
    });

    return res.status(201).json({
      success: true,
      message: "Project created successfully",
      data: { project }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// Retrieve all projects in a team
export const getProjects = async (req, res) => {
  try {

    const projects = await Project.find({
      team: req.team._id
    })
      .sort({ createdAt: -1 })
      .limit(100);

    return res.status(200).json({
      success: true,
      data: {
        projects,
        count: projects.length
      }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// Retrieve a specific project
export const getProject = async (req, res) => {
  try {

    const project = await findProject(req, res);

    if (!project) return;

    return res.status(200).json({
      success: true,
      data: { project }
    });

  } catch (error) {
    return handleError(res, error);
  }
};

// Update or archive project
export const updateProject = async (req, res) => {
  try {

    const project = await findProject(req, res);

    if (!project) return;

    const allowedFields = [
      "name",
      "description",
      "repositoryUrl",
      "status"
    ];

    for (const field of allowedFields) {
      if (req.body[field] !== undefined) {
        project[field] = req.body[field];
      }
    }

    await project.save();

    return res.status(200).json({
      success: true,
      message: "Project updated successfully",
      data: { project }
    });

  } catch (error) {
    return handleError(res, error);
  }
};