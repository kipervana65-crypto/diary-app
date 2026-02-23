const KEY = "diary_user";

export function saveUser(user) {
  localStorage.setItem(KEY, JSON.stringify(user));
}

export function loadUser() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function clearUser() {
  localStorage.removeItem(KEY);
}