import express from "express";

import {
  createTeam,
  getMyTeams,
  getTeam,
  addMember,
  updateMemberRole,
  removeMember
} from "../controllers/team.controller.js";

import {
  createTeamSchema,
  addMemberSchema,
  updateMemberRoleSchema
} from "../validators/team.validator.js";

import {
  authenticate
} from "../middleware/auth.middleware.js";

import {
  validate
} from "../middleware/validate.middleware.js";

const router = express.Router();

// All team routes require authentication
router.use(authenticate);

router.post(
  "/",
  validate(createTeamSchema),
  createTeam
);

router.get("/", getMyTeams);

router.get("/:teamId", getTeam);

router.post(
  "/:teamId/members",
  validate(addMemberSchema),
  addMember
);

router.patch(
  "/:teamId/members/:userId",
  validate(updateMemberRoleSchema),
  updateMemberRole
);

router.delete(
  "/:teamId/members/:userId",
  removeMember
);

export default router;