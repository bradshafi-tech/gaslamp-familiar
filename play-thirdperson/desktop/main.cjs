/**
 * Gaslamp desktop shell — login, pick Orbs 1 or Orbs 2, then live Pages / local Vite.
 * Run: npm start | npm run start:local | npm run dist
 */
const { app, BrowserWindow, session, ipcMain, Menu, shell, dialog } = require("electron");
const path = require("path");
const fs = require("fs");
const auth = require("./auth-api.cjs");

const ORBS2_LIVE = "https://rock-tempest.pages.dev/play";
const ORBS2_LOCAL = "http://localhost:5174/play.html";
const ORBS1_LIVE = "https://gaslampandtheorbs.co.uk/";
const ORBS1_LOCAL = "http://localhost:5173/";
const useLocal = process.argv.includes("--local");

let mainWindow = null;
let sessionData = { token: null, username: null, lastGame: "orbs2" };

function sessionPath() {
  return path.join(app.getPath("userData"), "gaslamp2-session.json");
}

function prefsPath() {
  return path.join(app.getPath("userData"), "gaslamp-prefs.json");
}

function loadPrefs() {
  try {
    const data = JSON.parse(fs.readFileSync(prefsPath(), "utf8"));
    if (data?.lastGame === "orbs1" || data?.lastGame === "orbs2") {
      sessionData.lastGame = data.lastGame;
    }
  } catch {
    /* defaults */
  }
}

function savePrefs() {
  try {
    fs.writeFileSync(
      prefsPath(),
      JSON.stringify({ lastGame: sessionData.lastGame === "orbs1" ? "orbs1" : "orbs2" }, null, 2),
      "utf8"
    );
  } catch {
    /* ignore */
  }
}

function loadSession() {
  loadPrefs();
  try {
    const raw = fs.readFileSync(sessionPath(), "utf8");
    const data = JSON.parse(raw);
    if (data?.token && data?.username) {
      sessionData.token = String(data.token);
      sessionData.username = String(data.username);
      if (data.lastGame === "orbs1" || data.lastGame === "orbs2") {
        sessionData.lastGame = data.lastGame;
      }
    }
  } catch {
    sessionData.token = null;
    sessionData.username = null;
  }
}

function saveSession() {
  try {
    fs.writeFileSync(
      sessionPath(),
      JSON.stringify(
        {
          token: sessionData.token,
          username: sessionData.username,
          lastGame: sessionData.lastGame,
        },
        null,
        2
      ),
      "utf8"
    );
  } catch (err) {
    console.error("session save failed", err);
  }
  savePrefs();
}

function clearSession() {
  sessionData.token = null;
  sessionData.username = null;
  try {
    fs.unlinkSync(sessionPath());
  } catch {
    /* ignore */
  }
  savePrefs();
}

function loginHtml() {
  return path.join(__dirname, "login.html");
}

function pickHtml() {
  return path.join(__dirname, "pick.html");
}

function gameUrl(game) {
  if (game === "orbs1") return useLocal ? ORBS1_LOCAL : ORBS1_LIVE;
  return useLocal ? ORBS2_LOCAL : ORBS2_LIVE;
}

function gameLabel(game) {
  return game === "orbs1" ? "Orbs 1" : "Orbs 2";
}

function setTitle(game) {
  if (!mainWindow) return;
  const who = sessionData.username ? ` — ${sessionData.username}` : "";
  const g = game || sessionData.lastGame || "orbs2";
  mainWindow.setTitle(`Gaslamp & the Orbs · ${gameLabel(g)}${who}`);
}

