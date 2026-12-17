const { app, BrowserWindow, ipcMain } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");

const CONFIG_PATH = path.join(app.getPath("userData"), "ijazah-desktop-config.json");

function readConfig() {
  try {
    if (fs.existsSync(CONFIG_PATH)) {
      return JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
    }
  } catch {
    // ignore
  }
  return { serverUrl: process.env.IJAZAH_APP_URL || "http://localhost:3000" };
}

function writeConfig(cfg) {
  try {
    fs.writeFileSync(CONFIG_PATH, JSON.stringify(cfg, null, 2), "utf8");
  } catch {
    // ignore
  }
}

function isUrlReachable(urlStr) {
  return new Promise((resolve) => {
    try {
      const req = http.get(urlStr, (res) => {
        res.resume();
        resolve(res.statusCode >= 200 && res.statusCode < 500);
      });
      req.setTimeout(1500, () => {
        req.destroy();
        resolve(false);
      });
      req.on("error", () => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

function getFallbackHtml(currentUrl) {
  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Ijazah Desktop v1</title>
  <style>
    body { font-family: system-ui, -apple-system, sans-serif; background: #faf8f3; color: #14221d; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; }
    .card { width: 420px; background: #fff; border: 1px solid #e5e0d4; border-radius: 20px; padding: 28px; box-shadow: 0 12px 32px rgba(6,78,59,0.1); text-align: center; }
    h1 { color: #064e3b; margin: 0 0 8px; font-size: 22px; }
    p { font-size: 13px; color: #475569; line-height: 1.5; }
    input { width: 100%; box-sizing: border-box; padding: 10px 12px; border: 1px solid #cbd5e1; border-radius: 10px; font-size: 13px; margin: 12px 0; }
    button { width: 100%; padding: 11px; border: none; border-radius: 10px; background: #064e3b; color: #fff; font-weight: 600; font-size: 14px; cursor: pointer; }
    button:hover { background: #047857; }
  </style>
</head>
<body>
  <div class="card">
    <h1>Ijazah Desktop (v1)</h1>
    <p>Start the Ijazah server (<code>npm run dev</code>) or enter your live Ijazah website URL below:</p>
    <input id="url" type="url" value="${currentUrl}" placeholder="https://your-ijazah-url.com" />
    <button onclick="connect()">Connect &amp; Open Ijazah</button>
    <script>
      const { ipcRenderer } = require("electron");
      function connect() {
        const val = document.getElementById("url").value.trim();
        if (val) ipcRenderer.send("set-server-url", val);
      }
    </script>
  </div>
</body>
</html>`;
}

let mainWindow = null;

async function createWindow() {
  const iconPath = path.join(__dirname, "..", "public", "icons", "icon 256xp.ico");
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 820,
    minWidth: 390,
    minHeight: 650,
    title: "Ijazah",
    icon: fs.existsSync(iconPath) ? iconPath : undefined,
    autoHideMenuBar: true,
    webPreferences: {
      nodeIntegration: true,
      contextIsolation: false,
    },
  });

  const cfg = readConfig();
  const targetUrl = cfg.serverUrl || "http://localhost:3000";

  if (targetUrl.startsWith("https://") || (await isUrlReachable(targetUrl))) {
    mainWindow.loadURL(targetUrl);
  } else {
    mainWindow.loadURL(
      "data:text/html;charset=utf-8," + encodeURIComponent(getFallbackHtml(targetUrl))
    );
  }
}

ipcMain.on("set-server-url", (_event, newUrl) => {
  writeConfig({ serverUrl: newUrl });
  if (mainWindow) {
    mainWindow.loadURL(newUrl);
  }
});

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
