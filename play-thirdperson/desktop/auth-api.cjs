/**
 * Gaslamp 1 account API — same signup/login as gaslampandtheorbs.co.uk
 */
const API_BASE = "https://gaslampandtheorbs.co.uk";

async function postJson(path, body) {
  const res = await fetch(`${API_BASE}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const err = new Error(data.error || res.statusText || "Request failed");
    err.status = res.status;
    throw err;
  }
  return data;
}

async function getMe(token) {
  const res = await fetch(`${API_BASE}/api/auth/me`, {
    headers: {
      Accept: "application/json",
      Authorization: `Bearer ${token}`,
    },
  });
  if (res.status === 401) return null;
  const data = await res.json().catch(() => ({}));
  if (!res.ok) return null;
  return data;
}

async function login(username, password) {
  return postJson("/api/auth/login", { username, password });
}

async function signup(username, email, password) {
  return postJson("/api/auth/signup", {
    username,
    email,
    password,
    mapMode: "player",
  });
}

async function logout(token) {
  try {
    await fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: token ? `Bearer ${token}` : "",
      },
      body: "{}",
    });
  } catch {
    /* ignore */
  }
}

module.exports = { API_BASE, login, signup, logout, getMe };