async function importWeaponPosesFromFile() {
  if (!mainWindow) return;
  const picked = await dialog.showOpenDialog(mainWindow, {
    title: "Import weapon poses JSON",
    filters: [{ name: "JSON", extensions: ["json"] }],
    properties: ["openFile"],
  });
  if (picked.canceled || !picked.filePaths[0]) return;
  let raw;
  try {
    raw = fs.readFileSync(picked.filePaths[0], "utf8");
  } catch (err) {
    dialog.showErrorBox("Import failed", String(err));
    return;
  }
  let parsed;
  try {
    parsed = JSON.parse(raw);
  } catch {
    dialog.showErrorBox("Import failed", "That file is not valid JSON.");
    return;
  }
  const poses =
    parsed && typeof parsed === "object" && parsed.poses && typeof parsed.poses === "object"
      ? parsed.poses
      : parsed;
  if (!poses || typeof poses !== "object") {
    dialog.showErrorBox("Import failed", 'Expected {"poses":{...}} from F9 Export.');
    return;
  }
  const key = "rock-tempest-weapon-poses";
  const js = `
    (function(){
      try {
        var incoming = ${JSON.stringify(poses)};
        var key = ${JSON.stringify(key)};
        var cur = {};
        try { cur = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) {}
        for (var id in incoming) {
          if (incoming[id] && incoming[id].pos && incoming[id].rot) cur[id] = incoming[id];
        }
        localStorage.setItem(key, JSON.stringify(cur));
        return Object.keys(incoming).length;
      } catch (e) { return -1; }
    })()
  `;
  try {
    const url = mainWindow.webContents.getURL();
    if (!url.includes("rock-tempest") && !url.includes("5174")) {
      await mainWindow.loadURL(gameUrl("orbs2"));
      await new Promise((r) => mainWindow.webContents.once("did-finish-load", r));
    }
    const n = await mainWindow.webContents.executeJavaScript(js);
    if (n < 0) {
      dialog.showErrorBox("Import failed", "Could not write poses into the game.");
      return;
    }
    try {
      fs.writeFileSync(path.join(app.getPath("userData"), "weapon-poses.json"), JSON.stringify({ poses }, null, 2));
    } catch {
      /* ignore */
    }
    dialog.showMessageBox(mainWindow, {
      type: "info",
      title: "Poses imported",
      message: `Imported ${n} weapon pose(s). Reloading so grips apply.`,
    });
    mainWindow.webContents.reload();
  } catch (err) {
    dialog.showErrorBox("Import failed", String(err));
  }
}

let posesInjectPass = 0;

async function injectSavedPosesIfAny() {
  if (!mainWindow) return;
  const file = path.join(app.getPath("userData"), "weapon-poses.json");
  if (!fs.existsSync(file)) return;
  let poses;
  try {
    const data = JSON.parse(fs.readFileSync(file, "utf8"));
    poses = data.poses && typeof data.poses === "object" ? data.poses : data;
  } catch {
    return;
  }
  if (!poses || typeof poses !== "object") return;
  const js = `
    (function(){
      try {
        var incoming = ${JSON.stringify(poses)};
        var key = "rock-tempest-weapon-poses";
        var cur = {};
        try { cur = JSON.parse(localStorage.getItem(key) || "{}") || {}; } catch (e) {}
        var n = 0;
        for (var id in incoming) {
          if (incoming[id] && incoming[id].pos && incoming[id].rot) { cur[id] = incoming[id]; n++; }
        }
        localStorage.setItem(key, JSON.stringify(cur));
        return n;
      } catch (e) { return 0; }
    })()
  `;
  try {
    const n = await mainWindow.webContents.executeJavaScript(js);
    if (n > 0 && posesInjectPass < 1) {
      posesInjectPass += 1;
      mainWindow.webContents.reload();
    }
  } catch {
    /* ignore */
  }
}

function buildMenu() {
  const template = [
    {
      label: "Game",
      submenu: [
        {
          label: "Choose Orbs 1 or Orbs 2…",
          accelerator: "CmdOrCtrl+O",
          click: () => showPicker(),
        },
        {
          label: "Play Orbs 1",
          click: () => showGame("orbs1"),
        },
        {
          label: "Play Orbs 2",
          click: () => showGame("orbs2"),
        },
        { type: "separator" },
        {
          label: "Toggle Fullscreen",
          accelerator: "F11",
          click: () => {
            if (!mainWindow) return;
            mainWindow.setFullScreen(!mainWindow.isFullScreen());
          },
        },
        {
          label: "Import weapon poses…",
          click: () => void importWeaponPosesFromFile(),
        },
        {
          label: "Logout",
          click: async () => {
            if (sessionData.token) await auth.logout(sessionData.token);
            clearSession();
            showLogin();
          },
        },
        { type: "separator" },
        { role: "quit", label: "Quit" },
      ],
    },
    {
      label: "Help",
      submenu: [
        {
          label: "Open Orbs 2 in browser",
          click: () => shell.openExternal(ORBS2_LIVE),
        },
        {
          label: "Open Orbs 1 in browser",
          click: () => shell.openExternal(ORBS1_LIVE),
        },
        {
          label: "Recover poses (browser)",
          click: () => shell.openExternal("https://rock-tempest.pages.dev/recover-poses.html"),
        },
        {
          label: "Gaslamp account site",
          click: () => shell.openExternal("https://gaslampandtheorbs.co.uk/"),
        },
      ],
    },
  ];
  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
}

