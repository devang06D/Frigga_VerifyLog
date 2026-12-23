import api from "./axios";

export const auditApi = {
  getActivityLogs: async (teamId, projectId, activityId, config = {}) => {
    const response = await api.get(
      `/teams/${teamId}/projects/${projectId}/activities/${activityId}/audit`,
      config
    );
    return response.data.data;
  }
};
