Seller order management API contract

The frontend calls these authenticated, shop-scoped endpoints on `NEXT_PUBLIC_API_BASE_URL` (default: `http://localhost:8080`).

- GET /api/seller/orders: return an array of orders belonging to the authenticated shop. Each order includes id, orderReference, status, createdAt, total, paymentStatus, customerName, phone, email, address, city, postcode, paymentMethod, and items.
- GET /api/seller/orders/:id: return the complete order details for an order belonging to the authenticated shop, including only that seller's items and seller-specific total/status for multi-shop orders.
- PATCH /api/seller/orders/:id/status: JSON { status: "CONFIRMED" }. Return the updated order or `{ id, orderReference, status, message }`. Supported UI choices: PENDING, CONFIRMED, PROCESSING, SHIPPED, DELIVERED, CANCELLED.

The API must enforce shop ownership, allowed transitions and status values, including any effects of cancellation on payment or stock. Errors must return a non-success HTTP status and may include { message: "..." }. The frontend only changes the displayed status after a successful response.
