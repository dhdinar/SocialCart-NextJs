import assert from "node:assert/strict";
import { test } from "node:test";
import {
  getMonthlyOrderSummary,
  readOrderList,
} from "../app/profile/dashboardData.js";

test("monthly seller summary counts only orders from the requested month", () => {
  const now = new Date(2026, 10, 22);
  const orders = [
    { createdAt: "2026-11-01T10:00:00Z", status: "DELIVERED", total: 120 },
    { createdAt: "2026-11-15T10:00:00Z", status: "PROCESSING", sellerTotal: "80" },
    { createdAt: "2026-11-20T10:00:00Z", status: "CANCELLED", total: 999 },
    { createdAt: "2026-10-31T10:00:00Z", status: "DELIVERED", total: 500 },
  ];

  assert.deepEqual(getMonthlyOrderSummary(orders, now), {
    count: 3,
    revenue: 200,
    active: 1,
    delivered: 1,
  });
});

test("seller order lists accept API arrays and common paginated wrappers", () => {
  assert.deepEqual(readOrderList([{ id: 1 }]), [{ id: 1 }]);
  assert.deepEqual(readOrderList({ content: [{ id: 2 }] }), [{ id: 2 }]);
  assert.deepEqual(readOrderList({ data: { orders: [{ id: 3 }] } }), [{ id: 3 }]);
  assert.throws(() => readOrderList({ people: [] }), /Could not read shop orders/);
});
