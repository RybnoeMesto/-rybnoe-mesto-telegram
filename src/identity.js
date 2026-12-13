export function getTelegramPlayerName(user) {
  if (!user || typeof user !== "object") return "Рыбак";
  const first = typeof user.first_name === "string" ? user.first_name.trim() : "";
  const last = typeof user.last_name === "string" ? user.last_name.trim() : "";
  const fullName = [first, last].filter(Boolean).join(" ").replace(/\s+/g, " ").trim();
  if (fullName) return fullName.slice(0, 40);
  const username = typeof user.username === "string" ? user.username.trim().replace(/^@+/, "") : "";
  return username ? ("@" + username).slice(0, 40) : "Рыбак";
}

export function escapeHtml(value) {
  return String(value).replace(/[&<>"']/g, character => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  })[character]);
}
