import { createAccount, getSessionUsername, loginAccount } from "./content/account";

export type AuthResult = { username: string; mode: "login" | "create" };

const ORBS1_URL = "https://gaslampandtheorbs.co.uk/";
const PREF_KEY = "gaslamp-preferred-game";

type GameChoice = "orbs1" | "orbs2";

function readPreferredGame(): GameChoice {
  try {
    const v = localStorage.getItem(PREF_KEY);
    if (v === "orbs1" || v === "orbs2") return v;
  } catch {
    /* ignore */
  }
  return "orbs2";
}

function savePreferredGame(game: GameChoice) {
  try {
    localStorage.setItem(PREF_KEY, game);
  } catch {
    /* ignore */
  }
}

declare global {
  interface Window {
    gaslampDesktop?: {
      playGame?: (game: string) => Promise<unknown>;
      setPreferredGame?: (game: string) => Promise<unknown>;
    };
  }
}

async function launchOrbs1() {
  // Electron shell can swap the window; browsers navigate.
  if (window.gaslampDesktop?.playGame) {
    await window.gaslampDesktop.playGame("orbs1");
    return;
  }
  window.location.href = ORBS1_URL;
}

/**
 * Login / create account overlay — first screen on boot.
 * Includes Orbs 1 / Orbs 2 picker on the same menu.
 */
export function openAuthMenu(host: HTMLElement): Promise<AuthResult> {
  host.hidden = false;
  host.innerHTML = `
    <div class="panel auth-panel">
      <h1>Gaslamp &amp; the Orbs</h1>
      <p class="auth-sub">Pick a game, then log in or create a character.</p>
      <div class="auth-game-pick" role="group" aria-label="Game">
        <button type="button" data-game="orbs1">
          <strong>Orbs 1</strong>
          <span>Classic click-to-move</span>
        </button>
        <button type="button" data-game="orbs2">
          <strong>Orbs 2</strong>
          <span>Third-person hub</span>
        </button>
      </div>
      <div class="auth-tabs">
        <button type="button" class="active" data-auth-tab="login">Log in</button>
        <button type="button" data-auth-tab="create">Create character</button>
      </div>
      <form id="auth-form" class="auth-form" autocomplete="on">
        <label>Username
          <input id="auth-user" name="username" type="text" maxlength="16" required autocomplete="username" />
        </label>
        <label>Password
          <input id="auth-pass" name="password" type="password" maxlength="64" required autocomplete="current-password" />
        </label>
        <p class="auth-err" id="auth-err" hidden></p>
        <button type="submit" class="primary" id="auth-submit">Log in to Orbs 2</button>
      </form>
    </div>
  `;

  let mode: "login" | "create" = "login";
  let game: GameChoice = readPreferredGame();
  const errEl = host.querySelector("#auth-err") as HTMLElement;
  const submitBtn = host.querySelector("#auth-submit") as HTMLButtonElement;
  const passInput = host.querySelector("#auth-pass") as HTMLInputElement;

  const syncGameUi = () => {
    host.querySelectorAll("[data-game]").forEach((b) => {
      b.classList.toggle("active", (b as HTMLElement).dataset.game === game);
    });
    const label = game === "orbs1" ? "Orbs 1" : "Orbs 2";
    if (mode === "login") submitBtn.textContent = `Log in to ${label}`;
    else submitBtn.textContent = `Create & play ${label}`;
    savePreferredGame(game);
    void window.gaslampDesktop?.setPreferredGame?.(game);
  };

  const setMode = (next: "login" | "create") => {
    mode = next;
    host.querySelectorAll("[data-auth-tab]").forEach((b) => {
      b.classList.toggle("active", (b as HTMLElement).dataset.authTab === next);
    });
    passInput.autocomplete = next === "login" ? "current-password" : "new-password";
    errEl.hidden = true;
    errEl.textContent = "";
    syncGameUi();
  };

  host.querySelectorAll("[data-auth-tab]").forEach((b) => {
    b.addEventListener("click", () => setMode((b as HTMLElement).dataset.authTab as "login" | "create"));
  });
  host.querySelectorAll("[data-game]").forEach((b) => {
    b.addEventListener("click", () => {
      game = (b as HTMLElement).dataset.game === "orbs1" ? "orbs1" : "orbs2";
      syncGameUi();
    });
  });
  syncGameUi();

  return new Promise((resolve) => {
    host.querySelector("#auth-form")!.addEventListener("submit", (e) => {
      e.preventDefault();
      void (async () => {
        const username = (host.querySelector("#auth-user") as HTMLInputElement).value.trim();
        const password = (host.querySelector("#auth-pass") as HTMLInputElement).value;
        errEl.hidden = true;
        submitBtn.disabled = true;

        // Orbs 1 — leave this client for the classic game
        if (game === "orbs1") {
          try {
            await launchOrbs1();
          } catch (err) {
            submitBtn.disabled = false;
            errEl.textContent = err instanceof Error ? err.message : "Could not open Orbs 1";
            errEl.hidden = false;
          }
          return;
        }

        const result =
          mode === "create"
            ? await createAccount(username, password)
            : await loginAccount(username, password);
        submitBtn.disabled = false;
        if (!result.ok) {
          errEl.textContent = result.msg;
          errEl.hidden = false;
          return;
        }
        const name =
          getSessionUsername() ||
          (mode === "create" ? username.trim().slice(0, 16) : username.trim());
        host.hidden = true;
        host.innerHTML = "";
        resolve({ username: name, mode });
      })();
    });
  });
}
