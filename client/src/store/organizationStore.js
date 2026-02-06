import { create } from "zustand";
import { organizationsAPI } from "../services/api";

const useOrganizationStore = create((set, get) => ({
  organizations: [],
  currentOrganization: null,
  members: [],
  isLoading: false,
  error: null,

  // Fetch user's organizations
  fetchOrganizations: async () => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await organizationsAPI.list();
      set({ organizations: data.data, isLoading: false });

      // Auto-select first org if none selected
      if (!get().currentOrganization && data.data.length > 0) {
        set({ currentOrganization: data.data[0] });
      }
    } catch (error) {
      set({
        error: error.response?.data?.error || "Failed to fetch organizations",
        isLoading: false,
      });
    }
  },

  // Set current organization
  setCurrentOrganization: (org) => {
    set({ currentOrganization: org, members: [] });
  },

  // Create organization
  createOrganization: async (data) => {
    set({ isLoading: true, error: null });
    try {
      const response = await organizationsAPI.create(data);
      const newOrg = response.data.data;
      set({
        organizations: [...get().organizations, { ...newOrg, role: "admin" }],
        currentOrganization: newOrg,
        isLoading: false,
      });
      return { success: true, data: newOrg };
    } catch (error) {
      const message =
        error.response?.data?.error || "Failed to create organization";
      set({ error: message, isLoading: false });
      return { success: false, error: message };
    }
  },

  // Fetch organization members
  fetchMembers: async (orgId) => {
    set({ isLoading: true, error: null });
    try {
      const { data } = await organizationsAPI.getMembers(orgId);
      set({ members: data.data, isLoading: false });
    } catch (error) {
      set({
        error: error.response?.data?.error || "Failed to fetch members",
        isLoading: false,
      });
    }
  },

  // Invite member
  inviteMember: async (orgId, email, role) => {
    try {
      await organizationsAPI.invite(orgId, { email, role });
      await get().fetchMembers(orgId);
      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error.response?.data?.error || "Failed to invite member",
      };
    }
  },

  // Clear error
  clearError: () => set({ error: null }),
}));

export default useOrganizationStore;
