import { registerUser } from "./localRegistry";

const KEYS = {
  user: { token: "paysplit_user_token", profile: "paysplit_user" },
  admin: { token: "paysplit_admin_token", profile: "paysplit_admin" },
};

// "Remember me" -> localStorage (survives closing the browser).
// Otherwise -> sessionStorage (cleared when the tab closes).
export function saveSession({ role = "user", token, user, remember = false }) {
  clearSession(role);
  const storage = remember ? localStorage : sessionStorage;
  storage.setItem(KEYS[role].token, token);
  if (user) storage.setItem(KEYS[role].profile, JSON.stringify(user));
  if (role === "user" && user) registerUser(user); // lets the admin see this user
}

export function getToken(role = "user") {
  return localStorage.getItem(KEYS[role].token) || sessionStorage.getItem(KEYS[role].token);
}

export function getUser(role = "user") {
  const raw = localStorage.getItem(KEYS[role].profile) || sessionStorage.getItem(KEYS[role].profile);
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearSession(role = "user") {
  [localStorage, sessionStorage].forEach((s) => {
    s.removeItem(KEYS[role].token);
    s.removeItem(KEYS[role].profile);
  });
}

// Swap the token in whichever storage already holds it (e.g. after a password change).
export function replaceToken(role = "user", token) {
  const storage = localStorage.getItem(KEYS[role].token) ? localStorage : sessionStorage;
  storage.setItem(KEYS[role].token, token);
}

// Merge new details into the saved user so the header shows the updated name.
export function updateUser(role = "user", patch) {
  const storage = localStorage.getItem(KEYS[role].profile) ? localStorage : sessionStorage;
  storage.setItem(KEYS[role].profile, JSON.stringify({ ...(getUser(role) ?? {}), ...patch }));
}
