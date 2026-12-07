import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import process from "node:process";
import { setTimeout as delay } from "node:timers/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const frontendDirectory = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const repositoryDirectory = resolve(frontendDirectory, "..");
const apiDirectory = resolve(repositoryDirectory, "backend", "LaundryGo.Api");
const apiProject = resolve(apiDirectory, "LaundryGo.Api.csproj");
const apiAssembly = resolve(apiDirectory, "bin", "Release", "net8.0", "LaundryGo.Api.dll");
const apiHealthUrl = "http://127.0.0.1:5148/api/health";
const viteUrl = "http://127.0.0.1:5173";
const viteCli = resolve(frontendDirectory, "node_modules", "vite", "bin", "vite.js");
const startupTimeoutMs = 120_000;

let apiProcess;
let viteProcess;
let isShuttingDown = false;
let exitCode = 0;
let apiSpawnError;

async function isApiHealthy() {
  try {
    const response = await fetch(apiHealthUrl, { signal: AbortSignal.timeout(2_000) });
    return response.ok;
  } catch {
    return false;
  }
}

async function isFrontendHealthy() {
  try {
    const response = await fetch(viteUrl, { signal: AbortSignal.timeout(2_000) });
    if (!response.ok) return false;
    const html = await response.text();
    return html.includes("<title>LaundryGo - Shop Management</title>") &&
      html.includes('src="/src/main.jsx"');
  } catch {
    return false;
  }
}

function finishIfStopped() {
  const children = [apiProcess, viteProcess].filter(Boolean);
  if (isShuttingDown && children.every((child) => child.exitCode !== null)) {
    process.exitCode = exitCode;
  }
}

function stopChildren(code) {
  if (code !== undefined) exitCode = code;
  isShuttingDown = true;
  for (const child of [viteProcess, apiProcess]) {
    if (child && child.exitCode === null) child.kill();
  }
  finishIfStopped();
}

function handleChildExit(name, code, signal) {
  if (!isShuttingDown) {
    if (name === "API") {
      console.error("The API stopped; the frontend will remain available.");
      return;
    }
    stopChildren(code ?? (signal ? 1 : 0));
  } else {
    finishIfStopped();
  }
}


async function waitForApi() {
  const deadline = Date.now() + startupTimeoutMs;
  while (Date.now() < deadline) {
    if (apiSpawnError) throw new Error(`Could not start the API: ${apiSpawnError.message}`);
    if (apiProcess.exitCode !== null) {
      throw new Error(`The API exited with code ${apiProcess.exitCode} before becoming healthy.`);
    }
    if (await isApiHealthy()) return;
    await delay(1_000);
  }
  throw new Error(
    `The API did not become healthy within ${startupTimeoutMs / 1_000} seconds. ` +
    "Check the API output, database connection, and port 5148."
  );
}

async function main() {
  if (await isApiHealthy()) {
    console.log("Using the already-running API at http://127.0.0.1:5148.");
  } else {
    const hasPrebuiltApi = existsSync(apiAssembly);
    console.log(hasPrebuiltApi
      ? "API not healthy; starting the existing .NET 8 build."
      : "API not healthy; building and starting the ASP.NET Core API.");
    apiProcess = spawn(
      "dotnet",
      hasPrebuiltApi
        ? [apiAssembly, "--urls", "http://127.0.0.1:5148"]
        : [
            "run",
            "--no-restore",
            "--no-launch-profile",
            "--project",
            apiProject,
            "--urls",
            "http://127.0.0.1:5148",
          ],
      {
        cwd: hasPrebuiltApi ? apiDirectory : repositoryDirectory,
        env: {
          ...process.env,
          ASPNETCORE_ENVIRONMENT: process.env.ASPNETCORE_ENVIRONMENT || "Development",
        },
        stdio: "inherit",
      }
    );
    apiProcess.on("error", (error) => {
      apiSpawnError = error;
    });
    apiProcess.on("exit", (code, signal) => handleChildExit("API", code, signal));
    // Vite starts below without waiting for SQL Server/API health.
  }

  if (isShuttingDown) return;
  if (apiProcess && apiProcess.exitCode === null) {
    void waitForApi()
      .then(() => console.log("API is healthy at http://127.0.0.1:5148."))
      .catch((error) => {
        console.error(error.message); console.error("Frontend remains available at http://localhost:5173/; API-backed features need SQL Server.");
      });
  }


  if (await isFrontendHealthy()) {
    console.log("Using the already-running frontend. Open http://localhost:5173/ (or http://127.0.0.1:5173/).");
    return;
  }

  console.log("Starting Vite; API startup is continuing in the background.");
  viteProcess = spawn(process.execPath, [viteCli, "--host", "0.0.0.0"], {
    cwd: frontendDirectory,
    stdio: "inherit",
  });
  viteProcess.on("error", (error) => {
    console.error(`Could not start Vite: ${error.message}`);
    stopChildren(1);
  });
  viteProcess.on("exit", (code, signal) => handleChildExit("Vite", code, signal));
}

process.on("SIGINT", () => stopChildren(130));
process.on("SIGTERM", () => stopChildren(143));

main().catch((error) => {
  console.error(error.message);
  stopChildren(1);
});
