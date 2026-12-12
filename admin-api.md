# Admin API

This file lists every endpoint the admin panel (`app/admin/`) calls, with request and response JSON. Field names follow the Spring entities in `com.example.ShopFlare.Entity`. Fields that don't exist yet are listed in [entity.md](entity.md).

**Status:** ✅ already exists in the backend · 🆕 to build

Each admin page also ends with a short comment listing its endpoints, and `app/admin/_lib/adminApi.js` holds the endpoint map.

---

## Conventions

**Auth.** Every `/api/admin/**` route needs `Authorization: Bearer <accessToken>` and the `ADMIN` authority.
- The JWT `authorities` claim has no `ROLE_` prefix (`setAuthorityPrefix("")`), so use `hasAuthority("ADMIN")`, not `hasRole("ADMIN")`:
  ```java
  .requestMatchers("/api/admin/**").hasAuthority("ADMIN")   // in SecurityConfig, before .anyRequest()
  // or per method, like CategoryController:
  @PreAuthorize("hasAuthority('ADMIN')")
  ```
- Return `401` without a valid token and `403` for non-admins.

**Lists** take `?page=0&size=20&sort=createdAt,desc&search=...` (zero-based `page`; `size` is 10, 20 or 50). They return a Spring `Page`, which a `Page<Dto>` serialises to by default:

```json
{
  "content": [ { "...": "one row" } ],
  "number": 0,
  "size": 20,
  "totalElements": 184,
  "totalPages": 10
}
```

**Filters.**
- The frontend omits a filter whose value is `ALL` or empty. Every filter is optional.
- `search` is a case-insensitive "contains" match over the fields listed for each endpoint.

**Counts.** Each `/counts` endpoint returns tab → number, always including `ALL`. The counts ignore the current search and filters.

