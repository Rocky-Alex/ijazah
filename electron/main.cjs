const { app, BrowserWindow } = require("electron");
const path = require("path");
const fs = require("fs");
const http = require("http");
const net = require("net");
const { spawn } = require("child_process");

let mainWindow = null;
let serverProc = null;

function parseEnvFile(filePath) {
  const result = {};
  try {
    if (!fs.existsSync(filePath)) return result;
    const lines = fs.readFileSync(filePath, "utf8").split(/\r?\n/);
    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed || trimmed.startsWith("#")) continue;
      const eqIdx = trimmed.indexOf("=");
      if (eqIdx === -1) continue;
      const key = trimmed.slice(0, eqIdx).trim();
      let val = trimmed.slice(eqIdx + 1).trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      if (key) result[key] = val;
    }
  } catch {
    // ignore
  }
  return result;
}

function loadAppEnv() {
  const exeDir = path.dirname(app.getPath("exe"));
  const candidates = [
    path.join(app.getPath("userData"), ".env"),
    path.join(exeDir, ".env"),
    path.join(exeDir, "..", "..", ".env"),
    path.join(__dirname, "..", ".env"),
  ];
  let merged = {};
  for (const p of candidates) {
    merged = { ...merged, ...parseEnvFile(p) };
  }
  return merged;
}

function isUrlReachable(urlStr) {
  return new Promise((resolve) => {
    try {
      const req = http.get(urlStr, (res) => {
        res.resume();
        resolve(res.statusCode >= 200 && res.statusCode < 500);
      });
      req.setTimeout(1200, () => {
        req.destroy();
        resolve(false);
      });
      req.on("error", () => resolve(false));
    } catch {
      resolve(false);
    }
  });
}

function getFreePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.listen(0, "127.0.0.1", () => {
      const addr = srv.address();
      const port = typeof addr === "object" && addr ? addr.port : 3131;
      srv.close(() => resolve(port));
    });
    srv.on("error", reject);
  });
}

async function waitForServer(urlStr, timeoutMs = 20000) {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    if (await isUrlReachable(urlStr)) return true;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

function findStandaloneDir() {
  const packagedPath = path.join(process.resourcesPath, "standalone");
  if (fs.existsSync(path.join(packagedPath, "server.js"))) {
    return packagedPath;
  }
  const devPath = path.join(__dirname, "..", ".next", "standalone");
  if (fs.existsSync(path.join(devPath, "server.js"))) {
    return devPath;
  }
  return null;
}

async function startLocalServerIfNeeded() {
  if (process.env.IJAZAH_APP_URL) {
    return process.env.IJAZAH_APP_URL;
  }

  if (await isUrlReachable("http://127.0.0.1:3000")) {
    return "http://127.0.0.1:3000";
  }

  const standaloneDir = findStandaloneDir();
  if (!standaloneDir) {
    return null;
  }

  const port = await getFreePort();
  const envVars = loadAppEnv();

  serverProc = spawn(process.execPath, [path.join(standaloneDir, "server.js")], {
    cwd: standaloneDir,
    env: {
      ...process.env,
      ...envVars,
      ELECTRON_RUN_AS_NODE: "1",
      PORT: String(port),
      HOSTNAME: "127.0.0.1",
      NODE_ENV: "production",
    },
    stdio: "ignore",
    windowsHide: true,
  });

  const url = `http://127.0.0.1:${port}`;
  const ready = await waitForServer(url);
  return ready ? url : null;
}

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
      nodeIntegration: false,
      contextIsolation: true,
    },
  });

  const targetUrl = await startLocalServerIfNeeded();
  if (targetUrl) {
    mainWindow.loadURL(targetUrl);
  } else {
    mainWindow.loadURL(
      "data:text/html;charset=utf-8," +
        encodeURIComponent(
          "<h2 style='font-family:sans-serif;padding:40px;color:#064e3b'>Ijazah server could not start. Please run npm run build first.</h2>"
        )
    );
  }
}

app.whenReady().then(createWindow);

app.on("before-quit", () => {
  if (serverProc && !serverProc.killed) {
    try {
      serverProc.kill();
    } catch {
      // ignore
    }
  }
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
