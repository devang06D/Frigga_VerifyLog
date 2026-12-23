import api from "./axios";

const basePath = (teamId, projectId) =>
  `/teams/${teamId}/projects/${projectId}/github`;

export const githubApi = {
  getRepository: async (teamId, projectId, config = {}) => {
    const response = await api.get(`${basePath(teamId, projectId)}/repository`, config);
    return response.data.data;
  },

  listCommits: async (teamId, projectId, { page = 1, perPage = 20 } = {}, config = {}) => {
    const response = await api.get(`${basePath(teamId, projectId)}/commits`, {
      ...config,
      params: { page, perPage }
    });
    return response.data.data;
  },

  getCommit: async (teamId, projectId, sha, config = {}) => {
    const response = await api.get(
      `${basePath(teamId, projectId)}/commits/${encodeURIComponent(sha)}`,
      config
    );
    return response.data.data;
  },

  linkCommit: async (teamId, projectId, activityId, payload) => {
    const response = await api.post(
      `/teams/${teamId}/projects/${projectId}/activities/${activityId}/github/commit`,
      payload
    );
    return response.data.data;
  }
};
