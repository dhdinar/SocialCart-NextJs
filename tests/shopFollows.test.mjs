import assert from "node:assert/strict";
import { after, beforeEach, test } from "node:test";
import { API_BASE_URL } from "../app/lib/api.js";
import {
  FOLLOW_CHANGE_EVENT, getFollowedShops, getShopFollowers, getShopFollowersCount,
  getShopFollowStatus, getShopUsername, setShopFollowing,
} from "../app/lib/shopFollows.js";

const originalFetch = globalThis.fetch;
const originalWindow = globalThis.window;
const events = new EventTarget();
let token;
let calls;
let response;
globalThis.window = {
  localStorage: { getItem: () => token },
  sessionStorage: { getItem: () => null },
  dispatchEvent: (event) => events.dispatchEvent(event),
};

beforeEach(() => {
  token = "test-jwt";
  calls = [];
  response = { shopId: 1, shopUsername: "ddinar", following: true, followersCount: 25 };
  globalThis.fetch = async (url, options) => {
    calls.push({ url, ...options });
    return Response.json(response);
  };
});

after(() => {
  globalThis.fetch = originalFetch;
  globalThis.window = originalWindow;
});

test("follow and unfollow use the owner's username, bearer token, and no body", async () => {
  const received = [];
  const listener = (event) => received.push(event.detail);
  events.addEventListener(FOLLOW_CHANGE_EVENT, listener);
  try {
    assert.equal((await setShopFollowing("@ddinar", true)).following, true);
    response = { ...response, following: false, followersCount: 24 };
    assert.equal((await setShopFollowing("ddinar", false)).following, false);
    assert.deepEqual(calls.map((call) => call.method), ["POST", "DELETE"]);
    for (const call of calls) {
      assert.equal(call.url, `${API_BASE_URL}/api/shops/ddinar/follow`);
      assert.equal(call.headers.get("Authorization"), "Bearer test-jwt");
      assert.equal(call.body, undefined);
    }
    assert.equal(received[1].followersCount, 24);
    assert.equal(received[1].following, false);
  } finally {
    events.removeEventListener(FOLLOW_CHANGE_EVENT, listener);
  }
});

test("concurrent status requests share one authenticated request and preserve false/zero", async () => {
  response = { following: false, followersCount: 0 };
  const results = await Promise.all([getShopFollowStatus("ddinar"), getShopFollowStatus("@ddinar")]);
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, `${API_BASE_URL}/api/shops/ddinar/follow/status`);
  assert.equal(calls[0].headers.get("Authorization"), "Bearer test-jwt");
  assert.deepEqual(results[0], response);
});

test("follow lists preserve Spring pagination and encode the username", async () => {
  response = { content: [{ shopId: 5, username: "fashionhub", shopName: "Fashion Hub" }], totalElements: 45, totalPages: 3, number: 1, last: false };
  const page = await getFollowedShops({ page: 1, size: 20 });
  assert.equal(page.totalElements, 45);
  assert.equal(page.content[0].shopName, "Fashion Hub");
  assert.equal(calls[0].url, `${API_BASE_URL}/api/follows/my-shops?page=1&size=20`);
  assert.equal(calls[0].headers.get("Authorization"), "Bearer test-jwt");
  response = { content: [{ userId: 3, username: "karim" }], totalElements: 1, last: true };
  assert.equal((await getShopFollowers("@shop/name", { page: 2, size: 10 })).content[0].userId, 3);
  assert.equal(calls[1].url, `${API_BASE_URL}/api/shops/shop%2Fname/followers?page=2&size=10`);
  assert.equal(calls[1].headers.has("Authorization"), false);
});

test("public counts work without authentication and preserve zero", async () => {
  token = "";
  response = { followersCount: 0 };
  assert.equal((await getShopFollowersCount("ddinar")).followersCount, 0);
  assert.equal(calls[0].url, `${API_BASE_URL}/api/shops/ddinar/followers/count`);
  assert.equal(calls[0].headers.has("Authorization"), false);
});

test("followers count normalizes backend count field variants", async () => {
  token = "";
  response = { count: "17" };
  assert.equal((await getShopFollowersCount("@ddinar")).followersCount, 17);
  response = { totalElements: 23 };
  assert.equal((await getShopFollowersCount("ddinar")).followersCount, 23);
  assert.equal(getShopUsername({ owner: { username: "@shop-owner" } }), "shop-owner");
  assert.equal(getShopUsername({ ownerUsername: "@another-shop" }), "another-shop");
});

test("failed mutations do not publish changes or silently succeed", async () => {
  let changes = 0;
  const listener = () => changes++;
  events.addEventListener(FOLLOW_CHANGE_EVENT, listener);
  globalThis.fetch = async () => Response.json({ message: "Session expired" }, { status: 401 });
  try {
    await assert.rejects(setShopFollowing("ddinar", true), { message: "Session expired", status: 401 });
    assert.equal(changes, 0);
  } finally {
    events.removeEventListener(FOLLOW_CHANGE_EVENT, listener);
  }
});

test("guests cannot send follow mutations", async () => {
  token = "";
  await assert.rejects(setShopFollowing("ddinar", true), /Please log in/);
  assert.equal(calls.length, 0);
});

test("malformed lists report errors and an empty page stays empty", async () => {
  response = { people: [{ id: "fake" }] };
  await assert.rejects(getFollowedShops(), /Could not read/);
  response = { content: [], totalElements: 0, totalPages: 0, last: true };
  assert.deepEqual((await getFollowedShops()).content, []);
});

test("status requests are isolated by account", async () => {
  const first = getShopFollowStatus("ddinar");
  token = "second-account";
  const second = getShopFollowStatus("ddinar");
  await Promise.all([first, second]);
  assert.equal(calls.length, 2);
  assert.equal(calls[0].headers.get("Authorization"), "Bearer test-jwt");
  assert.equal(calls[1].headers.get("Authorization"), "Bearer second-account");
});

test("a mutation invalidates an older status request for newly mounted buttons", async () => {
  let resolveOld;
  globalThis.fetch = (url, options) => {
    calls.push({ url, ...options });
    if (calls.length === 1) return new Promise((resolve) => { resolveOld = resolve; });
    return Promise.resolve(Response.json(response));
  };
  const old = getShopFollowStatus("ddinar");
  await setShopFollowing("ddinar", true);
  assert.equal((await getShopFollowStatus("ddinar")).following, true);
  assert.equal(calls.length, 3);
  resolveOld(Response.json({ following: false, followersCount: 24 }));
  await old;
});
