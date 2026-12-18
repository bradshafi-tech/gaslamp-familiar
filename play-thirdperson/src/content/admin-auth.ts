/** Simple client-side admin gate for the weapon pose editor. */

const SESSION_KEY = "rock-tempest-admin-session-v1";

/** Local admin accounts (client-only — fine for pose tooling). */
const ADMINS: Record<string, string> = {
  russell: "orbs2",
  reegz: "orbs2",
};

export function isAdminLoggedIn(): boolean {
  try {
    const u = sessionStorage.getItem(SESSION_KEY);
    return !!u && u in ADMINS;
  } catch {
    return false;
  }
}

export function adminUsername(): string | null {
  try {
    return sessionStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function adminLogin(user: string, pass: string): { ok: boolean; msg: string } {
  const u = user.trim().toLowerCase();
  const expected = ADMINS[u];
  if (!expected || expected !== pass) return { ok: false, msg: "Bad username or password" };
  try {
    sessionStorage.setItem(SESSION_KEY, u);
  } catch {
    /* ignore */
  }
  return { ok: true, msg: `Logged in as ${u}` };
}

export function adminLogout() {
  try {
    sessionStorage.removeItem(SESSION_KEY);
  } catch {
    /* ignore */
  }
}
