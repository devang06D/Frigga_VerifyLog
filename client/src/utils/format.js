import { ACTIVITY_CATEGORIES } from "../config/constants.js";

export function getEntityId(entity) {
  if (!entity) return null;
  if (typeof entity === "string") return entity;
  return entity._id || entity.id || null;
}

export function getDisplayName(entity, fallback = "Unknown") {
  if (!entity) return fallback;
  if (typeof entity === "string") return fallback;
  return entity.name || entity.email || fallback;
}

export function getInitials(name = "") {
  const parts = String(name)
    .trim()
    .split(/\s+/)
    .filter(Boolean);

  if (parts.length === 0) return "?";
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function formatLabel(value) {
  if (!value) return "—";
  return String(value)
    .replaceAll("_", " ")
    .replace(/\b\w/g, char => char.toUpperCase());
}

export function formatCategory(category) {
  const found = ACTIVITY_CATEGORIES.find(item => item.value === category);
  return found ? found.label : formatLabel(category);
}

export function formatToolName(activity) {
  if (!activity) return "—";
  if (activity.aiTool === "Other" && activity.customToolName) {
    return activity.customToolName;
  }
  return activity.aiTool || "—";
}

export function formatDate(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric"
  }).format(date);
}

export function formatDateTime(value) {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit"
  }).format(date);
}

export function formatPercentage(value) {
  const numeric = Number(value);
  if (!Number.isFinite(numeric)) return "0%";
  return `${Number(numeric.toFixed(1))}%`;
}

export function isValidGithubUrl(url) {
  if (!url) return true;
  return /^https:\/\/github\.com\/[\w.-]+\/[\w.-]+\/?$/.test(url.trim());
}

export function getSafeExternalUrl(url) {
  if (typeof url !== "string") return null;
  const trimmed = url.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === "https:" || parsed.protocol === "http:") {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function buildActivityUrl(teamId, projectId, activityId, suffix = "") {
  const params = new URLSearchParams();
  if (teamId) params.set("teamId", teamId);
  if (projectId) params.set("projectId", projectId);
  const query = params.toString();
  return `/activities/${activityId}${suffix}${query ? `?${query}` : ""}`;
}

export function buildProjectUrl(teamId, projectId) {
  const params = new URLSearchParams();
  if (teamId) params.set("teamId", teamId);
  const query = params.toString();
  return `/projects/${projectId}${query ? `?${query}` : ""}`;
}

export function getMyRoleInTeam(team, user) {
  const userId = getEntityId(user);
  if (!team || !userId || !Array.isArray(team.members)) return null;
  const member = team.members.find(
    item => getEntityId(item.user) === userId
  );
  return member?.role || null;
}

export function isActivityCreator(activity, user) {
  const userId = getEntityId(user);
  const creatorId = getEntityId(activity?.createdBy);
  if (!userId || !creatorId) return false;
  return userId === creatorId;
}

export function canEditActivity(activity, user, role) {
  if (!activity || activity.archived) return false;
  if (role !== "owner" && role !== "developer") return false;
  if (!isActivityCreator(activity, user)) return false;
  return ["draft", "in_verification"].includes(activity.status);
}

export function canArchiveActivity(activity, user, role) {
  if (!activity || activity.archived) return false;
  if (role !== "owner" && role !== "developer") return false;
  if (!isActivityCreator(activity, user)) return false;
  return activity.status !== "pending_review";
}

export function canReviewActivity(activity, user, role) {
  if (!activity || activity.archived) return false;
  if (activity.status !== "pending_review") return false;
  if (role !== "owner" && role !== "reviewer") return false;
  return !isActivityCreator(activity, user);
}
