// Installs registry items into a project. Shared by `tactile add` and the monorepo's own `npm run sync`,
// so the platform packages are built through exactly the path users take.
import { existsSync } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fetchItem, fetchTokens, type Platform, type RegistryItem } from "./registry.ts";

export type ProjectConfig = {
  $schema?: string;
  platform: Platform;
  /** Folder that receives the components, relative to the project root. */
  dir: string;
  /** Compose only: the base package. Files land in `<package>.tactile`. */
  package?: string;
  registry: string;
  installed: Record<string, string>;
};

export type InstallResult = { written: string[]; skipped: string[]; missingDependencies: string[] };

/** Rewrites `package tactile…` and `import tactile.…` to live under the app's own package. */
export function rewriteKotlinPackage(source: string, basePackage: string | undefined): string {
  if (!basePackage) return source;
  return source.replace(/^(package|import) tactile(\.|$)/gm, `$1 ${basePackage}.tactile$2`);
}

function safeTarget(root: string, dir: string, path: string): string {
  const base = resolve(root, dir);
  const target = resolve(base, path);
  if (target !== base && !target.startsWith(base + sep)) {
    throw new Error(`Refusing to write outside ${dir}: ${path}`);
  }
  return target;
}

async function writeItem(
  root: string,
  config: ProjectConfig,
  item: RegistryItem,
  overwrite: boolean,
  result: InstallResult,
): Promise<void> {
  const build = item.platforms[config.platform];
  if (!build) throw new Error(`${item.name} is not available for ${config.platform} yet.`);
  for (const file of build.files) {
    const target = safeTarget(root, config.dir, file.path);
    const shown = relative(root, target);
    if (existsSync(target) && !overwrite) {
      result.skipped.push(shown);
      continue;
    }
    const content = config.platform === "compose" ? rewriteKotlinPackage(file.content, config.package) : file.content;
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
    result.written.push(shown);
  }
  config.installed[item.slug] = item.version;
}

async function declaredDependencies(root: string, platform: Platform): Promise<Set<string>> {
  if (platform !== "rn") return new Set();
  const pkgPath = join(root, "package.json");
  if (!existsSync(pkgPath)) return new Set();
  const pkg = JSON.parse(await readFile(pkgPath, "utf8"));
  return new Set([...Object.keys(pkg.dependencies ?? {}), ...Object.keys(pkg.devDependencies ?? {}), ...Object.keys(pkg.peerDependencies ?? {})]);
}

/** Installs the given slugs, their registry dependencies, and the token file they read from. */
export async function install(
  root: string,
  config: ProjectConfig,
  slugs: string[],
  options: { overwrite?: boolean } = {},
): Promise<InstallResult> {
  const result: InstallResult = { written: [], skipped: [], missingDependencies: [] };
  const overwrite = options.overwrite ?? false;

  const tokens = await fetchTokens(config.registry);
  const tokensStale = config.installed.tokens !== tokens.version;
  await writeItem(root, config, tokens, overwrite || tokensStale, result);

  const seen = new Set<string>();
  const queue = [...slugs];
  const items: RegistryItem[] = [];
  while (queue.length) {
    const slug = queue.shift()!;
    if (seen.has(slug)) continue;
    seen.add(slug);
    const item = await fetchItem(config.registry, slug);
    items.push(item);
    queue.push(...item.registryDependencies);
  }

  const declared = await declaredDependencies(root, config.platform);
  for (const item of items) {
    await writeItem(root, config, item, overwrite, result);
    for (const dep of item.platforms[config.platform]?.dependencies ?? []) {
      if (config.platform === "rn" && !declared.has(dep) && !result.missingDependencies.includes(dep)) {
        result.missingDependencies.push(dep);
      }
    }
  }
  return result;
}
