# Entity changes for the admin panel

Compared against the backend repo `dhdinar/Social-Cart-Spring` (`main`, commit `6ad09ae`), package `com.example.ShopFlare.Entity`.

The admin panel in `app/admin/` already uses the field names below. Until the backend has them, the panel falls back to sample data in development. The JSON for every endpoint is in [admin-api.md](admin-api.md).

**Legend:** **Required** means an admin page doesn't work without it. **Recommended** means the page works, but data is missing or a rule can't be enforced.

---

## Summary

| Entity | Change | Priority | Needed by |
|---|---|---|---|
| `User` | add `createdAt`, `lastLoginAt`, `disabledReason` | Required (`createdAt`), Recommended (rest) | Users page, dashboard "new users" |
| `Shop` | add `status` (new `ShopStatus` enum), `statusReason`, `createdAt` | Required | Shop approval / suspension, dashboard, sidebar badge |
| `Products` | add `featured`, `hidden`, `hiddenReason` | Required | Hide listing, featured products on the storefront home |
| `Review` | add `createdAt`, `hidden`, `hiddenReason` | Required | Reviews moderation |
| `Post` | add `hidden`, `hiddenReason` | Required | Posts moderation |
| `Orders` | add `history` relation (new `OrderStatusHistory`) | Recommended | Order timeline |
| `Report` | **new entity** (+ 4 enums) | Required | Reports queue, "reported" tabs, dashboard |
| `AdminAuditLog` | **new entity** | Required | Activity log |
| `PlatformSettings` | **new entity** (single row) | Required | Settings page, shipping rules |
| `OrderStatusHistory` | **new entity** | Recommended | Order timeline |
| `Category`, `Follow`, `OrderItem`, `ProductImage`, `PostComment`, `PostImage`, `PostLike`, `PostProduct`, `PostSave`, `Role` | no change | — | — |

Things the admin panel uses that are already in the backend: `User.enabled` (disable an account), `User.roles`, `Shop.verified` (verified badge), `ProductStatus`, `PostType`, the order status strings, and every `Category` admin endpoint.

---

## Before you start: two MySQL gotchas

Your config is MySQL with `spring.jpa.hibernate.ddl-auto=update`.

1. **Adding a column to a table that already has rows.**
   - A new `NOT NULL` boolean column fills existing rows with `0` (false). That's fine.
   - On MySQL, Hibernate maps `@Enumerated(EnumType.STRING)` to a native `enum(...)` column. A new `NOT NULL` enum column fills existing rows with the **first** enum value. For `Shop.status`, every existing shop would become `PENDING`. The snippets below set an explicit default with `columnDefinition`.
2. **Enums that will grow.** `ddl-auto=update` never changes an existing `enum(...)` column. Adding a new enum constant later makes inserts fail with "Data truncated". New enum columns below therefore use `columnDefinition = "varchar(..)"`.

Timestamps added to tables that already have rows (`User.createdAt`, `Shop.createdAt`, `Review.createdAt`) are left nullable. Old rows show "—" in the admin.

---

## 1. Changes to existing entities

### User

```java
// Entity/User.java — add:
@Column(updatable = false)
private LocalDateTime createdAt;          // null for accounts created before this change

private LocalDateTime lastLoginAt;

@Column(length = 500)
private String disabledReason;            // set when an admin sets enabled = false

@PrePersist
public void onCreate() {
    if (createdAt == null) createdAt = LocalDateTime.now();
}
```

- `AuthController.login`: after a successful `authenticate`, set `user.setLastLoginAt(LocalDateTime.now())` and save.
- `enabled` already exists. Spring's `DaoAuthenticationProvider` already rejects login for disabled users (`DisabledException`). A disabled user's existing JWT keeps working until it expires. To block it immediately, check `enabled` in a `OncePerRequestFilter` or in `JwtAuthenticationConverter`.
- Admins replace the whole `roles` set when changing a role (`PATCH /api/admin/users/{id}/role`). `AuthController.login` returns `roles.stream().findFirst()`, so a user with several roles gets an unpredictable role in the frontend.

### Shop

```java
// Entity/ShopStatus.java — new enum
public enum ShopStatus { PENDING, APPROVED, SUSPENDED, REJECTED }
```

