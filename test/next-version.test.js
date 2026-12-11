import { test } from "node:test";
import assert from "node:assert/strict";
import { nextVersion } from "../scripts/next-version.mjs";

test("uses the manifest version when there are no tags", () => {
  assert.equal(nextVersion("1.3.0", []), "1.3.0");
});

test("uses the manifest version when it is not tagged yet", () => {
  assert.equal(nextVersion("1.4.0", ["v1.3.0", "v1.3.1"]), "1.4.0");
});

test("bumps the patch when the manifest version is already tagged", () => {
  assert.equal(nextVersion("1.3.0", ["v1.3.0"]), "1.3.1");
});

test("bumps past the highest patch, compared numerically", () => {
  assert.equal(nextVersion("1.3.0", ["v1.3.9", "v1.3.0", "v1.3.10", "v1.3.2"]), "1.3.11");
});

test("ignores tags of other versions and non-version tags", () => {
  assert.equal(nextVersion("1.3.0", ["v1.3.0", "v1.4.5", "v2.3.7", "v1.3.x", "latest"]), "1.3.1");
});

test("rejects a manifest version that is not major.minor.patch", () => {
  assert.throws(() => nextVersion("1.3", []), /major\.minor\.patch/);
});
