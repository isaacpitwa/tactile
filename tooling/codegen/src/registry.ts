// Builds the static registry from components/<category>/<slug>/component.yaml and the generated token files.
// Usage: tsx tooling/codegen/src/registry.ts [--check]
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { parse } from "yaml";
import type { Platform, PlatformBuild, RegistryIndex, RegistryItem } from "../../cli/src/registry.ts";
import { COMPONENTS_DIR, GENERATED_DIR, REGISTRY_DIR, ROOT } from "./paths.ts";
import { loadTokens, OUTPUTS } from "./tokens.ts";

type Spec = {
  name: string;
  slug: string;
  category: string;
  version: string;
  description: string;
  tags?: string[];
  registryDependencies?: string[];
  props?: RegistryItem["props"];
  events?: RegistryItem["events"];
  platforms: Partial<Record<Platform, { file: string; version: string; dependencies?: string[]; optionalDependencies?: string[] }>>;
};

export type ComponentSource = { dir: string; spec: Spec };

export function findComponents(): ComponentSource[] {
  const found: ComponentSource[] = [];
  for (const category of readdirSync(COMPONENTS_DIR, { withFileTypes: true })) {
    if (!category.isDirectory()) continue;
    for (const component of readdirSync(join(COMPONENTS_DIR, category.name), { withFileTypes: true })) {
      const dir = join(COMPONENTS_DIR, category.name, component.name);
      const specPath = join(dir, "component.yaml");
      if (!component.isDirectory() || !existsSync(specPath)) continue;
      const spec = parse(readFileSync(specPath, "utf8")) as Spec;
      if (spec.slug !== component.name) throw new Error(`${specPath}: slug "${spec.slug}" must match its folder name`);
      if (spec.category !== category.name) throw new Error(`${specPath}: category "${spec.category}" must match its folder`);
      found.push({ dir, spec });
    }
  }
  return found.sort((a, b) => a.spec.slug.localeCompare(b.spec.slug));
}

function buildItem({ dir, spec }: ComponentSource): RegistryItem {
  const platforms: Partial<Record<Platform, PlatformBuild>> = {};
  for (const [platform, p] of Object.entries(spec.platforms) as [Platform, NonNullable<Spec["platforms"][Platform]>][]) {
    const source = join(dir, p.file);
    if (!existsSync(source)) throw new Error(`${spec.slug}: ${platform} file ${p.file} is missing`);
    platforms[platform] = {
      version: p.version,
      dependencies: p.dependencies ?? [],
      optionalDependencies: p.optionalDependencies ?? [],
      files: [{ path: `${spec.category}/${p.file}`, content: readFileSync(source, "utf8") }],
    };
  }
  return {
    name: spec.name,
    slug: spec.slug,
    version: spec.version,
    category: spec.category,
    description: spec.description.trim(),
    tags: spec.tags ?? [],
    registryDependencies: spec.registryDependencies ?? [],
    props: spec.props ?? {},
    events: spec.events ?? {},
    platforms,
  };
}

function buildTokensItem(): RegistryItem {
  const version = loadTokens().version;
  const platforms: Partial<Record<Platform, PlatformBuild>> = {};
  for (const [platform, file] of Object.entries(OUTPUTS) as [Platform, string][]) {
    platforms[platform] = {
      version,
      dependencies: [],
      optionalDependencies: platform === "rn" ? ["expo-haptics"] : [],
      files: [{ path: file, content: readFileSync(join(GENERATED_DIR, file), "utf8") }],
    };
  }
  return {
    name: "Tokens", slug: "tokens", version, category: "foundation",
    description: "Motion, color, shape, type and haptics shared by every component.",
    tags: [], registryDependencies: [], props: {}, events: {}, platforms,
  };
}

export function buildRegistry(): Map<string, string> {
  const files = new Map<string, string>();
  const items = findComponents().map(buildItem);
  const tokens = buildTokensItem();
  const index: RegistryIndex = {
    version: "0.1.0",
    tokensVersion: tokens.version,
    items: items.map((i) => ({
      name: i.name, slug: i.slug, category: i.category, version: i.version, description: i.description,
      platforms: Object.keys(i.platforms) as Platform[],
    })),
  };
  const json = (v: unknown) => JSON.stringify(v, null, 2) + "\n";
  files.set("index.json", json(index));
  files.set("tokens.json", json(tokens));
  for (const item of items) files.set(`${item.slug}.json`, json(item));
  return files;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const files = buildRegistry();
  if (process.argv.includes("--check")) {
    const stale = [...files].filter(([name, content]) => {
      const path = join(REGISTRY_DIR, name);
      return !existsSync(path) || readFileSync(path, "utf8") !== content;
    });
    const extra = existsSync(REGISTRY_DIR) ? readdirSync(REGISTRY_DIR).filter((f) => f.endsWith(".json") && !files.has(f)) : [];
    for (const [name] of stale) console.error(`stale: registry/${name}`);
    for (const name of extra) console.error(`no longer built: registry/${name}`);
    if (stale.length || extra.length) {
      console.error("The registry is out of date. Run `npm run registry` and commit the result.");
      process.exit(1);
    }
  } else {
    if (existsSync(REGISTRY_DIR)) rmSync(REGISTRY_DIR, { recursive: true });
    mkdirSync(REGISTRY_DIR, { recursive: true });
    for (const [name, content] of files) writeFileSync(join(REGISTRY_DIR, name), content);
    console.log(`wrote ${files.size} files to ${REGISTRY_DIR.replace(ROOT + "/", "")}/`);
  }
}
