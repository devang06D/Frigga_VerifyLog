import api from "./axios";

function extractFilename(headers, fallback) {
  const disposition = headers?.["content-disposition"] || "";
  const match = disposition.match(/filename="([^"]+)"/i);
  return match?.[1] || fallback;
}

export const reportApi = {
  getActivityReport: async (teamId, projectId, activityId) => {
    const response = await api.get(
      `/teams/${teamId}/projects/${projectId}/activities/${activityId}/report`,
      { responseType: "text" }
    );
    return {
      content: response.data,
      filename: extractFilename(response.headers, "activity-report.md")
    };
  },

  getProjectReport: async (teamId, projectId, params = {}) => {
    const cleanParams = {};
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined && value !== null && value !== "") {
        cleanParams[key] = value;
      }
    }
    const response = await api.get(
      `/teams/${teamId}/projects/${projectId}/report`,
      { params: cleanParams, responseType: "text" }
    );
    return {
      content: response.data,
      filename: extractFilename(response.headers, "project-report.md")
    };
  },

  createAiUsageReport: async (teamId, payload) => {
    const response = await api.post(
      `/teams/${teamId}/reports/ai-usage`,
      payload,
      { responseType: "text" }
    );
    return {
      content: response.data,
      filename: extractFilename(response.headers, "ai-usage-disclosure.md")
    };
  }
};

export function triggerMarkdownDownload(content, filename = "verifylog-report.md") {
  const blob = new Blob([content], { type: "text/markdown;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
