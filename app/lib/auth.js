export function normalizeRole(value) {
  if (Array.isArray(value)) {
    const roles = value.map(normalizeRole);
    return roles.find((role) => role === "ADMIN" || role === "SHOP") || roles[0] || "";
  }
  if (value && typeof value === "object") {
    return normalizeRole(value.name || value.authority || value.role);
  }
  const role = typeof value === "string" ? value.trim().replace(/^ROLE_/i, "").toUpperCase() : "";
  return role === "SELLER" ? "SHOP" : role === "BUYER" ? "USER" : role;
}

export function getIdentity(token, storedRole) {
  let claims = {};
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const bytes = Uint8Array.from(atob(payload), (character) => character.charCodeAt(0));
    claims = JSON.parse(new TextDecoder().decode(bytes));
  } catch {
    // The account endpoint can still supply details for an opaque token.
  }
  const role = normalizeRole(claims.role || claims.roles || claims.authorities || claims.roleId);
  const fallbackRole = normalizeRole(storedRole);
  return {
    username: claims.username || claims.preferred_username || claims.sub || "SocialCart member",
    email: claims.email || "",
    role: ["USER", "SHOP", "ADMIN"].includes(role)
      ? role
      : ["USER", "SHOP", "ADMIN"].includes(fallbackRole) ? fallbackRole : "USER",
  };
}

