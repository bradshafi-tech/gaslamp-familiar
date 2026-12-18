import "./styles/site.css";
import { getUser, login, signup } from "./community";
import { currentIsAdmin, isAdminUser } from "./admin";

const app = document.querySelector<HTMLDivElement>("#app")!;

function redirectToAdmin() {
  location.replace("/#admin");
}

function showMoved() {
  const user = getUser();
  const admin = user && (currentIsAdmin() || isAdminUser(user.username));
  app.innerHTML = `
    <header class="site-nav">
      <a class="brand-mark" href="/" aria-label="Play AI Games">
        <img src="/logo-play-ai-games.png" alt="Play AI Games" width="160" height="135" />
      </a>
      <div class="nav-end">
        <a class="btn btn-ghost" href="/">Floor</a>
        ${admin ? `<a class="btn btn-primary" href="/#admin">Admin · Studio</a>` : ""}
      </div>
    </header>
    <main class="section">
      <div class="upload-panel">
        <h3>Studio lives in Admin</h3>
        <p class="upload-note">The £100k tracker and live revenue ledger now sit inside the Admin panel (Brad only). It updates from real Stripe / IAP / logged revenue — currently £0 until sales land.</p>
        ${
          admin
            ? `<a class="btn btn-primary" href="/#admin">Open Admin · Studio</a>`
            : user
              ? `<p>Signed in as <strong>${user.username}</strong> — Studio is admin-only.</p>
                 <a class="btn btn-ghost" href="/">Back to floor</a>`
              : `<form id="studio-auth" class="modal-form">
                  <label>Username <input name="username" required minlength="3" /></label>
                  <label>Password <input name="password" type="password" required minlength="6" /></label>
                  <button type="submit" class="btn btn-primary">Sign in</button>
                  <button type="button" class="btn btn-ghost" id="studio-signup">Create account</button>
                </form>`
        }
      </div>
    </main>
  `;

  if (admin) {
    redirectToAdmin();
    return;
  }

  document.getElementById("studio-signup")?.addEventListener("click", async () => {
    const form = document.getElementById("studio-auth") as HTMLFormElement;
    const fd = new FormData(form);
    try {
      await signup(String(fd.get("username")), String(fd.get("password")));
      if (currentIsAdmin()) redirectToAdmin();
      else showMoved();
    } catch (e) {
      alert(e instanceof Error ? e.message : "Signup failed");
    }
  });
  document.getElementById("studio-auth")?.addEventListener("submit", async (e) => {
    e.preventDefault();
    const fd = new FormData(e.target as HTMLFormElement);
    try {
      await login(String(fd.get("username")), String(fd.get("password")));
      if (currentIsAdmin()) redirectToAdmin();
      else showMoved();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Login failed");
    }
  });
}

showMoved();