function showLogin() {
  if (!mainWindow) return;
  setTitle(sessionData.lastGame);
  mainWindow.loadFile(loginHtml());
}

function showPicker() {
  // Game choice lives on the login form; this jumps back there if logged out,
  // otherwise reloads the last / menu-selected game chooser via login + prefer.
  if (!mainWindow) return;
  if (!sessionData.token) {
    showLogin();
    return;
  }
  // Already signed in — show login card isn't right; open a lightweight chooser page
  setTitle(sessionData.lastGame);
  mainWindow.loadFile(pickHtml());
}

function showGame(game) {
  if (!mainWindow) return;
  const which = game === "orbs1" ? "orbs1" : "orbs2";
  sessionData.lastGame = which;
  saveSession();
  setTitle(which);
  posesInjectPass = 0;
  if (which === "orbs2") {
    mainWindow.webContents.once("did-finish-load", () => {
      void injectSavedPosesIfAny();
    });
  }
  mainWindow.loadURL(gameUrl(which));
}

async function tryResumeSession() {
  if (!sessionData.token) {
    showLogin();
    return;
  }
  const me = await auth.getMe(sessionData.token);
  if (!me?.user) {
    clearSession();
    showLogin();
    return;
  }
  sessionData.username = me.user.username || sessionData.username;
  saveSession();
  // Resume straight into last chosen game from the login menu preference
  showGame(sessionData.lastGame || "orbs2");
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1280,
    height: 720,
    backgroundColor: "#0c1016",
    autoHideMenuBar: true,
    show: false,
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      backgroundThrottling: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  mainWindow.webContents.setBackgroundThrottling(false);
  mainWindow.once("ready-to-show", () => {
    mainWindow.setFullScreen(true);
    mainWindow.show();
  });

  mainWindow.webContents.on("before-input-event", (event, input) => {
    if (input.type === "keyDown" && input.key === "F11") {
      mainWindow.setFullScreen(!mainWindow.isFullScreen());
      event.preventDefault();
    }
  });

  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  void tryResumeSession();
}

function registerIpc() {
  ipcMain.handle("auth:login", async (_e, { username, password, game }) => {
    try {
      const data = await auth.login(String(username || "").trim(), String(password || ""));
      const which = game === "orbs1" ? "orbs1" : game === "orbs2" ? "orbs2" : sessionData.lastGame || "orbs2";
      sessionData = {
        token: data.token,
        username: data.user?.username || String(username || "").trim(),
        lastGame: which,
      };
      saveSession();
      showGame(which);
      return { ok: true, username: sessionData.username, game: which };
    } catch (err) {
      return { ok: false, error: err.message || "Login failed" };
    }
  });

  ipcMain.handle("auth:signup", async (_e, { username, email, password, game }) => {
    try {
      const data = await auth.signup(
        String(username || "").trim(),
        String(email || "").trim(),
        String(password || "")
      );
      const which = game === "orbs1" ? "orbs1" : game === "orbs2" ? "orbs2" : sessionData.lastGame || "orbs2";
      sessionData = {
        token: data.token,
        username: data.user?.username || String(username || "").trim(),
        lastGame: which,
      };
      saveSession();
      showGame(which);
      return { ok: true, username: sessionData.username, game: which };
    } catch (err) {
      return { ok: false, error: err.message || "Could not create account" };
    }
  });

  ipcMain.handle("auth:logout", async () => {
    if (sessionData.token) await auth.logout(sessionData.token);
    clearSession();
    showLogin();
    return { ok: true };
  });

  ipcMain.handle("game:play", async (_e, { game }) => {
    if (!sessionData.token) {
      showLogin();
      return { ok: false, error: "Not signed in" };
    }
    showGame(game === "orbs1" ? "orbs1" : "orbs2");
    return { ok: true, game: sessionData.lastGame };
  });

  ipcMain.handle("game:prefer", async (_e, { game }) => {
    sessionData.lastGame = game === "orbs1" ? "orbs1" : "orbs2";
    savePrefs();
    setTitle(sessionData.lastGame);
    return { ok: true, game: sessionData.lastGame };
  });

  ipcMain.handle("game:session", async () => ({
    username: sessionData.username,
    lastGame: sessionData.lastGame,
    signedIn: !!sessionData.token,
  }));
}

app.whenReady().then(() => {
  app.commandLine.appendSwitch("enable-features", "SharedArrayBuffer");
  loadSession();
  registerIpc();
  buildMenu();
  createWindow();
  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

void session;
