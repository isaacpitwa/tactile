// Registry types and fetching. The registry is static JSON: <base>/index.json, <base>/<slug>.json, <base>/tokens.json.
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export const PLATFORMS = ["compose", "rn", "flutter"] as const;
export type Platform = (typeof PLATFORMS)[number];

export type RegistryFile = { path: string; content: string };

export type PlatformBuild = {
  version: string;
  dependencies: string[];
  optionalDependencies: string[];
  files: RegistryFile[];
};

export type RegistryItem = {
  name: string;
  slug: string;
  version: string;
  category: string;
  description: string;
  tags: string[];
  registryDependencies: string[];
  props: Record<string, { type: string; required?: boolean; default?: unknown; doc: string }>;
  events: Record<string, { args: string[]; required?: boolean; doc: string }>;
  platforms: Partial<Record<Platform, PlatformBuild>>;
};

export type RegistryIndex = {
  version: string;
  tokensVersion: string;
  items: { name: string; slug: string; category: string; version: string; description: string; platforms: Platform[] }[];
};

export const DEFAULT_REGISTRY = process.env.TACTILE_REGISTRY ?? "https://isaacpitwa.github.io/tactile/r";

async function load(base: string, file: string): Promise<unknown> {
  if (/^https?:\/\//.test(base)) {
    const res = await fetch(`${base.replace(/\/$/, "")}/${file}`);
    if (res.status === 404) throw new Error(`Not in the registry: ${file.replace(/\.json$/, "")}`);
    if (!res.ok) throw new Error(`Registry request failed (${res.status}) for ${file}`);
    return res.json();
  }
  try {
    return JSON.parse(await readFile(join(base, file), "utf8"));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") {
      throw new Error(`Not in the registry: ${file.replace(/\.json$/, "")}`);
    }
    throw error;
  }
}

export const fetchIndex = (base: string) => load(base, "index.json") as Promise<RegistryIndex>;
export const fetchItem = (base: string, slug: string) => load(base, `${slug}.json`) as Promise<RegistryItem>;
export const fetchTokens = (base: string) => load(base, "tokens.json") as Promise<RegistryItem>;
