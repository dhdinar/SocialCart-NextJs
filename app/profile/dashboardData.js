export function readList(data, keys) {
  if (Array.isArray(data)) return data;
  for (const key of keys) {
    if (Array.isArray(data?.[key])) return data[key];
  }
  throw new Error("This information is currently unavailable.");
}

export function accountHref(path) {
  if (path.startsWith("#") || path.startsWith("/profile")) return path;
  const [pathname, hash] = path.split("#");
  return `${pathname}${pathname.includes("?") ? "&" : "?"}accountShell=true${hash ? `#${hash}` : ""}`;
}

export function formatCount(value) {
  return value != null && value !== "" && Number.isFinite(Number(value))
    ? Number(value).toLocaleString("en-US")
    : "—";
}

export function readAccount(data, key = "user") {
  const account = data?.[key] || data;
  if (!account || typeof account !== "object" || Array.isArray(account)) {
    throw new Error("Account information is currently unavailable.");
  }
  return account;
}

export function readOrderList(data) {
  if (Array.isArray(data)) return data;
  const candidates = [
    data?.orders,
    data?.content,
    data?.shopOrders,
    data?.results,
    data?.data,
    data?.data?.orders,
    data?.data?.content,
  ];
  const list = candidates.find(Array.isArray);
  if (!list) throw new Error("Could not read shop orders.");
  return list;
}

export function getMonthlyOrderSummary(orders, now = new Date()) {
  const monthly = {
    count: 0,
    revenue: 0,
    active: 0,
    delivered: 0,
  };

  for (const order of Array.isArray(orders) ? orders : []) {
    const date = new Date(order.createdAt || order.createdDate || order.date);
    if (
      Number.isNaN(date.getTime()) ||
      date.getFullYear() !== now.getFullYear() ||
      date.getMonth() !== now.getMonth()
    ) continue;

    monthly.count += 1;
    const status = String(order.status || "PENDING").toUpperCase();
    if (["DELIVERED", "COMPLETED"].includes(status)) monthly.delivered += 1;
    if (!["DELIVERED", "COMPLETED", "CANCELLED", "CANCELED", "FAILED", "RETURNED", "REFUNDED"].includes(status)) {
      monthly.active += 1;
    }
    if (!["CANCELLED", "CANCELED", "FAILED", "RETURNED", "REFUNDED"].includes(status)) {
      const amount = order.total ?? order.sellerTotal ?? order.subtotal ?? order.amount;
      if (amount != null && amount !== "" && Number.isFinite(Number(amount))) {
        monthly.revenue += Number(amount);
      }
    }
  }

  return monthly;
}

export function newestOrders(orders) {
  return [...orders].sort((left, right) =>
    (Date.parse(right.createdAt) || 0) - (Date.parse(left.createdAt) || 0),
  );
}

export function cartSummary(items) {
  let quantity = 0;
  let subtotal = 0;
  let hasPrices = true;
  for (const item of items) {
    const count = Number(item.quantity);
    const units = Number.isFinite(count) && count > 0 ? count : 1;
    const regularPrice = item.price ?? item.product?.price;
    const discountPrice = item.discountPrice ?? item.product?.discountPrice;
    const price = discountPrice != null && regularPrice != null && Number(discountPrice) < Number(regularPrice)
      ? discountPrice
      : item.unitPrice ?? regularPrice;
    quantity += units;
    if (price == null || price === "" || !Number.isFinite(Number(price))) hasPrices = false;
    else subtotal += Number(price) * units;
  }
  return { quantity, subtotal: hasPrices ? subtotal : null };
}
