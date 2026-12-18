const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("widget", {
  onUsage: (cb) => ipcRenderer.on("usage:data", (_e, payload) => cb(payload)),
  refresh: () => ipcRenderer.invoke("usage:refresh"),
  resize: (height, width) => ipcRenderer.send("widget:resize", height, width),
  notify: (level) => ipcRenderer.send("widget:notify", level),
  hide: () => ipcRenderer.send("widget:hide"),
  quit: () => ipcRenderer.send("widget:quit"),
  authStart: () => ipcRenderer.invoke("auth:start"),
  authSubmit: (code) => ipcRenderer.invoke("auth:submit", code),
});
