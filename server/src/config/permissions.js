import { TEAM_ROLES } from "../models/Team.js";

export const PERMISSIONS = Object.freeze({
  PROJECT_READ: "project:read",
  PROJECT_CREATE: "project:create",
  PROJECT_UPDATE: "project:update",

  ACTIVITY_READ: "activity:read",
  ACTIVITY_CREATE: "activity:create",
  ACTIVITY_UPDATE: "activity:update",

  VERIFICATION_SUBMIT: "verification:submit",
  ACTIVITY_REVIEW: "activity:review",

  MEMBER_MANAGE: "member:manage",
  REPORT_READ: "report:read"
});

const ROLE_PERMISSIONS = {
  [TEAM_ROLES.OWNER]: Object.values(PERMISSIONS),

  [TEAM_ROLES.DEVELOPER]: [
    PERMISSIONS.PROJECT_READ,
    PERMISSIONS.ACTIVITY_READ,
    PERMISSIONS.ACTIVITY_CREATE,
    PERMISSIONS.ACTIVITY_UPDATE,
    PERMISSIONS.VERIFICATION_SUBMIT,
    PERMISSIONS.REPORT_READ
  ],

  [TEAM_ROLES.REVIEWER]: [
    PERMISSIONS.PROJECT_READ,
    PERMISSIONS.ACTIVITY_READ,
    PERMISSIONS.ACTIVITY_REVIEW,
    PERMISSIONS.REPORT_READ
  ]
};

export const hasPermission = (role, permission) => {
  if (!Object.values(PERMISSIONS).includes(permission)) {
    return false;
  }

  if (!Object.hasOwn(ROLE_PERMISSIONS, role)) {
    return false;
  }

  return ROLE_PERMISSIONS[role].includes(permission);
};