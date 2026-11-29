import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, existsSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { test } from "node:test";
import { install, rewriteKotlinPackage, type ProjectConfig } from "./install.ts";

const registry = resolve(import.meta.dirname, "../../../registry");

test("moves Kotlin files under the app's package", () => {
  const src = "package tactile.controls\n\nimport tactile.TactileTokens\nimport tactilex.Other\n";
  assert.equal(
    rewriteKotlinPackage(src, "com.acme.app"),
    "package com.acme.app.tactile.controls\n\nimport com.acme.app.tactile.TactileTokens\nimport tactilex.Other\n",
  );
});

test("installs a component and its tokens into a Compose project", async () => {
  const root = mkdtempSync(join(tmpdir(), "tactile-"));
  const config: ProjectConfig = { platform: "compose", dir: "app/src/main/kotlin/com/acme/app/tactile", package: "com.acme.app", registry, installed: {} };
  const result = await install(root, config, ["hold-button"]);
  const file = join(root, config.dir, "controls/HoldButton.kt");
  assert.ok(existsSync(file));
  assert.ok(existsSync(join(root, config.dir, "TactileTokens.kt")));
  assert.match(readFileSync(file, "utf8"), /^package com\.acme\.app\.tactile\.controls$/m);
  assert.equal(result.written.length, 2);
  assert.ok(config.installed["hold-button"]);
});

test("reports React Native dependencies the app has not installed", async () => {
  const root = mkdtempSync(join(tmpdir(), "tactile-"));
  const config: ProjectConfig = { platform: "rn", dir: "src/tactile", registry, installed: {} };
  const result = await install(root, config, ["hold-button"]);
  assert.deepEqual(result.missingDependencies, ["react-native-reanimated", "react-native-worklets"]);
});

test("does not overwrite local edits unless asked", async () => {
  const root = mkdtempSync(join(tmpdir(), "tactile-"));
  const config: ProjectConfig = { platform: "flutter", dir: "lib/tactile", registry, installed: {} };
  await install(root, config, ["hold-button"]);
  const again = await install(root, config, ["hold-button"]);
  assert.equal(again.written.length, 0);
  assert.equal(again.skipped.length, 2);
});

test("refuses unknown components", async () => {
  const root = mkdtempSync(join(tmpdir(), "tactile-"));
  const config: ProjectConfig = { platform: "rn", dir: "src/tactile", registry, installed: {} };
  await assert.rejects(install(root, config, ["nope"]), /Not in the registry: nope/);
});
