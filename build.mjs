import { build } from "esbuild";
import { cp, rm } from "node:fs/promises";

const SRC = "src/extension";
const OUT = "dist";

const ENTRY_POINTS = {
  content: `${SRC}/content.js`,
  background: `${SRC}/background.js`,
  "options/options": `${SRC}/options/options.js`
};

const STATIC_FILES = ["manifest.json", "options/options.html", "options/options.css"];

async function bundleScripts() {
  await build({
    entryPoints: ENTRY_POINTS,
    outdir: OUT,
    bundle: true,
    format: "iife",
    target: ["firefox109"],
    minify: true,
    legalComments: "none"
  });
}

async function copyStaticFiles() {
  await Promise.all(
    STATIC_FILES.map((file) => cp(`${SRC}/${file}`, `${OUT}/${file}`, { force: true }))
  );
}

await rm(OUT, { recursive: true, force: true });
await bundleScripts();
await copyStaticFiles();
console.log(`Built extension into ${OUT}/`);