```java
// Entity/Shop.java — add:
@Enumerated(EnumType.STRING)
@Column(nullable = false, columnDefinition = "varchar(20) default 'APPROVED'")
@Builder.Default                          // Shop uses @Builder; without this the builder ignores the initializer
private ShopStatus status = ShopStatus.APPROVED;

@Column(length = 500)
private String statusReason;              // shown to the owner when REJECTED / SUSPENDED

@Column(updatable = false)
private LocalDateTime createdAt;          // null for shops created before this change

@PrePersist
public void onCreate() {
    if (createdAt == null) createdAt = LocalDateTime.now();
    if (status == null) status = ShopStatus.APPROVED;
}
```

- The `'APPROVED'` column default keeps existing shops live.
- `ShopService.createShop`: set `status = settings.requireShopApproval ? PENDING : APPROVED`.
- Public shop and product queries (`/api/shops/*`, `/api/product`, `/shop/**`, `/api/feed`) should only return shops with status `APPROVED`.
- `Shop` already has `@Builder` with `private boolean verified = false;`. The same `@Builder.Default` caveat applies there, but a primitive `false` is the default anyway.

### Products

```java
// Entity/Products.java — add:
@Column(nullable = false)
private boolean featured = false;         // drives featuredProductIds on the storefront home

@Column(nullable = false)
private boolean hidden = false;           // admin takedown, independent of the seller's ProductStatus

@Column(length = 500)
private String hiddenReason;
```

- **Why `hidden` and not a new `ProductStatus` value?** `status` belongs to the seller (`DRAFT / ACTIVE / INACTIVE / OUT_OF_STOCK`). If an admin takedown were just `INACTIVE`, the seller could switch it straight back to `ACTIVE`. Public queries should require `status == ACTIVE && !hidden`. `ProductService.getAllProducts` already filters `status == ACTIVE`; add `&& !p.isHidden()`.
- `featured`: `app/eHome/eHome.js` reads `featuredProductIds` from `GET /api/storefront/home`. Build that list from `featured = true` products. To order them, add `private LocalDateTime featuredAt;` and sort by it.

### Review

```java
// Entity/Review.java — add:
@Column(updatable = false)
private LocalDateTime createdAt;          // null for reviews created before this change

@Column(nullable = false)
private boolean hidden = false;

@Column(length = 500)
private String hiddenReason;

@PrePersist
public void onCreate() {
    if (createdAt == null) createdAt = LocalDateTime.now();
}
```

- Hidden reviews must not count toward `Products.averageRating` / `reviewCount`. Add `AND r.hidden = false` to `ReviewRepository.getAverageRating` and replace `countByProduct_Id` with `countByProduct_IdAndHiddenFalse`.
- **Gap found:** `ReviewRequestDto` exists, but no controller creates reviews, so the admin Reviews page stays empty until there is a `POST /api/reviews`.

### Post

```java
// Entity/Post/Post.java — add:
@Column(nullable = false)
private boolean hidden = false;

@Column(length = 500)
private String hiddenReason;
```

- Hidden posts are excluded from `/api/feed`, `/api/posts` and `/api/users/{username}/posts`. `/api/posts/{id}` should return 404 for everyone except the author.
- `PostComment` needs no change. Admins delete comments, and `replies` already cascade.

### Orders

No new columns are required. `status`, `paymentStatus` and `paymentMethod` stay `String`. The admin uses exactly these values:

| Field | Values |
|---|---|
| `status` | `PENDING` (cod), `AWAITING_PAYMENT` (online), `CONFIRMED`, `PROCESSING`, `SHIPPED`, `DELIVERED`, `CANCELLED` |
| `paymentStatus` | `UNPAID` (set on create), `PAID`, `REFUNDED` |
| `paymentMethod` | `cod`, `online` (lowercase, as `OrderService` validates) |

Recommended addition, for the timeline:

```java
// Entity/Orders.java — add:
@OneToMany(mappedBy = "order", cascade = CascadeType.ALL, orphanRemoval = true)
@OrderBy("changedAt ASC")
private List<OrderStatusHistory> history = new ArrayList<>();
```

Optional: turn `status` / `paymentStatus` into enums (`OrderStatus`, `PaymentStatus`). Note that `SellerOrderService.STATUSES` currently has no `AWAITING_PAYMENT`.

### Role

No change. Make sure the rows `USER`, `SHOP` and `ADMIN` exist (`RoleController` / seed data). Any `SELLER` / `BUYER` rows are treated as `SHOP` / `USER`.

---

## 2. New entities

### Report

Members report products, posts, comments, reviews, shops or users. Admins resolve the reports.

