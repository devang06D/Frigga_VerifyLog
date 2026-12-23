import mongoose from "mongoose";
import Activity from "../models/Activity.js";
import { ACTIVITY_STATUS } from "../config/activity.config.js";
import { AUDIT_ACTIONS } from "../config/audit.config.js";
import {
  getRepositoryMetadata,
  listRepositoryCommits,
  getCommitDetails,
  GitHubServiceError
} from "../services/github.service.js";
import { resetActivityVerification } from "../services/activity.service.js";
import { recordAudit } from "../services/audit.service.js";

const sendGitHubError = (res, error) => {
  if (error instanceof GitHubServiceError) {
    return res.status(error.status).json({
      success: false,
      message: error.message,
      code: error.code
    });
  }

  if (error.name === "VersionError") {
    return res.status(409).json({
      success: false,
      message: "Activity was modified. Refresh and try again."
    });
  }

  console.error("GitHub operation failed:", error.name);

  return res.status(500).json({
    success: false,
    message: "GitHub operation failed"
  });
};

// GET /api/teams/:teamId/projects/:projectId/github/repository
export const getProjectRepository = async (req, res) => {
  try {
    if (!req.project?.repositoryUrl?.trim()) {
      return res.status(200).json({
        success: true,
        data: {
          configured: false,
          repository: null
        }
      });
    }

    const repository = await getRepositoryMetadata(req.project.repositoryUrl);

    return res.status(200).json({
      success: true,
      data: {
        configured: true,
        repository
      }
    });
  } catch (error) {
    return sendGitHubError(res, error);
  }
};

// GET /api/teams/:teamId/projects/:projectId/github/commits
export const getProjectCommits = async (req, res) => {
  try {
    if (!req.project?.repositoryUrl?.trim()) {
      return res.status(400).json({
        success: false,
        message: "GitHub repository URL is not configured for this project",
        code: "REPOSITORY_NOT_CONFIGURED"
      });
    }

    const page = Number.parseInt(req.query.page, 10) || 1;
    const perPage = Number.parseInt(req.query.perPage, 10) || 20;

    const result = await listRepositoryCommits(
      req.project.repositoryUrl,
      { page, perPage }
    );

    return res.status(200).json({
      success: true,
      data: result
    });
  } catch (error) {
    return sendGitHubError(res, error);
  }
};

// GET /api/teams/:teamId/projects/:projectId/github/commits/:sha
export const getProjectCommit = async (req, res) => {
  try {
    if (!req.project?.repositoryUrl?.trim()) {
      return res.status(400).json({
        success: false,
        message: "GitHub repository URL is not configured for this project",
        code: "REPOSITORY_NOT_CONFIGURED"
      });
    }

    const commit = await getCommitDetails(
      req.project.repositoryUrl,
      req.params.sha
    );

    return res.status(200).json({
      success: true,
      data: { commit }
    });
  } catch (error) {
    return sendGitHubError(res, error);
  }
};

// POST /api/teams/:teamId/projects/:projectId/activities/:activityId/github/commit
export const linkActivityCommit = async (req, res) => {
  try {
    const { activityId } = req.params;

    if (!mongoose.isObjectIdOrHexString(activityId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid activity ID"
      });
    }

    if (!req.project?.repositoryUrl?.trim()) {
      return res.status(400).json({
        success: false,
        message: "Configure a GitHub repository URL on the project before linking commits",
        code: "REPOSITORY_NOT_CONFIGURED"
      });
    }

    const activity = await Activity.findOne({
      _id: activityId,
      team: req.team._id,
      project: req.project._id
    });

    if (!activity) {
      return res.status(404).json({
        success: false,
        message: "Activity not found"
      });
    }

    if (activity.createdBy.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the activity creator can associate a GitHub commit"
      });
    }

    if (activity.archived) {
      return res.status(409).json({
        success: false,
        message: "Archived activities cannot be modified"
      });
    }

    if (
      ![ACTIVITY_STATUS.DRAFT, ACTIVITY_STATUS.IN_VERIFICATION].includes(activity.status)
    ) {
      return res.status(409).json({
        success: false,
        message: "Submitted or completed activities cannot be modified"
      });
    }

    const commit = await getCommitDetails(
      req.project.repositoryUrl,
      req.body.sha
    );

    activity.githubCommit = {
      repositoryFullName: commit.repositoryFullName,
      repositoryUrl: commit.repositoryUrl,
      sha: commit.sha,
      message: commit.message,
      url: commit.url,
      authorName: commit.authorName,
      committedAt: commit.committedAt ? new Date(commit.committedAt) : null,
      changedFiles: commit.changedFiles,
      linkedAt: new Date(),
      linkedBy: req.user._id
    };

    let verificationReset = false;
    let filesSynced = false;

    if (req.body.syncFiles && commit.changedFiles.length > 0) {
      const existing = Array.isArray(activity.filesTouched)
        ? activity.filesTouched
        : [];
      const merged = Array.from(
        new Set([...existing, ...commit.changedFiles.map(file => file.filename)])
      ).slice(0, 100);

      const changed =
        merged.length !== existing.length ||
        merged.some((file, index) => file !== existing[index]);

      if (changed) {
        activity.filesTouched = merged;
        resetActivityVerification(activity);
        verificationReset = true;
        filesSynced = true;
      }
    }

    await activity.save();

    await recordAudit({
      req,
      activity,
      action: AUDIT_ACTIONS.GITHUB_COMMIT_LINKED,
      metadata: {
        repositoryFullName: commit.repositoryFullName,
        sha: commit.sha,
        changedFilesCount: commit.changedFiles.length,
        filesSynced,
        verificationReset
      }
    });

    return res.status(200).json({
      success: true,
      message: verificationReset
        ? "GitHub commit linked, changed files imported, and verification reset"
        : "GitHub commit linked successfully",
      data: {
        activity,
        verificationReset,
        filesSynced
      }
    });
  } catch (error) {
    return sendGitHubError(res, error);
  }
};
