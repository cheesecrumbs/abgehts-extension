import { build } from "esbuild";
import { cp, mkdir, rm } from "node:fs/promises";
import { dirname } from "node:path";

const SRC = "src/extension";
const OUT = "dist";

const ENTRY_POINTS = {
  content: `${SRC}/content.js`,
  background: `${SRC}/background.js`,
  "options/options": `${SRC}/options/options.js`
};

const STATIC_FILES = [
  "manifest.json",
  "options/options.html",
  "options/options.css",
  "icons/ab-emoji.svg",
  "icons/ab-plain.svg"
];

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
    STATIC_FILES.map(async (file) => {
      // Cre🅰️te the t🅰️rget f🅾️lder fℹ️rst (e.g. dist/icons/).
      await mkdir(dirname(`${OUT}/${file}`), { recursive: true });
      await cp(`${SRC}/${file}`, `${OUT}/${file}`, { force: true });
    })
  );
}

await rm(OUT, { recursive: true, force: true });
await bundleScripts();
await copyStaticFiles();
console.log(`Built extension into ${OUT}/`);
