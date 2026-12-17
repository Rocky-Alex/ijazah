import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import { execFile } from "child_process";
import { promisify } from "util";

const execFileAsync = promisify(execFile);

function readPackageVersion(): { version: string; shortVersion: string } {
  try {
    const pkgRaw = fs.readFileSync(
      path.join(process.cwd(), "package.json"),
      "utf8"
    );
    const pkg = JSON.parse(pkgRaw);
    const version = String(pkg.version || "1.0.0");
    const major = version.split(".")[0] || "1";
    return { version, shortVersion: `v${major}` };
  } catch {
    return { version: "1.0.0", shortVersion: "v1" };
  }
}

async function runGit(args: string[]): Promise<{ ok: boolean; stdout: string; stderr: string }> {
  try {
    const { stdout, stderr } = await execFileAsync("git", args, {
      cwd: process.cwd(),
      timeout: 15000,
    });
    return { ok: true, stdout: stdout.trim(), stderr: stderr.trim() };
  } catch (err: unknown) {
    const e = err as { stdout?: string; stderr?: string; message?: string };
    return {
      ok: false,
      stdout: (e.stdout || "").trim(),
      stderr: (e.stderr || e.message || "Git command failed").trim(),
    };
  }
}

export async function GET() {
  const { version, shortVersion } = readPackageVersion();

  const headRes = await runGit(["rev-parse", "--short", "HEAD"]);
  const branchRes = await runGit(["rev-parse", "--abbrev-ref", "HEAD"]);
  const remoteRes = await runGit(["remote", "get-url", "origin"]);

  const commit = headRes.ok ? headRes.stdout : "unknown";
  const branch = branchRes.ok ? branchRes.stdout : "main";
  const remoteUrl = remoteRes.ok ? remoteRes.stdout : null;

  if (!remoteUrl) {
    return NextResponse.json({
      version,
      shortVersion,
      commit,
      branch,
      remoteUrl: null,
      status: "no_remote",
      behindCount: 0,
      message:
        "No GitHub remote ('origin') configured yet. Run: git remote add origin <your-github-repo-url>",
    });
  }

  const fetchRes = await runGit(["fetch", "origin", branch]);
  if (!fetchRes.ok) {
    return NextResponse.json({
      version,
      shortVersion,
      commit,
      branch,
      remoteUrl,
      status: "error",
      behindCount: 0,
      message: fetchRes.stderr || "Failed to fetch from GitHub.",
    });
  }

  const countRes = await runGit([
    "rev-list",
    `HEAD..origin/${branch}`,
    "--count",
  ]);
  const behindCount = countRes.ok ? Number(countRes.stdout) || 0 : 0;

  return NextResponse.json({
    version,
    shortVersion,
    commit,
    branch,
    remoteUrl,
    status: behindCount > 0 ? "update_available" : "up_to_date",
    behindCount,
    message:
      behindCount > 0
        ? `${behindCount} new commit(s) available on GitHub (${branch}).`
        : "You are on the latest version.",
  });
}

export async function POST() {
  const branchRes = await runGit(["rev-parse", "--abbrev-ref", "HEAD"]);
  const branch = branchRes.ok ? branchRes.stdout : "main";

  const remoteRes = await runGit(["remote", "get-url", "origin"]);
  if (!remoteRes.ok) {
    return NextResponse.json(
      {
        ok: false,
        error:
          "No GitHub remote ('origin') configured. Add your GitHub repo remote first.",
      },
      { status: 400 }
    );
  }

  const pullRes = await runGit(["pull", "--ff-only", "origin", branch]);
  if (!pullRes.ok) {
    return NextResponse.json(
      {
        ok: false,
        error: pullRes.stderr || "git pull failed.",
      },
      { status: 500 }
    );
  }

  const { version, shortVersion } = readPackageVersion();
  const headRes = await runGit(["rev-parse", "--short", "HEAD"]);

  return NextResponse.json({
    ok: true,
    version,
    shortVersion,
    commit: headRes.ok ? headRes.stdout : "unknown",
    output: pullRes.stdout || "Updated successfully.",
  });
}
