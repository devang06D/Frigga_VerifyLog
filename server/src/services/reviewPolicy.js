import {
  PERMISSIONS,
  hasPermission
} from "../config/permissions.js";

export const evaluateReviewPermission = ({
  reviewerId,
  creatorId,
  reviewerRole
}) => {

  if (!reviewerId || !creatorId) {
    return {
      allowed: false,
      reason: "Missing reviewer or creator identity"
    };
  }

  if (
    !hasPermission(
      reviewerRole,
      PERMISSIONS.ACTIVITY_REVIEW
    )
  ) {
    return {
      allowed: false,
      reason: "User does not have review permission"
    };
  }

  if (
    reviewerId.toString() === creatorId.toString()
  ) {
    return {
      allowed: false,
      reason: "Users cannot review their own activities"
    };
  }

  return {
    allowed: true,
    reason: null
  };
};