import api from "./axios";

function buildParams(filters = {}) {
  const params = {};
  for (const [key, value] of Object.entries(filters)) {
    if (value !== undefined && value !== null && value !== "") {
      params[key] = value;
    }
  }
  return params;
}

export const analyticsApi = {
  getOverview: async (teamId, filters = {}, config = {}) => {
    const response = await api.get(`/teams/${teamId}/analytics/overview`, {
      ...config,
      params: buildParams(filters)
    });
    return response.data.data;
  },

  getTrends: async (teamId, filters = {}, config = {}) => {
    const response = await api.get(`/teams/${teamId}/analytics/trends`, {
      ...config,
      params: buildParams(filters)
    });
    return response.data.data;
  },

  getInsights: async (teamId, filters = {}, config = {}) => {
    const response = await api.get(`/teams/${teamId}/analytics/insights`, {
      ...config,
      params: buildParams(filters)
    });
    return response.data.data;
  }
};
