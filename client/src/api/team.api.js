import api from "./axios";

export const teamApi = {
  getAll: async (config = {}) => {
    const response = await api.get("/teams", config);
    return response.data.data;
  },

  create: async (payload) => {
    const response = await api.post("/teams", payload);
    return response.data.data;
  },

  getById: async (teamId, config = {}) => {
    const response = await api.get(`/teams/${teamId}`, config);
    return response.data.data;
  },

  addMember: async (teamId, payload) => {
    const response = await api.post(`/teams/${teamId}/members`, payload);
    return response.data.data;
  },

  updateMemberRole: async (teamId, userId, payload) => {
    const response = await api.patch(
      `/teams/${teamId}/members/${userId}`,
      payload
    );
    return response.data.data;
  },

  removeMember: async (teamId, userId) => {
    const response = await api.delete(`/teams/${teamId}/members/${userId}`);
    return response.data.data;
  }
};
