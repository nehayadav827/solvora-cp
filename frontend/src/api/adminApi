import axiosInstance from "./axiosInstance";

export const getAdminStats       = ()           => axiosInstance.get("/admin/stats");
export const getAllUsers          = (page = 1)   => axiosInstance.get("/admin/users", { params: { page } });
export const updateUserRole      = (id, role)   => axiosInstance.put(`/admin/users/${id}/role`, { role });
export const getAllProblemsAdmin  = (page = 1)   => axiosInstance.get("/admin/problems", { params: { page } });
export const toggleProblemPublish = (slug)      => axiosInstance.put(`/admin/problems/${slug}/toggle-publish`);
export const getAllContestsAdmin  = ()           => axiosInstance.get("/admin/contests");
export const toggleContestPublish = (slug)      => axiosInstance.put(`/admin/contests/${slug}/toggle-publish`);