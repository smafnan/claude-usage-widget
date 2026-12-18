const {
  app,
  BrowserWindow,
  Tray,
  Notification,
  Menu,
  ipcMain,
  nativeImage,
  screen,
  shell,
} = require("electron");
const path = require("path");
const fs = require("fs");
const { fetchUsage } = require("./lib/usage");
const { beginLogin, completeLogin } = require("./lib/auth");

const { createPoller } = require("./lib/poll");
const WIDTH = 340;

let win = null;
let tray = null;
let pollTimer = null;
let lastPayload = null;

if (!app.requestSingleInstanceLock()) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (win) {
      win.show();
      win.focus();
    }
  });
}

// --- persisted widget state (position) --------------------------------------

const stateFile = () => path.join(app.getPath("userData"), "widget-state.json");

function loadState() {
  try {
    return JSON.parse(fs.readFileSync(stateFile(), "utf8"));
  } catch {
    return {};
  }
}

function saveState(patch) {
  try {
    fs.writeFileSync(stateFile(), JSON.stringify({ ...loadState(), ...patch }));
  } catch {}
}

function validPosition(x, y) {
  if (typeof x !== "number" || typeof y !== "number") return false;
  return screen.getAllDisplays().some((d) => {
    const b = d.workArea;
    return (
      x >= b.x - 50 &&
      x < b.x + b.width - 50 &&
      y >= b.y - 20 &&
      y < b.y + b.height - 50
    );
  });
}

// --- window -----------------------------------------------------------------

function createWindow() {
  const state = loadState();
  const opts = {
    width: WIDTH,
    icon: path.join(__dirname, "assets", "icon.png"),
    height: 220,
    frame: false,
    transparent: true,
    resizable: false,
    skipTaskbar: true,
    alwaysOnTop: true,
    hasShadow: false,
    fullscreenable: false,
    webPreferences: {
      preload: path.join(__dirname, "preload.js"),
      contextIsolation: true,
      backgroundThrottling: false,
      nodeIntegration: false,
    },
  };
  if (validPosition(state.x, state.y)) {
    opts.x = state.x;
    opts.y = state.y;
  }
  win = new BrowserWindow(opts);
  // 'screen-saver' level keeps it above normal always-on-top windows
  win.setAlwaysOnTop(true, "screen-saver");
  win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });
  win.loadFile(path.join(__dirname, "renderer", "index.html"));
  win.on("moved", () => {
    const [x, y] = win.getPosition();
    saveState({ x, y });
  });
  // dev aid: WIDGET_CAPTURE=<path> saves a PNG of the rendered widget
  if (process.env.WIDGET_CAPTURE) {
    setTimeout(async () => {
      try {
        const img = await win.webContents.capturePage();
        fs.writeFileSync(process.env.WIDGET_CAPTURE, img.toPNG());
        console.log("[capture] saved", process.env.WIDGET_CAPTURE);
      } catch (e) {
        console.log("[capture] failed:", e.message);
      }
    }, 4000);
  }
  win.webContents.on("did-finish-load", () => {
    if (lastPayload) win.webContents.send("usage:data", lastPayload);
  });
}

// --- polling ----------------------------------------------------------------

const poll = createPoller(fetchUsage, (payload, delay) => {
  lastPayload = payload;
  if (win && !win.isDestroyed()) win.webContents.send("usage:data", payload);
  updateTray(payload);
  clearTimeout(pollTimer);
  pollTimer = setTimeout(() => poll(), delay + 100);
});

ipcMain.on("widget:notify", (_event, level) => {
  if (![5, 10, 20, "reset"].includes(level) || !Notification.isSupported())
    return;
  const body =
    level === "reset"
      ? "Your Claude session has reset."
      : "Session allowance reached " + level + "% remaining.";
  new Notification({ title: "Claude usage", body }).show();
});

// --- tray -------------------------------------------------------------------

function trayIcon() {
  const p = path.join(__dirname, "assets", "tray.png");
  const img = nativeImage.createFromPath(p);
  return img.isEmpty() ? nativeImage.createEmpty() : img;
}

function updateTray(payload) {
  if (!tray) return;
  if (payload.ok) {
    const worst = worstLimit(payload.data);
    const text = worst ? `${Math.round(worst.percent)}%` : "–";
    tray.setToolTip(`Claude usage — worst limit at ${text}`);
    if (process.platform === "darwin") tray.setTitle(` ${text}`);
  } else {
    tray.setToolTip(`Claude usage — ${payload.message}`);
    if (process.platform === "darwin") tray.setTitle(" !");
  }
}

function worstLimit(data) {
  const limits = require("./renderer/logic")
    .normalize(data)
    .filter((l) => l.left !== null)
    .map((l) => ({ percent: 100 - l.left }));
  if (!limits.length) return null;
  return limits.reduce((a, b) => (b.percent > a.percent ? b : a));
}

function createTray() {
  tray = new Tray(trayIcon());
  const rebuild = () => {
    const menu = Menu.buildFromTemplate([
      {
        label: win && win.isVisible() ? "Hide widget" : "Show widget",
        click: () => {
          if (win.isVisible()) win.hide();
          else win.show();
          rebuild();
        },
      },
      { label: "Refresh now", click: () => poll() },
      { type: "separator" },
      {
        label: "Start at login",
        type: "checkbox",
        checked: app.getLoginItemSettings().openAtLogin,
        click: (item) =>
          app.setLoginItemSettings({ openAtLogin: item.checked }),
      },
      { type: "separator" },
      { label: "Quit", click: () => app.quit() },
    ]);
    tray.setContextMenu(menu);
  };
  rebuild();
  tray.on("click", () => {
    if (win.isVisible()) win.hide();
    else win.show();
  });
}

// --- IPC --------------------------------------------------------------------

ipcMain.handle("usage:refresh", () => poll());
ipcMain.handle("auth:start", () => {
  const url = beginLogin();
  shell.openExternal(url);
  return { ok: true };
});
ipcMain.handle("auth:submit", async (_e, pasted) => {
  try {
    await completeLogin(pasted);
    await poll(true);
    return { ok: true };
  } catch (e) {
    return { ok: false, message: e.message };
  }
});
ipcMain.on("widget:resize", (_e, height, width) => {
  if (win && Number.isFinite(height)) {
    const bounds = win.getBounds();
    const area = screen.getDisplayMatching(bounds).workArea;
    const w = width === 310 ? 310 : WIDTH;
    const h = Math.min(area.height, Math.max(40, Math.ceil(height)));
    const x = Math.max(area.x, Math.min(bounds.x, area.x + area.width - w));
    const y = Math.max(area.y, Math.min(bounds.y, area.y + area.height - h));
    win.setBounds({ x, y, width: w, height: h });
  }
});
ipcMain.on("widget:hide", () => win && win.hide());
ipcMain.on("widget:quit", () => app.quit());

// --- app lifecycle ----------------------------------------------------------

app.whenReady().then(() => {
  if (process.platform === "darwin" && app.dock) app.dock.hide(); // menu-bar-only widget
  if (process.platform === "win32")
    app.setAppUserModelId("dev.afnan.claude-usage-widget");
  createWindow();
  createTray();
  poll();
});

app.on("window-all-closed", () => {
  // keep running in the tray
});
