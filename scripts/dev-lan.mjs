import os from "os";
import { spawn } from "child_process";
import net from "net";

function getLanIp() {
  const nets = os.networkInterfaces();
  const candidates = [];

  for (const [name, list] of Object.entries(nets)) {
    if (!list) continue;
    for (const info of list) {
      if (info.family === "IPv4" && !info.internal) {
        const lower = name.toLowerCase();
        const isVirtual =
          lower.includes("virtual") ||
          lower.includes("vbox") ||
          lower.includes("vmware") ||
          lower.includes("wsl") ||
          lower.includes("hyper-v") ||
          lower.includes("docker");
        candidates.push({ address: info.address, isVirtual, name });
      }
    }
  }

  const preferred = candidates.find((c) => !c.isVirtual);
  return preferred?.address || candidates[0]?.address || "localhost";
}

function waitForPort(port, host = "127.0.0.1", timeoutMs = 30000) {
  const start = Date.now();
  return new Promise((resolve) => {
    const check = () => {
      const socket = new net.Socket();
      socket.setTimeout(500);
      socket.once("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.once("error", () => {
        socket.destroy();
        if (Date.now() - start > timeoutMs) {
          resolve(false);
        } else {
          setTimeout(check, 400);
        }
      });
      socket.once("timeout", () => {
        socket.destroy();
        setTimeout(check, 400);
      });
      socket.connect(port, host);
    };
    check();
  });
}

function openBrowser(url) {
  const platform = process.platform;
  if (platform === "win32") {
    spawn("cmd", ["/c", "start", "", url], {
      detached: true,
      stdio: "ignore",
    }).unref();
  } else if (platform === "darwin") {
    spawn("open", [url], { detached: true, stdio: "ignore" }).unref();
  } else {
    spawn("xdg-open", [url], { detached: true, stdio: "ignore" }).unref();
  }
}

const port = Number(process.env.PORT || 3000);
const lanIp = getLanIp();
const lanUrl = `http://${lanIp}:${port}`;

console.log(`\n[Ijazah] Detected LAN IP: ${lanIp}`);
console.log(`[Ijazah] Starting Next.js on 0.0.0.0:${port} (${lanUrl})...\n`);

const nextBin =
  process.platform === "win32" ? "npx.cmd" : "npx";

const child = spawn(
  nextBin,
  ["next", "dev", "-H", "0.0.0.0", "-p", String(port)],
  {
    stdio: "inherit",
    shell: process.platform === "win32",
  }
);

waitForPort(port).then((ready) => {
  if (ready) {
    console.log(`\n[Ijazah] Opening ${lanUrl} in your browser...\n`);
    openBrowser(lanUrl);
  }
});

process.on("SIGINT", () => {
  child.kill("SIGINT");
  process.exit(0);
});
process.on("SIGTERM", () => {
  child.kill("SIGTERM");
  process.exit(0);
});

child.on("exit", (code) => {
  process.exit(code ?? 0);
});
