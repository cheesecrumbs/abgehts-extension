import { build } from "esbuild";
import { cp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { dirname } from "node:path";
import { TARGETS, mergeManifest } from "./scripts/targets.mjs";

const SRC = "src/extension";
const SEMVER = /^\d+\.\d+\.\d+$/;
const DIST = "dist";

const ENTRY_POINTS = {
  content: `${SRC}/content.js`,
  background: `${SRC}/background.js`,
  "options/options": `${SRC}/options/options.js`
};

const STATIC_FILES = [
  "options/options.html",
  "options/options.css",
  "icons"
];

/**
 * @param {string} file path relative to SRC
 * @returns {Promise<Record<string, unknown>>}
 */
async function readJson(file) {
  return JSON.parse(await readFile(`${SRC}/${file}`, "utf8"));
}

/**
 * @param {string} esbuildTarget
 * @param {string} outdir
 */
async function bundleScripts(esbuildTarget, outdir) {
  await build({
    entryPoints: ENTRY_POINTS,
    outdir,
    bundle: true,
    format: "iife",
    target: [esbuildTarget],
    minify: true,
    legalComments: "none"
  });
}

/**
 * @param {string} overlayFile
 * @param {string} outdir
 */
async function writeManifest(overlayFile, outdir) {
  const [base, overlay] = await Promise.all([readJson("manifest.json"), readJson(overlayFile)]);
  const manifest = mergeManifest(base, overlay);
  const { EXTENSION_VERSION } = process.env;
  if (EXTENSION_VERSION) manifest.version = EXTENSION_VERSION;
  await writeFile(`${outdir}/manifest.json`, `${JSON.stringify(manifest, null, 2)}\n`);
}

/** @param {string} outdir */
async function copyStaticFiles(outdir) {
  await Promise.all(
    STATIC_FILES.map(async (file) => {
      // Create the parent folder first (e.g. dist/<target>/options/).
      await mkdir(dirname(`${outdir}/${file}`), { recursive: true });
      await cp(`${SRC}/${file}`, `${outdir}/${file}`, { force: true, recursive: true });
    })
  );
}

/** @param {string} name a key of TARGETS */
async function buildTarget(name) {
  const { esbuildTarget, overlay } = TARGETS[name];
  const outdir = `${DIST}/${name}`;
  await rm(outdir, { recursive: true, force: true });
  await mkdir(outdir, { recursive: true });
  await bundleScripts(esbuildTarget, outdir);
  await Promise.all([writeManifest(overlay, outdir), copyStaticFiles(outdir)]);
  console.log(`Built ${name} extension into ${outdir}/`);
}

/**
 * @param {string | undefined} requested
 * @returns {string[]}
 */
function resolveTargets(requested) {
  if (requested === undefined) return Object.keys(TARGETS);
  if (Object.hasOwn(TARGETS, requested)) return [requested];
  console.error(`Unknown target "${requested}". Valid targets: ${Object.keys(TARGETS).join(", ")}`);
  process.exit(1);
}

const { EXTENSION_VERSION } = process.env;
if (EXTENSION_VERSION && !SEMVER.test(EXTENSION_VERSION)) {
  console.error(`EXTENSION_VERSION must look like 1.2.3, got "${EXTENSION_VERSION}"`);
  process.exit(1);
}

await Promise.all(resolveTargets(process.argv[2]).map(buildTarget));
