import { apiFetch } from "../config/api";

export const searchChurches = (q = "") =>
  apiFetch(`/churches/public${q ? `?q=${encodeURIComponent(q)}` : ""}`);

export const createChurch = (payload) =>
  apiFetch("/churches", { method: "POST", body: payload, authRequired: true });

export const joinChurch = (churchId) =>
  apiFetch(`/churches/${churchId}/join`, { method: "POST", authRequired: true });

// Código = slug da igreja. Funciona também para igrejas privadas.
export const joinChurchByCode = (code) =>
  apiFetch("/churches/join-by-code", { method: "POST", body: { code }, authRequired: true });

export const cancelJoinRequest = (churchId) =>
  apiFetch(`/churches/${churchId}/join`, { method: "DELETE", authRequired: true });

export const listPendingMembers = (churchId) =>
  apiFetch(`/churches/${churchId}/pending`, { authRequired: true });

export const approveMember = (churchId, userId) =>
  apiFetch(`/churches/${churchId}/members/${userId}/approve`, { method: "PATCH", authRequired: true });

export const rejectMember = (churchId, userId) =>
  apiFetch(`/churches/${churchId}/members/${userId}/reject`, { method: "PATCH", authRequired: true });
