import { API_ENDPOINTS, apiRequest } from "./api.js";

export function userHandle(value) {
  return String(value || "").trim().replace(/^@/, "");
}

export function userProfileHref(username) {
  return `/user/${encodeURIComponent(userHandle(username))}`;
}

export function readPublicProfile(data) {
  if (!data || typeof data !== "object" || !userHandle(data.username)) {
    throw new Error("Could not read this user profile. Please try again.");
  }
  for (const field of ["postCount", "followingCount"]) {
    if (!Number.isSafeInteger(data[field]) || data[field] < 0) {
      throw new Error("Could not read this user's profile counts. Please try again.");
    }
  }
  return { ...data, username: userHandle(data.username) };
}

export function readProfilePage(data) {
  if (!Array.isArray(data?.content)
    || !Number.isSafeInteger(data.totalElements) || data.totalElements < 0
    || !Number.isSafeInteger(data.totalPages) || data.totalPages < 0
    || !Number.isSafeInteger(data.number) || data.number < 0
    || typeof data.last !== "boolean") {
    throw new Error("Could not read this profile's activity. Please try again.");
  }
  return data;
}

export async function getPublicUser(username, { signal } = {}) {
  return readPublicProfile(await apiRequest(API_ENDPOINTS.publicUser(userHandle(username)), {
    signal, skipAuth: true,
  }));
}

export async function getUserActivity(username, type, { page = 0, size = 12, signal } = {}) {
  if (!["posts", "following"].includes(type)) throw new Error("Unknown profile activity.");
  if (!Number.isSafeInteger(page) || page < 0 || !Number.isSafeInteger(size) || size < 1 || size > 100) {
    throw new Error("Invalid pagination parameters.");
  }
  const endpoint = type === "posts" ? API_ENDPOINTS.userPosts : API_ENDPOINTS.userFollowing;
  const query = new URLSearchParams({ page: String(page), size: String(size) });
  return readProfilePage(await apiRequest(`${endpoint(userHandle(username))}?${query}`, {
    signal, skipAuth: type === "following",
  }));
}
