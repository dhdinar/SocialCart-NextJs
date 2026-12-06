import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { API_BASE_URL } from "../app/lib/api.js";
import { getPublicUser, getUserActivity, readProfilePage, readPublicProfile, userProfileHref } from "../app/lib/userProfile.js";

const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;
let calls;
let response;
globalThis.window = {
  localStorage: { getItem: () => "viewer-jwt" },
  sessionStorage: { getItem: () => null },
};

beforeEach(() => {
  calls = [];
  response = { content: [], totalElements: 0, totalPages: 0, number: 0, last: true };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options });
    return Response.json(response);
  };
});

after(() => { globalThis.fetch = originalFetch; globalThis.window = originalWindow; });

test("profile links and requests encode usernames as one route segment", async () => {
  response = { username: "shop/name", postCount: 0, followingCount: 0, role: "USER" };
  assert.equal(userProfileHref(" @shop/name "), "/user/shop%2Fname");
  assert.equal((await getPublicUser("@shop/name")).username, "shop/name");
  assert.equal(calls[0].url, `${API_BASE_URL}/api/users/shop%2Fname`);
  assert.equal(calls[0].headers.has("Authorization"), false);
});

test("posts request only the selected author's paginated endpoint with viewer authentication", async () => {
  response = { content: [{ id: 5, author: { username: "karim" } }], totalElements: 25, totalPages: 3, number: 1, last: false };
  const data = await getUserActivity("@karim", "posts", { page: 1, size: 12 });
  assert.equal(calls[0].url, `${API_BASE_URL}/api/users/karim/posts?page=1&size=12`);
  assert.equal(calls[0].headers.get("Authorization"), "Bearer viewer-jwt");
  assert.equal(data.totalElements, 25);
  assert.equal(data.content[0].author.username, "karim");
});

test("another user's following list never falls back to the viewer's private my-shops endpoint", async () => {
  await getUserActivity("another-user", "following", { page: 2, size: 8 });
  assert.equal(calls[0].url, `${API_BASE_URL}/api/users/another-user/following?page=2&size=8`);
  assert.equal(calls[0].headers.has("Authorization"), false);
});

test("profile requests pass cancellation signals through to fetch", async () => {
  const controller = new AbortController();
  await getUserActivity("karim", "posts", { signal: controller.signal });
  assert.equal(calls[0].signal, controller.signal);
});

test("missing users and backend failures are surfaced instead of fabricated profiles", async () => {
  globalThis.fetch = async () => Response.json({ message: "User not found" }, { status: 404 });
  await assert.rejects(getPublicUser("missing"), { status: 404, message: "User not found" });
});

test("malformed API data is rejected while real zero counts and empty pages are preserved", () => {
  assert.equal(readPublicProfile({ username: "karim", postCount: 0, followingCount: 0 }).postCount, 0);
  assert.deepEqual(readProfilePage(response).content, []);
  assert.throws(() => readPublicProfile({}), /Could not read/);
  assert.throws(() => readPublicProfile({ username: "karim", postCount: -1, followingCount: 0 }), /Could not read/);
  assert.throws(() => readProfilePage({ posts: [], totalElements: 0 }), /Could not read/);
  assert.throws(() => readProfilePage({ ...response, totalElements: "unknown" }), /Could not read/);
});

test("unsupported tabs and invalid pagination do not issue requests", async () => {
  await assert.rejects(getUserActivity("karim", "saved"), /Unknown profile activity/);
  await assert.rejects(getUserActivity("karim", "posts", { page: -1 }), /Invalid pagination/);
  await assert.rejects(getUserActivity("karim", "following", { size: 101 }), /Invalid pagination/);
  assert.equal(calls.length, 0);
});
