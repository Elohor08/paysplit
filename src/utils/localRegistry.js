// Shared list of every user who has signed in on this browser, so the admin can find them.
const KEY = "paysplit_registry";

// Must match how localStore.js names a user's data (paysplit_local_<key>).
export const userKey = (u) => u?.id ?? u?.email ?? "guest";

export function listRegistry() {
  try {
    const list = JSON.parse(localStorage.getItem(KEY));
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

export function registerUser(user) {
  const key = userKey(user);
  if (!user || key === "guest") return;
  const list = listRegistry();
  const now = new Date().toISOString();
  const i = list.findIndex((x) => x.key === key);
  const prev = i >= 0 ? list[i] : {};
  const entry = {
    key,
    email: user.email ?? prev.email ?? "",
    firstName: user.firstName ?? prev.firstName ?? "",
    lastName: user.lastName ?? prev.lastName ?? "",
    createdAt: user.createdAt ?? prev.createdAt ?? prev.firstSeen ?? now,
    firstSeen: prev.firstSeen ?? now,
    lastSeen: now,
  };
  if (i >= 0) list[i] = entry;
  else list.push(entry);
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch {
    /* registry is a convenience, safe to skip */
  }
}
