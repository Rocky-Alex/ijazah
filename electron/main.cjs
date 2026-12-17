const { app, BrowserWindow, shell } = require("electron");
const path = require("path");
const fs = require("fs");

const LIVE_URL = process.env.IJAZAH_APP_URL || "https://ijazah-eight.vercel.app/";

let mainWindow = null;

function createWindow() {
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

  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.loadURL(LIVE_URL);
}

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow();
});
