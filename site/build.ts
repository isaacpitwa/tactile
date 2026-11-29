// Builds the docs website (GitHub Pages) from the registry, the component specs and docs/.
// Usage: npm run site            -> site/dist
// Env:   SITE_BASE (default "/tactile/"), PREVIEW_DIR (default apps/flutter-catalog/build/web)
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { dirname, join, relative } from "node:path";
import { marked } from "marked";
import type { Platform, RegistryIndex, RegistryItem } from "../tooling/cli/src/registry.ts";
import { findComponents } from "../tooling/codegen/src/registry.ts";
import { REGISTRY_DIR, ROOT } from "../tooling/codegen/src/paths.ts";

const BASE = (process.env.SITE_BASE ?? "/tactile/").replace(/\/?$/, "/");
const OUT = join(ROOT, "site/dist");
const PREVIEW_DIR = process.env.PREVIEW_DIR ?? join(ROOT, "apps/flutter-catalog/build/web");
const REPO = "https://github.com/isaacpitwa/tactile";
const ORIGIN = "https://isaacpitwa.github.io";

const PLATFORM_NAMES: Record<Platform, string> = { compose: "Compose", rn: "React Native", flutter: "Flutter" };
const LANG: Record<Platform, string> = { compose: "kotlin", rn: "tsx", flutter: "dart" };
const EXAMPLE_EXT: [RegExp, Platform][] = [[/\.kt$/, "compose"], [/\.tsx$/, "rn"], [/\.dart$/, "flutter"]];