**Mutations.**
- They return the updated row (same shape as the list row) with `200`; deletes return `204`.
- Each one writes an `AdminAuditLog` row (see [Activity log](#activity-log)).

**Errors.** Non-2xx responses carry:

```json
{ "message": "Shop is already approved" }
```

Validation errors (`400`) also include per-field messages:

```json
{ "message": "Invalid settings", "errors": { "supportEmail": "must be a valid email" } }
```

**Types.**
- Dates are ISO-8601 (`LocalDateTime` → `"2026-12-07T09:12:00"`, `Instant` → `"...Z"`). Both work.
- Money is `BigDecimal` serialised as a JSON number.
- Relations are flattened, e.g. `Products.shop` → `shopId`, `shopName`, `shopUsername`.

---

## Endpoint index

| Method | Path | Status | Page |
|---|---|---|---|
| GET | `/api/admin/badges` | 🆕 | sidebar |
| GET | `/api/admin/dashboard?range=` | 🆕 | Dashboard |
| GET | `/api/admin/users` | 🆕 | Users |
| POST | `/api/admin/users` (create an admin) | ✅ | Users |
| GET | `/api/admin/users/counts` | 🆕 | Users |
| GET | `/api/admin/users/{id}` | 🆕 | Users |
| PATCH | `/api/admin/users/{id}/role` | 🆕 | Users |
| PATCH | `/api/admin/users/{id}/enabled` | 🆕 | Users |
| DELETE | `/api/admin/users/{id}` | 🆕 | Users |
| GET | `/api/admin/shops` | 🆕 | Shops |
| GET | `/api/admin/shops/counts` | 🆕 | Shops |
| GET | `/api/admin/shops/{id}` | 🆕 | Shops |
| PATCH | `/api/admin/shops/{id}/status` | 🆕 | Shops |
| PATCH | `/api/admin/shops/{id}/verification` | 🆕 | Shops |
| DELETE | `/api/admin/shops/{id}` | 🆕 | Shops |
| GET | `/api/admin/products` | 🆕 | Products |
| GET | `/api/admin/products/counts` | 🆕 | Products |
| GET | `/api/admin/products/{id}` | 🆕 | Products |
| PATCH | `/api/admin/products/{id}/visibility` | 🆕 | Products |
| PATCH | `/api/admin/products/{id}/featured` | 🆕 | Products |
| DELETE | `/api/admin/products/{id}` | 🆕 | Products |
| GET | `/api/admin/orders` | 🆕 | Orders |
| GET | `/api/admin/orders/counts` | 🆕 | Orders |
| GET | `/api/admin/orders/{id}` | 🆕 | Orders |
| PATCH | `/api/admin/orders/{id}/status` | 🆕 | Orders |
| PATCH | `/api/admin/orders/{id}/payment-status` | 🆕 | Orders |
| GET | `/api/admin/posts` | 🆕 | Posts |
| GET | `/api/admin/posts/counts` | 🆕 | Posts |
| GET | `/api/admin/posts/{id}` | 🆕 | Posts |
| PATCH | `/api/admin/posts/{id}/visibility` | 🆕 | Posts |
| DELETE | `/api/admin/posts/{id}` | 🆕 | Posts |
| DELETE | `/api/admin/posts/{postId}/comments/{commentId}` | 🆕 | Posts |
| GET | `/api/admin/reviews` | 🆕 | Reviews |
| GET | `/api/admin/reviews/counts` | 🆕 | Reviews |
| PATCH | `/api/admin/reviews/{id}/visibility` | 🆕 | Reviews |
| DELETE | `/api/admin/reviews/{id}` | 🆕 | Reviews |
| POST | `/api/reports` (any signed-in user) | 🆕 | storefront |
| GET | `/api/admin/reports` | 🆕 | Reports |
| GET | `/api/admin/reports/counts` | 🆕 | Reports |
| GET | `/api/admin/reports/{id}` | 🆕 | Reports |
| PATCH | `/api/admin/reports/{id}` | 🆕 | Reports |
| GET | `/api/categories` (public) | ✅ | Categories |
| GET | `/api/categories/{id}/subcategories` (public) | ✅ | Categories |
| POST | `/api/admin/categories` | ✅ | Categories |
| POST | `/api/admin/categories/{parentId}/subcategories` | ✅ | Categories |
| PUT | `/api/admin/categories/{id}` | ✅ | Categories |
| DELETE | `/api/admin/categories/{id}` | ✅ | Categories |
| GET | `/api/admin/audit-logs` | 🆕 | Activity log |
| GET | `/api/admin/settings` | 🆕 | Settings |
| PUT | `/api/admin/settings` | 🆕 | Settings |
| GET | `/api/settings/public` (public, recommended) | 🆕 | checkout / sign-up |

---

## Badges

### `GET /api/admin/badges` 🆕

Sidebar counters. Called when the panel opens and on navigation.

**Response 200**
```json
{
  "pendingShops": 12,
  "openReports": 7
}
```
`pendingShops` counts shops with `Shop.status = PENDING`; `openReports` counts reports with `Report.status = OPEN`.

---

## Dashboard

### `GET /api/admin/dashboard?range=30d` 🆕

- `range` is `7d`, `30d`, `90d` or `12m`. `7d`/`30d`/`90d` use daily buckets; `12m` uses monthly buckets keyed by the first day of the month.
- `…Change` is the percentage change against the previous period of the same length, or `null` when there's no previous data.
- **Revenue** = `SUM(Orders.total)` where `status != 'CANCELLED'` and `paymentStatus != 'REFUNDED'`.
- `newUsers` needs `User.createdAt`.

**Response 200**
```json
{
  "range": "30d",
  "summary": {
    "revenue": 48210.50,
    "revenueChange": 12.4,
    "orders": 412,
    "ordersChange": 5.1,
    "averageOrderValue": 117.01,
    "averageOrderValueChange": 6.9,
    "newUsers": 218,
    "newUsersChange": -3.2,
    "totalUsers": 2840,
    "totalShops": 184,
    "activeShops": 160,
    "totalProducts": 1432
  },
  "pending": {
    "shopApplications": 12,
    "openReports": 7,
    "ordersAwaitingConfirmation": 9,
    "reportedPosts": 2,
    "reportedReviews": 3,
    "lowStockProducts": 9
  },
  "series": [
    { "date": "2026-11-08", "revenue": 1520.40, "orders": 14, "newUsers": 6 },
    { "date": "2026-11-09", "revenue": 980.00, "orders": 9, "newUsers": 4 }
  ],
  "ordersByStatus": [
    { "status": "PENDING", "count": 31 },
    { "status": "AWAITING_PAYMENT", "count": 4 },
    { "status": "CONFIRMED", "count": 22 },
    { "status": "PROCESSING", "count": 40 },
    { "status": "SHIPPED", "count": 58 },
    { "status": "DELIVERED", "count": 240 },
    { "status": "CANCELLED", "count": 17 }
  ],
  "topCategories": [
    { "id": 4, "name": "Footwear", "revenue": 8120.00, "orders": 64 }
  ],
  "topShops": [
    {
      "id": 3,
      "shopname": "Urban Sole",
      "username": "urbansole",
      "logoUrl": null,
      "verified": true,
      "revenue": 6120.00,
      "orders": 51,
      "followersCount": 1204
    }
  ],
  "recentOrders": [
    {
      "id": 981,
      "orderReference": "SC-3f2a9b1c-7d4e-4a1b-9c2d-8e7f6a5b4c3d",
      "fullName": "Nadia Rahman",
      "username": "nadia",
      "total": 129.90,
      "status": "PENDING",
      "paymentMethod": "cod",
      "paymentStatus": "UNPAID",
      "itemsCount": 2,
      "createdAt": "2026-12-07T09:12:00"
    }
  ],
  "recentUsers": [
    {
      "id": 77,
      "username": "nadia",
      "email": "nadia@example.com",
      "role": "USER",
      "enabled": true,
      "createdAt": "2026-12-06T18:00:00"
    }
  ]
}
```

| Field | How to compute |
|---|---|
| `summary.activeShops` | shops with `status = APPROVED` |
| `pending.shopApplications` | shops with `status = PENDING` |
| `pending.openReports` | reports with `status = OPEN` |
| `pending.ordersAwaitingConfirmation` | orders with `status = PENDING` |
| `pending.reportedPosts` / `reportedReviews` | `hidden = false` with at least one OPEN report |
| `pending.lowStockProducts` | `stockQuantity <= settings.lowStockThreshold` |
| `series` | one entry per bucket in the range, zeros included |
| `ordersByStatus` | orders created in the range, grouped by `status` |
| `topCategories` | root categories (walk `Category.parent`), top 6 by `SUM(OrderItem.subtotal)`; `orders` = number of order items |
| `topShops` | top 5 by `SUM(OrderItem.subtotal)` of their products; `orders` = number of order items |
| `recentOrders` / `recentUsers` | latest 6 |

---

## Users

Entity: `User { id, username, email, password, enabled, roles }`, plus `createdAt`, `lastLoginAt` and `disabledReason` to add.

### `GET /api/admin/users` 🆕

| Param | Values |
|---|---|
| `search` | username, email |
| `role` | `USER` · `SHOP` · `ADMIN` (user has a `Role` with that `roleName`; `SELLER` counts as `SHOP`) |
| `enabled` | `true` · `false` |
| `sort` | `createdAt` · `lastLoginAt` · `ordersCount` · `totalSpent` (+ `,asc` / `,desc`) |

`GET /api/admin/users?page=0&size=20&sort=createdAt,desc&search=nad&role=USER&enabled=true`

**Response 200** — `Page` of:
```json
{
  "id": 17,
  "username": "nadia",
  "email": "nadia@example.com",
  "enabled": true,
  "role": "USER",
  "roles": ["USER"],
  "createdAt": "2026-03-02T10:00:00",
  "lastLoginAt": "2026-12-06T21:14:00",
  "ordersCount": 6,
  "totalSpent": 412.50,
  "postsCount": 2,
  "followingCount": 9,
  "shopId": null,
  "shopName": null,
  "shopUsername": null
}
```
- `role` is the primary role: `ADMIN` > `SHOP` > `USER`, as `PublicUserProfileService` does.
- `ordersCount` / `totalSpent` come from `Orders` where `user = this user`; `totalSpent` excludes `CANCELLED` orders.
- `postsCount` = `postRepository.countByAuthor_Id`; `followingCount` = `followRepository.countByUser_Id`.
- `shop*` come from the `Shop` whose `user` is this user.
- **Never** return `password`.

### `POST /api/admin/users` ✅

The **Add admin** button on the Users page. Creates a new account with the `ADMIN` role.

**Request**
```json
{ "username": "rafi", "email": "rafi@socialcart.shop", "password": "at-least-8-chars" }
```
- `username`: 3–50 letters, numbers, `.`, `-` or `_`. `password`: 8–72 characters (BCrypt limit).
- `400` with `{ "message": "Invalid admin account", "errors": { "email": "must be a valid email" } }`.
- `409` when the username or email already exists.
- Writes an `ADMIN_CREATED` audit row.
- `/auth/register` refuses `role: "ADMIN"` (403), so this endpoint is the only way to add admins. The first admin is inserted by hand in MySQL.

**Response 201** — the new user row.

### `GET /api/admin/users/counts` 🆕
```json
{ "ALL": 2840, "USER": 2652, "SHOP": 184, "ADMIN": 4 }
```

### `GET /api/admin/users/{id}` 🆕

**Response 200** — the row plus:
```json
{
  "disabledReason": null,
  "recentOrders": [
    {
      "id": 9001,
      "orderReference": "SC-3f2a9b1c-7d4e-4a1b-9c2d-8e7f6a5b4c3d",
      "total": 89.90,
      "status": "DELIVERED",
      "paymentStatus": "PAID",
      "createdAt": "2026-11-20T14:03:00"
    }
  ],
  "shop": { "id": 3, "shopname": "Urban Sole", "username": "urbansole", "status": "APPROVED", "verified": true }
}
```
`recentOrders` holds the latest 5. `shop` is `null` for users without a shop. Returns `404` when the user doesn't exist.

### `PATCH /api/admin/users/{id}/role` 🆕

**Request**
```json
{ "role": "SHOP" }
```
- Replaces `user.roles` with the single `Role` from `roleRepository.findByRoleName(role)`.
- `400` for an unknown role.
- `409` for your own account, or when it would remove the last `ADMIN`.
- The user must sign in again for the new role to reach the frontend (login returns it).

**Response 200** — the updated user row.

### `PATCH /api/admin/users/{id}/enabled` 🆕

**Request**
```json
{ "enabled": false, "reason": "Repeated spam in comments" }
```
- `reason` is required when `enabled` is `false` and is stored in `disabledReason` (cleared when enabling).
- Login already fails for disabled users. Also reject their existing JWTs.
- `409` for your own account.

**Response 200** — the updated user row.

### `DELETE /api/admin/users/{id}` 🆕

**Response 204.**
- Keep their orders: set `Orders.user = null`, since the order already stores the name and address.
- Delete their follows, likes, saves, comments, posts and reviews first, because of the foreign keys.
- `409` for your own account, or for a shop owner whose shop still exists (delete the shop first).

---

## Shops

Entity: `Shop { id, user, shopname, description, address, city, state, postalCode, country, phone, website, logoUrl, coverUrl, verified }`, plus `status`, `statusReason` and `createdAt` to add.

`username` below is the owner's username, which is also the shop's public handle (`/api/shops/{username}` uses `findByUser_Username`).

### `GET /api/admin/shops` 🆕

| Param | Values |
|---|---|
| `search` | shopname, owner username, city, owner email |
| `status` | `PENDING` · `APPROVED` · `SUSPENDED` · `REJECTED` |
| `verified` | `true` · `false` |
| `sort` | `createdAt` · `productsCount` · `followersCount` · `revenue` |

**Response 200** — `Page` of:
```json
{
  "id": 3,
  "userId": 21,
  "username": "urbansole",
  "shopname": "Urban Sole",
  "email": "urbansole@mail.com",
  "phone": "+880 1711 223344",
  "description": "Independent sneaker shop.",
  "address": "12 Market Street",
  "city": "Austin",
  "state": "TX",
  "postalCode": "73301",
  "country": "United States",
  "website": "https://urbansole.shop",
  "logoUrl": null,
  "coverUrl": null,
  "verified": true,
  "status": "APPROVED",
  "statusReason": null,
  "createdAt": "2025-10-01T08:00:00",
  "productsCount": 24,
  "followersCount": 1204,
  "ordersCount": 310,
  "revenue": 18240.00,
  "rating": 4.7
}
```
- `email` = `shop.user.email`.
- `productsCount` = `productRepository.countByShop_Id`; `followersCount` = `followRepository.countByShop_Id`.
- `ordersCount` / `revenue` come from the `OrderItem` rows of this shop's products, excluding `CANCELLED` orders.
- `rating` = the average of its products' `averageRating`, or `null` when none are rated.

### `GET /api/admin/shops/counts` 🆕
```json
{ "ALL": 184, "PENDING": 12, "APPROVED": 160, "SUSPENDED": 8, "REJECTED": 4 }
```

### `GET /api/admin/shops/{id}` 🆕

**Response 200** — the row plus:
```json
{
  "owner": { "id": 21, "username": "urbansole", "email": "urbansole@mail.com", "enabled": true, "createdAt": "2025-10-01T07:55:00" },
  "topProducts": [
    {
      "id": 101,
      "name": "Court sneakers",
      "images": ["https://..."],
      "price": 89.90,
      "discountPrice": null,
      "stockQuantity": 12,
      "status": "ACTIVE",
      "salesCount": 64
    }
  ]
}
```
`topProducts` holds the top 5 by sales.

### `PATCH /api/admin/shops/{id}/status` 🆕

**Request**
```json
{ "status": "SUSPENDED", "reason": "Repeated late shipments" }
```

| From → To | Button in the UI | `reason` |
|---|---|---|
| `PENDING` → `APPROVED` | Approve | — |
| `PENDING` → `REJECTED` | Reject | required |
| `APPROVED` → `SUSPENDED` | Suspend | required |
| `SUSPENDED` → `APPROVED` | Reinstate | — |
| `REJECTED` → `APPROVED` | Approve anyway | — |

`400` for any other transition. `reason` is stored in `statusReason`.

**Response 200** — the updated shop row.

### `PATCH /api/admin/shops/{id}/verification` 🆕

**Request**
```json
{ "verified": true }
```
**Response 200** — the updated shop row. `verified` already exists on `Shop` and is already exposed by the public shop and follow DTOs.

### `DELETE /api/admin/shops/{id}` 🆕

**Response 204.**
- Deletes the shop's products (with their `ProductImage` rows), posts and follows, and sets the owner's roles to `{USER}`.
- `OrderItem.product` is NOT NULL, so return `409` while the shop's products have orders. Suspend the shop instead.

---

## Products

Entity: `Products { id, name, description, category, price, discountPrice, stockQuantity, status, averageRating, reviewCount, images, shop, createdAt, updatedAt }`, plus `featured`, `hidden` and `hiddenReason` to add.

`status` (`ProductStatus`: `DRAFT`, `ACTIVE`, `INACTIVE`, `OUT_OF_STOCK`) stays under the seller's control. Admins take listings down with the separate `hidden` flag.

### `GET /api/admin/products` 🆕

Returns products from every shop, including `DRAFT`, `INACTIVE` and hidden ones.

| Param | Values |
|---|---|
| `search` | product name, shop name, category path |
| `status` | `DRAFT` · `ACTIVE` · `INACTIVE` · `OUT_OF_STOCK` |
| `hidden` | `true` · `false` |
| `featured` | `true` · `false` |
| `stock` | `LOW` (`stockQuantity <= settings.lowStockThreshold`) · `OUT` (`= 0`) |
| `categoryId` | this category **and all of its subcategories** |
| `sort` | `createdAt` · `price` · `stockQuantity` · `salesCount` · `averageRating` |

**Response 200** — `Page` of:
```json
{
  "id": 101,
  "name": "Leather tote bag",
  "description": "Small-batch piece from an independent maker.",
  "price": 120.00,
  "discountPrice": 96.00,
  "stockQuantity": 4,
  "status": "ACTIVE",
  "averageRating": 4.6,
  "reviewCount": 18,
  "images": ["https://..."],
  "categoryId": 11,
  "category": "Bags",
  "categoryPath": "Accessories / Bags",
  "shopId": 7,
  "shopName": "Dhaka Leather Co.",
  "shopUsername": "dhakaleatherco",
  "featured": false,
  "hidden": false,
  "hiddenReason": null,
  "createdAt": "2026-08-14T12:00:00",
  "updatedAt": "2026-11-02T09:30:00",
  "salesCount": 64,
  "revenue": 6144.00
}
```
- `images` = `ProductImage.imageUrl` values.
- `salesCount` / `revenue` = `SUM(OrderItem.quantity)` / `SUM(OrderItem.subtotal)` for this product, excluding `CANCELLED` orders.

### `GET /api/admin/products/counts` 🆕
```json
{ "ALL": 1432, "ACTIVE": 1300, "OUT_OF_STOCK": 80, "INACTIVE": 30, "DRAFT": 22, "HIDDEN": 12 }
```
The status keys count by `status`. `HIDDEN` counts `hidden = true` across every status.

### `GET /api/admin/products/{id}` 🆕

**Response 200** — the row plus:
```json
{
  "recentReviews": [
    {
      "id": 512,
      "username": "karim",
      "rating": 2,
      "comment": "Not what I expected from the description.",
      "hidden": false,
      "reportsCount": 1,
      "createdAt": "2026-11-20T08:00:00"
    }
  ]
}
```
`recentReviews` holds the latest 4.

### `PATCH /api/admin/products/{id}/visibility` 🆕

**Request**
```json
{ "hidden": true, "reason": "Photos don't match the item" }
```
- `reason` is required when hiding and is stored in `hiddenReason`. Hiding also sets `featured = false`.
- Public endpoints (`/api/product`, `/api/product/{id}`, `/shop/**`, `/api/shops/{username}/products`, post product links) must skip hidden products.

**Response 200** — the updated product row.

### `PATCH /api/admin/products/{id}/featured` 🆕

**Request**
```json
{ "featured": true }
```
- `400` unless `status = ACTIVE` and `hidden = false`.
- The storefront home (`app/eHome/eHome.js`) sorts by `featuredProductIds` from `GET /api/storefront/home`. Fill that list from featured products.

**Response 200** — the updated product row.

### `DELETE /api/admin/products/{id}` 🆕

**Response 204.**
- `409` when the product appears in any `OrderItem`. Hide it instead.
- Otherwise also delete its `ProductImage`, `PostProduct` and `Review` rows.

---

## Orders

Entities: `Orders` and `OrderItem`; `OrderStatusHistory` is recommended for the timeline.

| Field | Values |
|---|---|
| `status` | `PENDING` · `AWAITING_PAYMENT` · `CONFIRMED` · `PROCESSING` · `SHIPPED` · `DELIVERED` · `CANCELLED` |
| `paymentStatus` | `UNPAID` · `PAID` · `REFUNDED` |
| `paymentMethod` | `cod` · `online` (lowercase, as `OrderService` validates) |
| `orderReference` | `"SC-" + UUID`. The UI shows `SC-3F2A9B1C` and keeps the full value for search. |

### `GET /api/admin/orders` 🆕

Returns orders from every shop, including guest checkout.

| Param | Values |
|---|---|
| `search` | orderReference, fullName, username, email, phone, shop name |
| `status` | see above |
| `paymentStatus` | `UNPAID` · `PAID` · `REFUNDED` |
| `paymentMethod` | `cod` · `online` |
| `sort` | `createdAt` · `total` |

**Response 200** — `Page` of:
```json
{
  "id": 9001,
  "orderReference": "SC-3f2a9b1c-7d4e-4a1b-9c2d-8e7f6a5b4c3d",
  "status": "SHIPPED",
  "paymentMethod": "online",
  "paymentStatus": "PAID",
  "subtotal": 129.80,
  "shipping": 0.00,
  "total": 129.80,
  "fullName": "Nadia Rahman",
  "phone": "+880 1812 345678",
  "email": "nadia@example.com",
  "address": "12 Gulshan Avenue",
  "city": "Dhaka",
  "postcode": "1212",
  "createdAt": "2026-12-01T09:12:00",
  "userId": 17,
  "username": "nadia",
  "shops": ["Urban Sole", "Kiara Studio"],
  "itemsCount": 2
}
```
- `userId` / `username` are `null` for guest checkout.
- `shops` holds the distinct `product.shop.shopname` values of the items.

### `GET /api/admin/orders/counts` 🆕
```json
{
  "ALL": 9120,
  "PENDING": 31,
  "AWAITING_PAYMENT": 12,
  "CONFIRMED": 22,
  "PROCESSING": 40,
  "SHIPPED": 58,
  "DELIVERED": 8800,
  "CANCELLED": 157
}
```

### `GET /api/admin/orders/{id}` 🆕

**Response 200** — the row plus:
```json
{
  "items": [
    {
      "id": 40112,
      "productId": 101,
      "productName": "Court sneakers",
      "productImage": "https://...",
      "shopId": 1,
      "shopName": "Urban Sole",
      "quantity": 1,
      "price": 89.90,
      "subtotal": 89.90
    }
  ],
  "history": [
    { "status": "AWAITING_PAYMENT", "note": null, "changedBy": "nadia", "changedAt": "2026-12-01T09:12:00" },
    { "status": "CONFIRMED", "note": null, "changedBy": "urbansole", "changedAt": "2026-12-01T15:40:00" },
    { "status": "SHIPPED", "note": "Courier picked up", "changedBy": "urbansole", "changedAt": "2026-12-02T15:00:00" }
  ]
}
```
- `price` and `subtotal` are the `OrderItem` columns; `productImage` is the first `ProductImage`.
- `history` holds the `OrderStatusHistory` rows, oldest first. Send `[]` until that entity exists.

### `PATCH /api/admin/orders/{id}/status` 🆕

**Request**
```json
{ "status": "CANCELLED", "note": "Customer asked to cancel" }
```
- Any of the 7 statuses. `note` is required for `CANCELLED`.
- Append an `OrderStatusHistory` row with `changedBy` = the admin username.
- `CANCELLED` returns stock (`stockQuantity += quantity` per item).
- `400` for an unknown status.

**Response 200** — the updated order (detail shape).

### `PATCH /api/admin/orders/{id}/payment-status` 🆕

Records a payment by hand. `paymentStatus` is a free `String` today, and nothing sets `PAID` yet.

**Request**
```json
{ "paymentStatus": "PAID", "note": null }
```

| From → To | Meaning | `note` |
|---|---|---|
| `UNPAID` → `PAID` | cash collected, or online payment confirmed | optional |
| `PAID` → `REFUNDED` | money returned to the customer | required |

- When an `AWAITING_PAYMENT` order becomes `PAID`, move its `status` to `PENDING` and add a history row "Payment received."
- `400` for any other transition.

**Response 200** — the updated order (detail shape).

---

## Posts

Entities: `Post` with `PostImage`, `PostProduct`, `PostLike`, `PostSave` and `PostComment`; `hidden` and `hiddenReason` to add.

### `GET /api/admin/posts` 🆕

Returns every post, including hidden ones.

| Param | Values |
|---|---|
| `search` | caption, author username, shop name |
| `hidden` | `true` · `false` |
| `reported` | `true` = at least one OPEN report |
| `postType` | `GENERAL` · `PRODUCT_REVIEW` · `PRODUCT_POST` · `PROMOTION` · `NEW_ARRIVAL` · `ANNOUNCEMENT` |
| `sort` | `createdAt` · `likeCount` · `commentCount` · `reportsCount` |

**Response 200** — `Page` of:
```json
{
  "id": 712,
  "caption": "New drop this week — made in small batches.",
  "postType": "NEW_ARRIVAL",
  "authorId": 21,
  "authorUsername": "urbansole",
  "authorRole": "SHOP",
  "shopId": 3,
  "shopName": "Urban Sole",
  "shopUsername": "urbansole",
  "images": ["https://socialcart-api.dhdinar.site/api/posts/images/41"],
  "products": [
    { "id": 101, "name": "Court sneakers", "price": 89.90, "discountPrice": null, "images": ["https://..."] }
  ],
  "likeCount": 120,
  "commentCount": 8,
  "saveCount": 14,
  "reportsCount": 0,
  "hidden": false,
  "hiddenReason": null,
  "createdAt": "2026-11-30T10:00:00",
  "updatedAt": "2026-11-30T10:00:00"
}
```
- `images` and `products` use the same values as `PostResponse`.
- `likeCount` = `countLikes`; `commentCount` = `countComments` (replies included); `saveCount` = `COUNT(PostSave)`.
- `reportsCount` = OPEN reports with `targetType = POST`.
- `authorRole` = the author's primary role.

### `GET /api/admin/posts/counts` 🆕
```json
{ "ALL": 5120, "PUBLISHED": 5100, "REPORTED": 6, "HIDDEN": 20 }
```
`PUBLISHED` counts `hidden = false`.

### `GET /api/admin/posts/{id}` 🆕

**Response 200** — the row plus:
```json
{
  "comments": [
    {
      "id": 7101,
      "content": "Is this available in black?",
      "authorId": 40,
      "authorUsername": "karim",
      "createdAt": "2026-11-30T12:10:00",
      "replies": [
        { "id": 7102, "content": "Yes! Restocking Friday.", "authorId": 21, "authorUsername": "urbansole", "createdAt": "2026-11-30T13:00:00" }
      ]
    }
  ]
}
```
Top-level comments come from `PostRepository.getComments`, replies from `getReplies`.

### `PATCH /api/admin/posts/{id}/visibility` 🆕

**Request**
```json
{ "hidden": true, "reason": "Spam" }
```
- `reason` is required when hiding.
- Hidden posts are excluded from `/api/feed`, `/api/posts` and `/api/users/{username}/posts`. `/api/posts/{id}` returns 404 for everyone except the author.

**Response 200** — the updated post row.

### `DELETE /api/admin/posts/{id}` 🆕

**Response 204.** Cascade removes images, product links, likes, saves and comments.

### `DELETE /api/admin/posts/{postId}/comments/{commentId}` 🆕

**Response 204.**
- Works for any comment or reply. Deleting a comment also deletes its replies (cascade).
- The user endpoint `DELETE /api/posts/{id}/comments/{commentId}` only lets the author delete (`deleteOwnComment`), so admins need this separate endpoint.

---

## Reviews

Entity: `Review { id, product, user, rating, comment }`, plus `createdAt`, `hidden` and `hiddenReason` to add.

> No backend endpoint creates reviews yet (`ReviewRequestDto` exists but isn't used), so this list stays empty until buyers can post reviews.

### `GET /api/admin/reviews` 🆕

| Param | Values |
|---|---|
| `search` | comment, product name, author username, shop name |
| `hidden` | `true` · `false` |
| `reported` | `true` = at least one OPEN report |
| `rating` | `1` … `5` |
| `sort` | `createdAt` · `rating` · `reportsCount` |

**Response 200** — `Page` of:
```json
{
  "id": 512,
  "rating": 1,
  "comment": "Looks nothing like the photos. Possibly fake.",
  "productId": 101,
  "productName": "Court sneakers",
  "shopId": 3,
  "shopName": "Urban Sole",
  "userId": 40,
  "username": "karim",
  "hidden": false,
  "hiddenReason": null,
  "reportsCount": 2,
  "createdAt": "2026-11-20T08:00:00"
}
```

### `GET /api/admin/reviews/counts` 🆕
```json
{ "ALL": 8400, "VISIBLE": 8380, "REPORTED": 3, "HIDDEN": 20 }
```
`VISIBLE` counts `hidden = false`.

### `PATCH /api/admin/reviews/{id}/visibility` 🆕

**Request**
```json
{ "hidden": true, "reason": "Fake review" }
```
- `reason` is optional for reviews.
- Afterwards, recalculate `Products.averageRating` / `reviewCount` from visible reviews only.

**Response 200** — the updated review row.

### `DELETE /api/admin/reviews/{id}` 🆕

**Response 204.** Then recalculate the product's `averageRating` / `reviewCount`.

---

## Reports

New entity: `Report` (see entity.md).

### `POST /api/reports` 🆕 (user-facing, any signed-in user)

The storefront needs a "Report" button on products, posts, comments, reviews, shop pages and profiles that calls this.

**Request**
```json
{ "targetType": "POST", "targetId": 712, "reason": "SPAM", "details": "Same link posted on many posts" }
```
- `targetType`: `PRODUCT` · `POST` · `COMMENT` · `REVIEW` · `SHOP` · `USER`
- `reason`: `SPAM` · `COUNTERFEIT` · `OFFENSIVE` · `MISLEADING` · `SCAM` · `OTHER`

**Response 201**
```json
{ "id": 301, "status": "OPEN" }
```
- `404` when the target doesn't exist.
- `409` when this user already has an OPEN report on the target.
- Optional: hide the target automatically once it reaches `settings.autoHideReportThreshold` OPEN reports.

### `GET /api/admin/reports` 🆕

| Param | Values |
|---|---|
| `search` | targetLabel, targetOwner, details, reason, reporter username |
| `status` | `OPEN` · `RESOLVED` · `DISMISSED` (the page opens on `OPEN`) |
| `targetType` | `PRODUCT` · `POST` · `COMMENT` · `REVIEW` · `SHOP` · `USER` |
| `sort` | `createdAt` |

**Response 200** — `Page` of:
```json
{
  "id": 301,
  "targetType": "POST",
  "targetId": 712,
  "targetLabel": "New drop this week — made in small batches.",
  "targetOwner": "urbansole",
  "targetUrl": "/post/712",
  "reason": "SPAM",
  "details": "Same link posted on many posts",
  "reporterId": 40,
  "reporterUsername": "karim",
  "status": "OPEN",
  "action": null,
  "note": null,
  "resolvedBy": null,
  "resolvedAt": null,
  "createdAt": "2026-12-05T10:00:00"
}
```

`targetUrl` is the frontend path to open the reported content:

| targetType | targetUrl |
|---|---|
| PRODUCT | `/shop/product/{productId}` |
| POST | `/post/{postId}` |
| COMMENT | `/post/{postId of the comment}` |
| REVIEW | `/shop/product/{productId of the review}` |
| SHOP | `/shops/{owner username}` |
| USER | `/user/{username}` |

### `GET /api/admin/reports/counts` 🆕
```json
{ "ALL": 120, "OPEN": 7, "RESOLVED": 90, "DISMISSED": 23 }
```

### `GET /api/admin/reports/{id}` 🆕

**Response 200** — same shape as a row.

### `PATCH /api/admin/reports/{id}` 🆕

**Request**
```json
{ "status": "RESOLVED", "action": "REMOVE_CONTENT", "note": "Spam link removed" }
```

| Button | `status` | `action` | `note` | Effect |
|---|---|---|---|---|
| Dismiss | `DISMISSED` | `NONE` | optional | nothing |
| Hide product / post / review | `RESOLVED` | `REMOVE_CONTENT` | required | target `hidden = true`, `hiddenReason = note` |
| Delete comment | `RESOLVED` | `REMOVE_CONTENT` | required | delete the `PostComment` |
| Suspend shop | `RESOLVED` | `SUSPEND_OWNER` | required | `Shop.status = SUSPENDED`, `statusReason = note` |
| Disable owner | `RESOLVED` | `SUSPEND_OWNER` | required | owner `User.enabled = false`, `disabledReason = note` |

- Apply the same decision to the other OPEN reports on that target.
- Set `resolvedBy` to the admin username and `resolvedAt` to now.
- `409` when the report is no longer OPEN.

**Response 200** — the updated report row.

---

## Categories

These four admin endpoints and the two public ones **already exist** in `CategoryController`. The admin page uses them as they are. Response type: `CategoryResponseDto { id, name, parentId, path }`.

### `GET /api/categories` ✅ (public)
```json
[
  { "id": 1, "name": "Women", "parentId": null, "path": "Women" },
  { "id": 2, "name": "Men", "parentId": null, "path": "Men" }
]
```
This returns root categories only, so the page then calls `GET /api/categories/{id}/subcategories` ✅ for each node (same item shape). Optional: add `productCount` to the DTO so the tree can show it.

### `POST /api/admin/categories` ✅

**Request**
```json
{ "name": "Footwear" }
```
**Response 200**
```json
{ "id": 4, "name": "Footwear", "parentId": null, "path": "Footwear" }
```

### `POST /api/admin/categories/{parentId}/subcategories` ✅

**Request**
```json
{ "name": "Sneakers" }
```
**Response 200**
```json
{ "id": 13, "name": "Sneakers", "parentId": 4, "path": "Footwear / Sneakers" }
```

### `PUT /api/admin/categories/{id}` ✅

**Request**
```json
{ "name": "Sneakers", "parentId": 4 }
```
**Response 200** — `CategoryResponseDto`. `parentId: null` makes it a main category.

### `DELETE /api/admin/categories/{id}` ✅

**Response 204.**

**Errors** (all `400`): "Category name is required", "Category already exists under this parent", "Circular category hierarchy", "Delete child categories first", "Category has products".

> **Fix in the backend:** both `CategoryExceptionHandler` (`{ "error": "..." }`) and `GlobalException` (`{ "message": "Invalid product request", "errors": { "request": "..." } }`) handle `IllegalArgumentException`, so which body comes back is undefined. Keep one handler that returns `{ "message": "..." }`. The admin UI reads both shapes in the meantime.

Still to add: an `AdminAuditLog` row for each call (`CATEGORY_CREATED`, `CATEGORY_UPDATED`, `CATEGORY_DELETED`).

---

## Activity log

New entity: `AdminAuditLog` (see entity.md).

### `GET /api/admin/audit-logs` 🆕

Read-only. The backend writes one row for **every** mutating `/api/admin/**` call.

| Param | Values |
|---|---|
| `search` | adminUsername, targetLabel, details, action |
| `action` | e.g. `SHOP_APPROVED`, `USER_DISABLED`, `PRODUCT_HIDDEN`, … (full list in entity.md) |
| `sort` | `createdAt` (the page uses `size=50`) |

**Response 200** — `Page` of:
```json
{
  "id": 1042,
  "adminId": 1,
  "adminUsername": "admin",
  "action": "ORDER_STATUS_CHANGED",
  "targetType": "ORDER",
  "targetId": 9001,
  "targetLabel": "SC-3f2a9b1c-7d4e-4a1b-9c2d-8e7f6a5b4c3d",
  "details": "PROCESSING → SHIPPED",
  "ipAddress": "103.12.40.8",
  "createdAt": "2026-12-07T09:30:00"
}
```
There are no update or delete endpoints.

---

## Settings

New entity: `PlatformSettings` (see entity.md), a single row.

### `GET /api/admin/settings` 🆕

**Response 200**
```json
{
  "marketplaceName": "SocialCart",
  "supportEmail": "support@socialcart.shop",
  "currency": "USD",
  "freeShippingThreshold": 75.00,
  "flatShippingFee": 6.95,
  "lowStockThreshold": 5,
  "autoHideReportThreshold": 5,
  "requireShopApproval": true,
  "allowGuestCheckout": true,
  "allowRegistrations": true,
  "allowShopRegistrations": true,
  "maintenanceMode": false,
  "maintenanceMessage": "We're making a few improvements and will be back shortly.",
  "updatedAt": "2026-11-28T12:00:00",
  "updatedBy": "admin"
}
```

### `PUT /api/admin/settings` 🆕

**Request** — the same object without `updatedAt` / `updatedBy`:
```json
{
  "marketplaceName": "SocialCart",
  "supportEmail": "support@socialcart.shop",
  "currency": "USD",
  "freeShippingThreshold": 60.00,
  "flatShippingFee": 6.95,
  "lowStockThreshold": 5,
  "autoHideReportThreshold": 5,
  "requireShopApproval": true,
  "allowGuestCheckout": true,
  "allowRegistrations": true,
  "allowShopRegistrations": true,
  "maintenanceMode": false,
  "maintenanceMessage": "We're making a few improvements and will be back shortly."
}
```
- Validate: numbers `>= 0`, a valid email, and `currency` in `USD`, `BDT`, `EUR` or `GBP`.
- **Response 200** — the saved settings with the new `updatedAt` / `updatedBy`.
- **Response 400** on invalid input:
  ```json
  { "message": "Invalid settings", "errors": { "supportEmail": "must be a valid email" } }
  ```

Enforce these on the server, not just in the UI:

| Setting | Where |
|---|---|
| `freeShippingThreshold`, `flatShippingFee` | `OrderService` (replaces the hard-coded 75.00 / 6.95) |
| `allowGuestCheckout` | `POST /api/orders` without a user → `403` when false |
| `allowRegistrations` | `POST /auth/register` |
| `allowShopRegistrations` | `POST /api/shop` |
| `requireShopApproval` | `ShopService.createShop` saves `PENDING` |
| `lowStockThreshold` | admin product filter `stock=LOW`, dashboard |
| `autoHideReportThreshold` | `POST /api/reports` |
| `maintenanceMode`, `maintenanceMessage` | a filter returning `503 { "message": maintenanceMessage }` to non-admins |

### `GET /api/settings/public` 🆕 (public, recommended)

Lets checkout and sign-up stop hard-coding these values.

**Response 200**
```json
{
  "marketplaceName": "SocialCart",
  "currency": "USD",
  "freeShippingThreshold": 75.00,
  "flatShippingFee": 6.95,
  "allowGuestCheckout": true,
  "allowRegistrations": true,
  "allowShopRegistrations": true,
  "maintenanceMode": false,
  "maintenanceMessage": "We're making a few improvements and will be back shortly."
}
```
