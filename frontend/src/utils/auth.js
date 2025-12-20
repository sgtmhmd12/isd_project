// src/utils/auth.js
export function decodeJWT(token) {
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split(".")[1]));
    return payload;
  } catch (e) {
    console.error("Failed to decode JWT", e);
    return null;
  }
}

export function getUserRole() {
  const token = localStorage.getItem("token");
  const decoded = decodeJWT(token);
  return decoded?.role?.toLowerCase() || null;
}
