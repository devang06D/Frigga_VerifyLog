import api from "./axios";

export const projectApi = {
  getAll: async (teamId, config = {}) => {
    const response = await api.get(`/teams/${teamId}/projects`, config);
    return response.data.data;
  },

  create: async (teamId, payload) => {
    const response = await api.post(`/teams/${teamId}/projects`, payload);
    return response.data.data;
  },

  getById: async (teamId, projectId, config = {}) => {
    const response = await api.get(
      `/teams/${teamId}/projects/${projectId}`,
      config
    );
    return response.data.data;
  },

  update: async (teamId, projectId, payload) => {
    const response = await api.patch(
      `/teams/${teamId}/projects/${projectId}`,
      payload
    );
    return response.data.data;
  }
};