```java
// Entity/Report/ReportTargetType.java
public enum ReportTargetType { PRODUCT, POST, COMMENT, REVIEW, SHOP, USER }

// Entity/Report/ReportReason.java
public enum ReportReason { SPAM, COUNTERFEIT, OFFENSIVE, MISLEADING, SCAM, OTHER }

// Entity/Report/ReportStatus.java
public enum ReportStatus { OPEN, RESOLVED, DISMISSED }

// Entity/Report/ReportAction.java
public enum ReportAction { NONE, REMOVE_CONTENT, SUSPEND_OWNER }
```

```java
// Entity/Report/Report.java
@Entity
@Table(name = "reports", indexes = {
        @Index(name = "idx_report_status", columnList = "status"),
        @Index(name = "idx_report_target", columnList = "target_type, target_id")
})
@Getter @Setter @NoArgsConstructor
public class Report {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Enumerated(EnumType.STRING)
    @Column(name = "target_type", nullable = false, columnDefinition = "varchar(20)")
    private ReportTargetType targetType;

    @Column(name = "target_id", nullable = false)
    private Long targetId;                       // id of the Products / Post / PostComment / Review / Shop / User

    // Snapshots taken when the report is created, so the queue still makes sense if the content is deleted.
    @Column(length = 500)
    private String targetLabel;                  // product name, post caption, comment/review text, shopname, username

    @Column(length = 100)
    private String targetOwnerUsername;          // who owns the content (shop -> shop.user.username)

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(20)")
    private ReportReason reason;

    @Column(length = 1000)
    private String details;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "reporter_id", nullable = false)
    private User reporter;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, columnDefinition = "varchar(20)")
    private ReportStatus status = ReportStatus.OPEN;

    @Enumerated(EnumType.STRING)
    @Column(columnDefinition = "varchar(20)")
    private ReportAction action;                 // null while OPEN

    @Column(length = 1000)
    private String note;                         // admin's note / reason sent to the owner

    @Column(length = 100)
    private String resolvedBy;                   // admin username

    private LocalDateTime resolvedAt;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
```

- "One OPEN report per user per target" can't be a unique constraint because it depends on `status`. Check it in the service with `existsByReporter_IdAndTargetTypeAndTargetIdAndStatus(..., OPEN)`.
- `reportsCount` on posts, reviews and products in the admin lists is `COUNT(OPEN reports)` for that target.

### AdminAuditLog

One row for every change made through `/api/admin/**`, including the existing category endpoints.

```java
// Entity/AdminAuditLog.java
@Entity
@Table(name = "admin_audit_logs", indexes = {
        @Index(name = "idx_audit_created", columnList = "createdAt"),
        @Index(name = "idx_audit_action", columnList = "action")
})
@Getter @Setter @NoArgsConstructor
public class AdminAuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "admin_id")               // nullable: keep the log if the admin account is deleted
    private User admin;

    @Column(nullable = false, length = 100)
    private String adminUsername;                // snapshot

    @Column(nullable = false, length = 50)
    private String action;                       // see the list below

    @Column(nullable = false, length = 30)
    private String targetType;                   // SHOP, USER, PRODUCT, ORDER, POST, COMMENT, REVIEW, REPORT, CATEGORY, SETTINGS

    private Long targetId;

    @Column(length = 255)
    private String targetLabel;                  // snapshot: shopname, username, product name, order reference…

    @Column(length = 1000)
    private String details;                      // human readable, e.g. "PROCESSING → SHIPPED"

    @Column(length = 45)
    private String ipAddress;                    // fits IPv6

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    public void onCreate() {
        if (createdAt == null) createdAt = LocalDateTime.now();
    }
}
```

Action values the Activity log page knows about. Plain strings are fine; any other value still displays.

```
SHOP_APPROVED  SHOP_REJECTED  SHOP_SUSPENDED  SHOP_REINSTATED  SHOP_VERIFIED  SHOP_UNVERIFIED  SHOP_DELETED
USER_ROLE_CHANGED  USER_DISABLED  USER_ENABLED  USER_DELETED
PRODUCT_HIDDEN  PRODUCT_UNHIDDEN  PRODUCT_FEATURED  PRODUCT_UNFEATURED  PRODUCT_DELETED
ORDER_STATUS_CHANGED  ORDER_PAYMENT_STATUS_CHANGED
POST_HIDDEN  POST_UNHIDDEN  POST_DELETED  COMMENT_DELETED
REVIEW_HIDDEN  REVIEW_UNHIDDEN  REVIEW_DELETED
REPORT_RESOLVED  REPORT_DISMISSED
CATEGORY_CREATED  CATEGORY_UPDATED  CATEGORY_DELETED
SETTINGS_UPDATED
```

