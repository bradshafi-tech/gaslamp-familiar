const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("gaslampDesktop", {
  login: (username, password, game) =>
    ipcRenderer.invoke("auth:login", { username, password, game }),
  signup: (username, email, password, game) =>
    ipcRenderer.invoke("auth:signup", { username, email, password, game }),
  logout: () => ipcRenderer.invoke("auth:logout"),
  playGame: (game) => ipcRenderer.invoke("game:play", { game }),
  setPreferredGame: (game) => ipcRenderer.invoke("game:prefer", { game }),
  getSession: () => ipcRenderer.invoke("game:session"),
});
