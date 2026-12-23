import api from "./axios";

const basePath = (teamId, projectId) =>
  `/teams/${teamId}/projects/${projectId}/activities`;

export const activityApi = {
  getAll: async (teamId, projectId, config = {}) => {
    const response = await api.get(basePath(teamId, projectId), config);
    return response.data.data;
  },

  create: async (teamId, projectId, payload) => {
    const response = await api.post(basePath(teamId, projectId), payload);
    return response.data.data;
  },

  getById: async (teamId, projectId, activityId, config = {}) => {
    const response = await api.get(
      `${basePath(teamId, projectId)}/${activityId}`,
      config
    );
    return response.data.data;
  },

  update: async (teamId, projectId, activityId, payload) => {
    const response = await api.patch(
      `${basePath(teamId, projectId)}/${activityId}`,
      payload
    );
    return response.data.data;
  },

  archive: async (teamId, projectId, activityId) => {
    const response = await api.patch(
      `${basePath(teamId, projectId)}/${activityId}/archive`
    );
    return response.data.data;
  }
};
