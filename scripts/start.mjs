import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import { TARGETS } from "./targets.mjs";

const ROOT = fileURLToPath(new URL("..", import.meta.url));
const WEB_EXT = `${ROOT}node_modules/.bin/web-ext`;
const FIREFOX_BINARY = "/Applications/Firefox.app/Contents/MacOS/firefox";
const DEFAULT_START_URL = `file://${ROOT}test/test-page.html`;

/**
 * Reads the target name from the command line, or exits with usage help.
 * @returns {string}
 */
function parseTarget() {
  const target = process.argv[2];
  if (!Object.hasOwn(TARGETS, target ?? "")) {
    console.error(`Usage: node scripts/start.mjs <${Object.keys(TARGETS).join("|")}> [start-url]`);
    process.exit(1);
  }
  return target;
}

/**
 * Spawns a command with inherited stdio and resolves with its exit code.
 * SIGINT is forwarded so Ctrl+C shuts the child down cleanly.
 * @param {string} command
 * @param {string[]} args
 * @returns {Promise<number>}
 */
function run(command, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: ROOT, stdio: "inherit" });
    const forwardSigint = () => child.kill("SIGINT");
    process.on("SIGINT", forwardSigint);
    child.on("error", reject);
    child.on("exit", (code, signal) => {
      process.off("SIGINT", forwardSigint);
      resolve(code ?? (signal ? 1 : 0));
    });
  });
}

/**
 * Returns the browser-specific web-ext flags for a target. For Chrome,
 * web-ext finds the installed Chrome or Chromium itself (set CHROME_PATH
 * to pick another one).
 * @param {string} target
 * @returns {string[]}
 */
function browserArgs(target) {
  return target === "firefox" ? [`--firefox=${FIREFOX_BINARY}`] : [];
}

const target = parseTarget();
const buildCode = await run(process.execPath, ["build.mjs", target]);
if (buildCode !== 0) {
  process.exit(buildCode);
}

const webExtArgs = [
  "run",
  "-t", TARGETS[target].webExtTarget,
  "-s", `dist/${target}`,
  "--start-url", process.argv[3] ?? DEFAULT_START_URL,
  ...browserArgs(target)
];
process.exit(await run(WEB_EXT, webExtArgs));