The log is append-only: there are no update or delete endpoints.

### PlatformSettings

A single row (`id = 1`) holding marketplace-wide settings. The defaults match the values hard-coded today in `OrderService` (75.00 / 6.95) and `app/checkout/checkout.js`.

```java
// Entity/PlatformSettings.java
@Entity
@Table(name = "platform_settings")
@Getter @Setter @NoArgsConstructor
public class PlatformSettings {

    @Id
    private Long id = 1L;                        // always 1 — no @GeneratedValue

    @Column(nullable = false, length = 100)
    private String marketplaceName = "SocialCart";

    @Column(nullable = false)
    private String supportEmail = "support@socialcart.shop";

    @Column(nullable = false, length = 3)
    private String currency = "USD";

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal freeShippingThreshold = new BigDecimal("75.00");

    @Column(nullable = false, precision = 12, scale = 2)
    private BigDecimal flatShippingFee = new BigDecimal("6.95");

    @Column(nullable = false)
    private Integer lowStockThreshold = 5;

    @Column(nullable = false)
    private Integer autoHideReportThreshold = 5; // 0 = off

    private boolean requireShopApproval = true;
    private boolean allowGuestCheckout = true;
    private boolean allowRegistrations = true;
    private boolean allowShopRegistrations = true;
    private boolean maintenanceMode = false;

    @Column(length = 500)
    private String maintenanceMessage = "We're making a few improvements and will be back shortly.";

    private LocalDateTime updatedAt;

    @Column(length = 100)
    private String updatedBy;                    // admin username

    @PrePersist @PreUpdate
    public void touch() {
        updatedAt = LocalDateTime.now();
    }
}
```

- Create the row on startup if it's missing, e.g. a `CommandLineRunner` with `repository.findById(1L).orElseGet(() -> repository.save(new PlatformSettings()))`.
- `OrderService` (step 7, "Calculate shipping") should read `freeShippingThreshold` / `flatShippingFee` from here.

### OrderStatusHistory

One row each time an order's status changes. It feeds the timeline in the admin order drawer.

```java
// Entity/OrderStatusHistory.java
@Entity
@Table(name = "order_status_history", indexes = @Index(name = "idx_history_order", columnList = "order_id"))
@Getter @Setter @NoArgsConstructor
public class OrderStatusHistory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Orders order;

    @Column(nullable = false, length = 30)
    private String status;                       // same values as Orders.status

    @Column(length = 500)
    private String note;

    @Column(nullable = false, length = 100)
    private String changedBy;                    // username, shop owner username, "guest" or "system"

    @Column(nullable = false, updatable = false)
    private LocalDateTime changedAt;

    @PrePersist
    public void onCreate() {
        if (changedAt == null) changedAt = LocalDateTime.now();
    }
}
```

Write a row in three places:
- `OrderService.createOrder`, with the first status (`PENDING` or `AWAITING_PAYMENT`).
- `SellerOrderService.updateStatus`.
- The admin status and payment endpoints.

---

## 3. Existing code to update once the fields exist

| Where | Change |
|---|---|
| `SecurityConfig` | add `.requestMatchers("/api/admin/**").hasAuthority("ADMIN")` before `.anyRequest()`. Use `hasAuthority`, not `hasRole`: the JWT authorities have no `ROLE_` prefix. |
| `AuthController.login` | set `User.lastLoginAt` |
| `AuthController.register` / `ShopCRUDController` | honour `allowRegistrations` / `allowShopRegistrations` |
| `ShopService.createShop` | new shops `PENDING` when `requireShopApproval` |
| `ProductService` (lists and details), `ShopProfileService`, `ShoppingHomeController` | skip `hidden` products and non-`APPROVED` shops |
| `PostService` (feed, list, single, user posts) | skip `hidden` posts |
| `ReviewRepository` | ignore `hidden` reviews in rating and count |
| `OrderService` | shipping from `PlatformSettings`; reject guest orders when `allowGuestCheckout` is false; write the first `OrderStatusHistory` row |
| `SellerOrderService.updateStatus` | write an `OrderStatusHistory` row |
| `CategoryController` | write `AdminAuditLog` rows |
| `CategoryExceptionHandler` + `GlobalException` | both handle `IllegalArgumentException`, so the error body is unpredictable. Keep one handler that returns `{ "message": "..." }`. |
