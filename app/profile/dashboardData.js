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
