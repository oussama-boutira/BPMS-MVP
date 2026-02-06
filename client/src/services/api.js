import axios from "axios";

const API_URL = import.meta.env.VITE_API_URL || "http://localhost:5000/api";

// Create axios instance
const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Request interceptor - add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem("accessToken");
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => Promise.reject(error),
);

// Response interceptor - handle token refresh
api.interceptors.response.use(
  (response) => response,
  async (error) => {
    const originalRequest = error.config;

    if (error.response?.status === 401 && !originalRequest._retry) {
      originalRequest._retry = true;

      const refreshToken = localStorage.getItem("refreshToken");
      if (refreshToken) {
        try {
          const { data } = await axios.post(`${API_URL}/auth/refresh`, {
            refreshToken,
          });
          localStorage.setItem("accessToken", data.data.accessToken);
          localStorage.setItem("refreshToken", data.data.refreshToken);
          originalRequest.headers.Authorization = `Bearer ${data.data.accessToken}`;
          return api(originalRequest);
        } catch (refreshError) {
          // Refresh failed - logout
          localStorage.removeItem("accessToken");
          localStorage.removeItem("refreshToken");
          window.location.href = "/login";
        }
      }
    }

    return Promise.reject(error);
  },
);

export default api;

// Auth API
export const authAPI = {
  register: (data) => api.post("/auth/register", data),
  login: (data) => api.post("/auth/login", data),
  logout: () => api.post("/auth/logout"),
  getProfile: () => api.get("/auth/me"),
  updateProfile: (data) => api.put("/auth/me", data),
};

// Organizations API
export const organizationsAPI = {
  list: () => api.get("/organizations"),
  get: (id) => api.get(`/organizations/${id}`),
  create: (data) => api.post("/organizations", data),
  update: (id, data) => api.put(`/organizations/${id}`, data),
  delete: (id) => api.delete(`/organizations/${id}`),
  getMembers: (id) => api.get(`/organizations/${id}/members`),
  invite: (id, data) => api.post(`/organizations/${id}/invite`, data),
  updateMember: (orgId, userId, data) =>
    api.put(`/organizations/${orgId}/members/${userId}`, data),
  removeMember: (orgId, userId) =>
    api.delete(`/organizations/${orgId}/members/${userId}`),
};

// Workflows API
export const workflowsAPI = {
  list: (organizationId, status) =>
    api.get("/workflows", {
      params: { organization_id: organizationId, status },
    }),
  get: (id) => api.get(`/workflows/${id}`),
  create: (data) => api.post("/workflows", data),
  update: (id, data) => api.put(`/workflows/${id}`, data),
  delete: (id) => api.delete(`/workflows/${id}`),
  publish: (id) => api.put(`/workflows/${id}/publish`),
  addStep: (id, data) => api.post(`/workflows/${id}/steps`, data),
  updateStep: (id, stepId, data) =>
    api.put(`/workflows/${id}/steps/${stepId}`, data),
  deleteStep: (id, stepId) => api.delete(`/workflows/${id}/steps/${stepId}`),
  addRule: (id, stepId, data) =>
    api.post(`/workflows/${id}/steps/${stepId}/rules`, data),
};

// Instances API
export const instancesAPI = {
  list: (organizationId, filters = {}) =>
    api.get("/instances", {
      params: { organization_id: organizationId, ...filters },
    }),
  get: (id) => api.get(`/instances/${id}`),
  getHistory: (id) => api.get(`/instances/${id}/history`),
  start: (data) => api.post("/instances", data),
  action: (id, data) => api.post(`/instances/${id}/action`, data),
  comment: (id, data) => api.post(`/instances/${id}/comment`, data),
  cancel: (id) => api.put(`/instances/${id}/cancel`),
  myTasks: (organizationId) =>
    api.get("/instances/my-tasks", {
      params: { organization_id: organizationId },
    }),
};

// Notifications API
export const notificationsAPI = {
  list: (organizationId, options = {}) =>
    api.get("/notifications", {
      params: { organization_id: organizationId, ...options },
    }),
  getCount: (organizationId) =>
    api.get("/notifications/count", {
      params: { organization_id: organizationId },
    }),
  markAsRead: (id) => api.put(`/notifications/${id}/read`),
  markAllAsRead: (organizationId) =>
    api.put("/notifications/read-all", {
      params: { organization_id: organizationId },
    }),
  delete: (id) => api.delete(`/notifications/${id}`),
};

// Dashboard API
export const dashboardAPI = {
  getStats: (organizationId) =>
    api.get("/dashboard/stats", {
      params: { organization_id: organizationId },
    }),
  getMyTasks: (organizationId) =>
    api.get("/dashboard/my-tasks", {
      params: { organization_id: organizationId },
    }),
  getRecentActivity: (organizationId, limit) =>
    api.get("/dashboard/recent-activity", {
      params: { organization_id: organizationId, limit },
    }),
  getWorkflowPerformance: (organizationId) =>
    api.get("/dashboard/workflow-performance", {
      params: { organization_id: organizationId },
    }),
};

// Helper exports with consistent naming for pages
export const workflowAPI = {
  getAll: (orgId) =>
    api.get("/workflows", { params: { organization_id: orgId } }),
  getById: (orgId, id) =>
    api.get(`/workflows/${id}`, { params: { organization_id: orgId } }),
  create: (orgId, data) =>
    api.post("/workflows", { ...data, organization_id: orgId }),
  update: (orgId, id, data) => api.put(`/workflows/${id}`, data),
  delete: (orgId, id) => api.delete(`/workflows/${id}`),
  publish: (orgId, id) => api.put(`/workflows/${id}/publish`),
  addStep: (orgId, workflowId, data) =>
    api.post(`/workflows/${workflowId}/steps`, data),
  updateStep: (orgId, workflowId, stepId, data) =>
    api.put(`/workflows/${workflowId}/steps/${stepId}`, data),
  deleteStep: (orgId, workflowId, stepId) =>
    api.delete(`/workflows/${workflowId}/steps/${stepId}`),
};

export const instanceAPI = {
  getAll: (orgId, filters = {}) =>
    api.get("/instances", { params: { organization_id: orgId, ...filters } }),
  getById: (orgId, id) => api.get(`/instances/${id}`),
  getHistory: (orgId, id) => api.get(`/instances/${id}/history`),
  start: (orgId, data) =>
    api.post("/instances", { ...data, organization_id: orgId }),
  executeAction: (orgId, id, data) => api.post(`/instances/${id}/action`, data),
  addComment: (orgId, id, data) => api.post(`/instances/${id}/comment`, data),
  cancel: (orgId, id) => api.put(`/instances/${id}/cancel`),
};

export const organizationAPI = {
  getMembers: (orgId) => api.get(`/organizations/${orgId}/members`),
  inviteMember: (orgId, data) =>
    api.post(`/organizations/${orgId}/invite`, data),
  updateMemberRole: (orgId, userId, data) =>
    api.put(`/organizations/${orgId}/members/${userId}`, data),
  removeMember: (orgId, userId) =>
    api.delete(`/organizations/${orgId}/members/${userId}`),
};