const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const url = (path = "") => BASE + path.replace(/^\//, "");

function page(opts: { title: string; description: string; path: string; active?: string; body: string }) {
  const nav = [
    ["components/", "Components"],
    ["docs/", "Docs"],
    ["apps/", "Apps"],
  ]
    .map(([href, label]) => `<a href="${url(href)}"${opts.active === href ? ' aria-current="page"' : ""}>${label}</a>`)
    .join("");
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(opts.title)}</title>
<meta name="description" content="${esc(opts.description)}">
<link rel="canonical" href="${ORIGIN}${url(opts.path)}">
<meta property="og:title" content="${esc(opts.title)}">
<meta property="og:description" content="${esc(opts.description)}">
<link rel="stylesheet" href="${url("assets/site.css")}">
<link rel="icon" href="data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 16 16"><rect width="16" height="16" rx="5" fill="#3D5AFE"/></svg>')}">
</head>
<body>
<header class="site"><div class="wrap">
<a class="brand" href="${url()}"><span class="dot" aria-hidden="true"></span>Tactile</a>
<nav aria-label="Main">${nav}<a href="${REPO}">GitHub</a></nav>
</div></header>
<main>
${opts.body}
</main>
<footer class="site"><div class="wrap">
<span>Tactile · designed, animated components for Compose, React Native and Flutter</span>
<a href="${REPO}/releases">Releases</a>
<a href="${url("r/index.json")}">Registry</a>
<a href="${url("llms.txt")}">llms.txt</a>
</div></footer>
<script src="${url("assets/site.js")}" defer></script>
</body>
</html>
`;
}

function tabs(id: string, panels: Partial<Record<Platform, string>>) {
  const entries = Object.entries(panels) as [Platform, string][];
  const list = entries
    .map(([p], i) =>
      `<button role="tab" id="${id}-${p}-tab" data-platform="${p}" aria-controls="${id}-${p}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}">${PLATFORM_NAMES[p]}</button>`)
    .join("");
  const bodies = entries
    .map(([p, html], i) => `<div role="tabpanel" id="${id}-${p}" aria-labelledby="${id}-${p}-tab"${i === 0 ? "" : " hidden"}>${html}</div>`)
    .join("");
  return `<div class="tabs"><div role="tablist" aria-label="Platform">${list}</div>${bodies}</div>`;
}

/** Escapes text and turns `backticked` names into inline code. */
const inline = (s: string) => esc(s).replace(/`([^`]+)`/g, "<code>$1</code>");
const code = (source: string, lang: string) => `<pre><code class="language-${lang}">${esc(source.trimEnd())}</code></pre>`;

function stage(slug: string, caption: string) {
  return `<div class="stage">
<iframe src="${url(`preview/?embed=${slug}`)}" title="Live preview of ${esc(caption)}" loading="lazy"></iframe>
<div class="caption"><span>${esc(caption)} · live Flutter web build</span><a href="${url(`preview/?embed=${slug}`)}">Open</a></div>
</div>`;
}

function badges(item: { platforms: Platform[] }) {
  return item.platforms.map((p) => `<span class="pill">${PLATFORM_NAMES[p]}</span>`).join("");
}

function exampleSources(dir: string): Partial<Record<Platform, string>> {
  const examples = join(dir, "examples");
  const out: Partial<Record<Platform, string>> = {};
  if (!existsSync(examples)) return out;
  for (const file of readdirSync(examples)) {
    const platform = EXAMPLE_EXT.find(([re]) => re.test(file))?.[1];
    if (!platform) continue;
    // Drop the leading "Usage example" comment; the rest is the snippet people copy.
    out[platform] = readFileSync(join(examples, file), "utf8").replace(/^\/\/.*\n/, "").replace(/^package .*\n\n?/m, "");
  }
  return out;
}

function componentPage(item: RegistryItem, dir: string) {
  const platforms = Object.keys(item.platforms) as Platform[];
  const install = Object.fromEntries(
    platforms.map((p) => [
      p,
      code(`npx tactile add ${item.slug}`, "bash") +
        (p === "rn" && item.platforms.rn?.dependencies.length
          ? `<p class="muted">Needs ${item.platforms.rn.dependencies.map((d) => `<code>${d}</code>`).join(" and ")}${item.platforms.rn.optionalDependencies.length ? `; <code>${item.platforms.rn.optionalDependencies.join(", ")}</code> is optional` : ""}.</p>`
          : `<p class="muted">No dependencies beyond the ${p === "compose" ? "AndroidX Compose" : "Flutter"} SDK.</p>`),
    ]),
  ) as Partial<Record<Platform, string>>;
  const examples = exampleSources(dir);
  const usage = Object.fromEntries(
    (Object.entries(examples) as [Platform, string][]).map(([p, src]) => [p, code(src, LANG[p])]),
  ) as Partial<Record<Platform, string>>;
  const source = Object.fromEntries(
    platforms.map((p) => {
      const file = item.platforms[p]!.files[0]!.path.split("/").pop()!;
      const href = `${REPO}/blob/main/${relative(ROOT, join(dir, file))}`;
      return [p, `<p><a href="${href}">${file}</a> · version ${item.platforms[p]!.version}</p>`];
    }),
  ) as Partial<Record<Platform, string>>;
  const props = Object.entries(item.props)
    .map(([name, p]) =>
      `<tr><td><code>${name}</code></td><td><code>${esc(p.type)}</code></td><td>${p.required ? "required" : `<code>${esc(String(p.default ?? "null"))}</code>`}</td><td>${inline(p.doc)}</td></tr>`)
    .join("");
  const events = Object.entries(item.events)
    .map(([name, e]) =>
      `<tr><td><code>${name}</code></td><td><code>(${e.args.join(", ")})</code></td><td>${e.required ? "required" : "optional"}</td><td>${inline(e.doc)}</td></tr>`)
    .join("");
  const readme = join(dir, "README.mdx");
  const notes = existsSync(readme)
    ? (marked.parse(readFileSync(readme, "utf8").replace(/^#\s.*\n/, ""), { async: false }) as string)
    : "";
  const body = `<div class="wrap">
<section class="component-head">
<span class="muted">${esc(item.category)}</span>
<h1>${esc(item.name)}</h1>
<p class="muted" style="max-width:44em">${esc(item.description)}</p>
<div class="platforms">${badges({ platforms })}</div>
</section>
<div class="two">
${stage(item.slug, item.name)}
<div>
<h2 style="margin-top:0">Install</h2>
${tabs("install", install)}
<h2>Usage</h2>
${tabs("usage", usage)}
</div>
</div>
<h2>Parameters</h2>
<p class="muted">The same names and defaults on every platform.</p>
<table><thead><tr><th>Name</th><th>Type</th><th>Default</th><th>Description</th></tr></thead><tbody>${props}</tbody></table>
${events ? `<h2>Events</h2><table><thead><tr><th>Name</th><th>Arguments</th><th></th><th>Description</th></tr></thead><tbody>${events}</tbody></table>` : ""}
<div class="prose narrow">${notes}</div>
<h2>Source</h2>
${tabs("source", source)}
</div>`;
  return page({
    title: `${item.name} · Tactile`,
    description: item.description,
    path: `components/${item.slug}/`,
    active: "components/",
    body,
  });
}

function componentGrid(index: RegistryIndex) {
  return `<div class="grid">${index.items
    .map((i) => `<a class="card" href="${url(`components/${i.slug}/`)}"><span class="category">${esc(i.category)}</span><h3>${esc(i.name)}</h3><p>${esc(i.description)}</p><div class="badges">${badges(i)}</div></a>`)
    .join("")}</div>`;
}

function appsSection() {
  return `<div class="grid">
<div class="card"><span class="category">Android</span><h3>Compose catalog</h3><p>Every component in a native Compose app. Download the APK from the latest release and install it on a device.</p><div class="badges"><a class="pill" href="${REPO}/releases/latest">Download APK</a></div></div>
<div class="card"><span class="category">iOS and Android</span><h3>React Native catalog</h3><p>An Expo app built on the React Native package. Run <code>npm install &amp;&amp; npm start</code> in <code>apps/rn-catalog</code> and open it in a development build.</p><div class="badges"><a class="pill" href="${REPO}/tree/main/apps/rn-catalog">Source</a></div></div>
<div class="card"><span class="category">Web, iOS and Android</span><h3>Flutter catalog</h3><p>The Flutter app runs here in your browser, and builds for Android and iOS from <code>apps/flutter-catalog</code>.</p><div class="badges"><a class="pill" href="${url("preview/")}">Open in browser</a><a class="pill" href="${REPO}/tree/main/apps/flutter-catalog">Source</a></div></div>
</div>`;
}

function home(index: RegistryIndex) {
  const first = index.items[0];
  const body = `<div class="wrap">
<section class="hero">
<div>
<div class="platforms"><span class="pill">Jetpack Compose</span><span class="pill">React Native</span><span class="pill">Flutter</span></div>
<h1>Designed, animated components for every mobile stack.</h1>
<p class="lead">Copy a component into your app and own it. The same API, look and motion on Compose, React Native and Flutter, with haptics, reduced motion and screen readers already handled.</p>
<div class="actions"><a class="button primary" href="${url("docs/")}">Get started</a><a class="button" href="${url("components/")}">Browse components</a><a class="button" href="${REPO}">GitHub</a></div>
</div>
${first ? stage(first.slug, first.name) : ""}
</section>
<h2>How it works</h2>
<div class="steps">
<div class="step"><div class="n">1</div><strong>Set up</strong><p class="muted">The CLI detects Compose, React Native or Flutter.</p><pre><code>npx tactile init</code></pre></div>
<div class="step"><div class="n">2</div><strong>Add a component</strong><p class="muted">One source file and the shared tokens land in your project.</p><pre><code>npx tactile add hold-button</code></pre></div>
<div class="step"><div class="n">3</div><strong>Own it</strong><p class="muted">Edit anything. Prefer a dependency? Every release ships packages too.</p><pre><code>// it's your code now</code></pre></div>
</div>
<h2>Components</h2>
${componentGrid(index)}
<h2>Try the apps</h2>
${appsSection()}
</div>`;
  return page({ title: "Tactile · animated components for Compose, React Native and Flutter", description: "Designed, animated mobile components with the same API, look and motion on Jetpack Compose, React Native and Flutter.", path: "", body });
}

/** Recursive copy with plain file operations; fs.cpSync fails on some mounted and network file systems. */
function copyDir(from: string, to: string) {
  mkdirSync(to, { recursive: true });
  for (const entry of readdirSync(from, { withFileTypes: true })) {
    const source = join(from, entry.name);
    const target = join(to, entry.name);
    if (entry.isDirectory()) copyDir(source, target);
    else copyFileSync(source, target);
  }
}

function write(path: string, content: string) {
  const target = join(OUT, path);
  mkdirSync(dirname(target), { recursive: true });
  writeFileSync(target, content);
}

const index = JSON.parse(readFileSync(join(REGISTRY_DIR, "index.json"), "utf8")) as RegistryIndex;
rmSync(OUT, { recursive: true, force: true });
copyDir(join(ROOT, "site/assets"), join(OUT, "assets"));
copyDir(REGISTRY_DIR, join(OUT, "r"));
write(".nojekyll", "");

write("index.html", home(index));
write("components/index.html", page({
  title: "Components · Tactile",
  description: "Every Tactile component, on Compose, React Native and Flutter.",
  path: "components/", active: "components/",
  body: `<div class="wrap"><section class="component-head"><h1>Components</h1><p class="muted">Each one ships for all three platforms, with the same parameters.</p></section>${componentGrid(index)}</div>`,
}));
for (const { dir, spec } of findComponents()) {
  const item = JSON.parse(readFileSync(join(REGISTRY_DIR, `${spec.slug}.json`), "utf8")) as RegistryItem;
  write(`components/${spec.slug}/index.html`, componentPage(item, dir));
}
const gettingStarted = marked.parse(readFileSync(join(ROOT, "docs/getting-started.md"), "utf8"), { async: false }) as string;
write("docs/index.html", page({
  title: "Getting started · Tactile",
  description: "Install Tactile components into a Compose, React Native or Flutter app.",
  path: "docs/", active: "docs/",
  body: `<div class="wrap narrow prose" style="padding-top:40px">${gettingStarted}</div>`,
}));
write("apps/index.html", page({
  title: "Apps · Tactile",
  description: "Catalog apps that show every Tactile component on Android, iOS and the web.",
  path: "apps/", active: "apps/",
  body: `<div class="wrap"><section class="component-head"><h1>Apps</h1><p class="muted">Each catalog shows every component, built from that platform's package.</p></section>${appsSection()}</div>`,
}));
write("404.html", page({
  title: "Not found · Tactile", description: "Page not found.", path: "404.html",
  body: `<div class="wrap narrow" style="padding-top:64px"><h1>Not found</h1><p class="muted">That page doesn't exist. <a href="${url()}">Go home</a>.</p></div>`,
}));
write("llms.txt", `# Tactile

> Designed, animated mobile components with the same API, look and motion on Jetpack Compose, React Native and Flutter. Copy-and-own: \`npx tactile add <slug>\`.

## Docs
- [Getting started](${ORIGIN}${url("docs/")})
- [Registry index](${ORIGIN}${url("r/index.json")}): every component with its platforms

## Components
${index.items.map((i) => `- [${i.name}](${ORIGIN}${url(`components/${i.slug}/`)}): ${i.description} Source and parameters: ${ORIGIN}${url(`r/${i.slug}.json`)}`).join("\n")}
`);

if (existsSync(join(PREVIEW_DIR, "index.html"))) {
  copyDir(PREVIEW_DIR, join(OUT, "preview"));
  console.log(`preview: copied ${relative(ROOT, PREVIEW_DIR)}`);
} else {
  write("preview/index.html", `<!doctype html><meta charset="utf-8"><body style="font:15px system-ui;display:grid;place-items:center;height:100vh;margin:0;color:#5d6170">Live preview is built in CI (flutter build web in apps/flutter-catalog).</body>`);
  console.log("preview: not built; wrote a placeholder");
}
console.log(`site: ${relative(ROOT, OUT)} (base ${BASE})`);
