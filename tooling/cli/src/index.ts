#!/usr/bin/env node
// tactile: copy Tactile components into a Compose, React Native or Flutter project.
//   tactile init [--platform compose|rn|flutter] [--dir <folder>] [--package <com.example.app>] [--registry <url|path>]
//   tactile add <slug...> [--overwrite]
//   tactile list
import { existsSync } from "node:fs";
import { readdir, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { parseArgs } from "node:util";
import { install, type ProjectConfig } from "./install.ts";
import { DEFAULT_REGISTRY, fetchIndex, PLATFORMS, type Platform } from "./registry.ts";

const CONFIG = "tactile.json";

type Detected = { platform: Platform; dir: string; package?: string };

async function findAndroidNamespace(root: string): Promise<string | undefined> {
  for (const file of ["app/build.gradle.kts", "app/build.gradle"]) {
    const path = join(root, file);
    if (!existsSync(path)) continue;
    const match = (await readFile(path, "utf8")).match(/namespace\s*=?\s*["']([\w.]+)["']/);
    if (match) return match[1];
  }
  return undefined;
}

export async function detect(root: string): Promise<Detected | undefined> {
  if (existsSync(join(root, "pubspec.yaml"))) return { platform: "flutter", dir: "lib/tactile" };
  const pkgPath = join(root, "package.json");
  if (existsSync(pkgPath)) {
    const pkg = JSON.parse(await readFile(pkgPath, "utf8"));
    if (pkg.dependencies?.["react-native"] || pkg.peerDependencies?.["react-native"]) {
      return { platform: "rn", dir: existsSync(join(root, "src")) ? "src/tactile" : "tactile" };
    }
  }
  const gradle = (await readdir(root)).some((f) => /^settings\.gradle(\.kts)?$/.test(f));
  if (gradle) {
    const pkg = await findAndroidNamespace(root);
    const lang = existsSync(join(root, "app/src/main/kotlin")) ? "kotlin" : "java";
    const pkgPath = pkg ? pkg.replaceAll(".", "/") + "/" : "";
    return { platform: "compose", dir: `app/src/main/${lang}/${pkgPath}tactile`, package: pkg };
  }
  return undefined;
}

async function readConfig(root: string): Promise<ProjectConfig> {
  const path = join(root, CONFIG);
  if (!existsSync(path)) throw new Error(`No ${CONFIG} here. Run \`tactile init\` first.`);
  return JSON.parse(await readFile(path, "utf8"));
}

const writeConfig = (root: string, config: ProjectConfig) =>
  writeFile(join(root, CONFIG), JSON.stringify(config, null, 2) + "\n");

async function init(root: string, values: Record<string, string | boolean | undefined>) {
  const detected = await detect(root);
  const platform = (values.platform as Platform | undefined) ?? detected?.platform;
  if (!platform || !PLATFORMS.includes(platform)) {
    throw new Error("Could not tell the project type. Pass --platform compose, rn or flutter.");
  }
  const config: ProjectConfig = {
    platform,
    dir: (values.dir as string | undefined) ?? (detected?.platform === platform ? detected.dir : platform === "flutter" ? "lib/tactile" : "tactile"),
    package: (values.package as string | undefined) ?? (platform === "compose" ? detected?.package : undefined),
    registry: (values.registry as string | undefined) ?? DEFAULT_REGISTRY,
    installed: {},
  };
  if (platform === "compose" && !config.package) {
    throw new Error("Could not find the app's namespace. Pass --package com.example.app.");
  }
  await writeConfig(root, config);
  console.log(`Wrote ${CONFIG}: ${platform}, components go to ${config.dir}`);
}

async function add(root: string, slugs: string[], overwrite: boolean) {
  if (!slugs.length) throw new Error("Name at least one component, for example `tactile add hold-button`.");
  const config = await readConfig(root);
  const result = await install(root, config, slugs, { overwrite });
  await writeConfig(root, config);
  for (const file of result.written) console.log(`  + ${file}`);
  for (const file of result.skipped) console.log(`  = ${file} (exists; --overwrite to replace)`);
  if (result.missingDependencies.length) {
    console.log(`\nInstall the dependencies these components use:\n  npm install ${result.missingDependencies.join(" ")}`);
  }
}

async function list(root: string) {
  const registry = existsSync(join(root, CONFIG)) ? (await readConfig(root)).registry : DEFAULT_REGISTRY;
  const index = await fetchIndex(registry);
  for (const item of index.items) {
    console.log(`${item.slug.padEnd(22)} ${item.category.padEnd(12)} ${item.platforms.join(", ").padEnd(22)} ${item.description}`);
  }
}

export async function main(argv: string[]) {
  const { values, positionals } = parseArgs({
    args: argv,
    allowPositionals: true,
    options: {
      platform: { type: "string" },
      dir: { type: "string" },
      package: { type: "string" },
      registry: { type: "string" },
      overwrite: { type: "boolean", default: false },
      cwd: { type: "string" },
      help: { type: "boolean", short: "h" },
    },
  });
  const [command, ...rest] = positionals;
  const root = (values.cwd as string | undefined) ?? process.cwd();
  switch (command) {
    case "init":
      return init(root, values);
    case "add":
      return add(root, rest, values.overwrite as boolean);
    case "list":
      return list(root);
    default:
      console.log("Usage: tactile <init|add|list> [options]\n  tactile init\n  tactile add hold-button swipe-deck\n  tactile list");
      if (command && command !== "help") process.exitCode = 1;
  }
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith("/tactile")) {
  main(process.argv.slice(2)).catch((error: Error) => {
    console.error(`tactile: ${error.message}`);
    process.exit(1);
  });
}
