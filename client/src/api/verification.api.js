import api from "./axios";

const basePath = (teamId, projectId, activityId) =>
  `/teams/${teamId}/projects/${projectId}/activities/${activityId}`;

export const verificationApi = {
  updateCheck: async (teamId, projectId, activityId, checkId, payload) => {
    const response = await api.patch(
      `${basePath(teamId, projectId, activityId)}/checks/${checkId}`,
      payload
    );
    return response.data.data;
  },

  submitForReview: async (teamId, projectId, activityId) => {
    const response = await api.post(
      `${basePath(teamId, projectId, activityId)}/submit`,
      {}
    );
    return response.data.data;
  },

  reviewActivity: async (teamId, projectId, activityId, payload) => {
    const response = await api.post(
      `${basePath(teamId, projectId, activityId)}/review`,
      payload
    );
    return response.data.data;
  }
};
