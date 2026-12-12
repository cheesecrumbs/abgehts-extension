/**
 * Prints the version the next release should get.
 *
 * Major and minor come from src/extension/manifest.json and are bumped by hand.
 * The patch is automatic: if the manifest version is not tagged yet it is used
 * as is, otherwise the release gets the highest tagged patch of that
 * major.minor plus one.
 */
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const SEMVER = /^(\d+)\.(\d+)\.(\d+)$/;

/**
 * @param {string} manifestVersion e.g. "1.3.0"
 * @param {string[]} tags git tags, e.g. ["v1.3.0", "v1.3.1"]
 * @returns {string}
 */
export function nextVersion(manifestVersion, tags) {
  const match = SEMVER.exec(manifestVersion);
  if (!match) throw new Error(`Manifest version "${manifestVersion}" is not major.minor.patch`);
  const [, major, minor] = match;

  const tagged = new Set(tags);
  if (!tagged.has(`v${manifestVersion}`)) return manifestVersion;

  const highestPatch = Math.max(
    ...tags
      .map((tag) => SEMVER.exec(tag.replace(/^v/, "")))
      .filter((m) => m !== null && m[1] === major && m[2] === minor)
      .map((m) => Number(m[3]))
  );
  return `${major}.${minor}.${highestPatch + 1}`;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const manifest = JSON.parse(readFileSync("src/extension/manifest.json", "utf8"));
  const tags = execFileSync("git", ["tag", "--list", "v*"], { encoding: "utf8" }).split("\n").filter(Boolean);
  console.log(nextVersion(manifest.version, tags));
}
