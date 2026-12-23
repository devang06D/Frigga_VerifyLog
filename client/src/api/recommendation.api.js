import api from "./axios";

const basePath = (teamId, projectId, activityId) =>
  `/teams/${teamId}/projects/${projectId}/activities/${activityId}/recommendations`;

export const recommendationApi = {
  getLatest: async (teamId, projectId, activityId, config = {}) => {
    const response = await api.get(basePath(teamId, projectId, activityId), config);
    return response.data.data;
  },

  generate: async (teamId, projectId, activityId, payload = {}) => {
    const response = await api.post(
      basePath(teamId, projectId, activityId),
      payload,
      { timeout: 30000 }
    );
    return response.data.data;
  }
};
