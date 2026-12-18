/** Usernames allowed to use ::adminshop / admin chat commands on Player World. */
const GAME_ADMINS = new Set(["reegz"]);

export function isGameAdmin(username?: string | null): boolean {
  if (!username) return false;
  return GAME_ADMINS.has(username.trim().toLowerCase());
}
