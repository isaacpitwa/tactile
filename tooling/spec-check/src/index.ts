// Checks that every platform implementation exposes exactly the API its component.yaml describes:
// same parameter names, same required/optional split, same defaults.
// Usage: tsx tooling/spec-check/src/index.ts [slug...]
import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Platform } from "../../cli/src/registry.ts";
import { findComponents } from "../../codegen/src/registry.ts";

export type Param = { name: string; required: boolean; default?: string };

/** Parameters each platform adds by convention, which the spec does not list. */
const PLATFORM_EXTRAS: Record<Platform, string[]> = { compose: ["modifier"], rn: ["style"], flutter: ["key"] };

/** Returns the text between the bracket at `open` and its matching closing bracket. */
function balanced(source: string, open: number): string {
  const pairs: Record<string, string> = { "(": ")", "{": "}", "[": "]", "<": ">" };
  const close = pairs[source[open]];
  let depth = 0;
  for (let i = open; i < source.length; i++) {
    if (source[i] === source[open]) depth++;
    else if (source[i] === close && --depth === 0) return source.slice(open + 1, i);
  }
  throw new Error("unbalanced brackets");
}

/** Splits on top-level commas, ignoring commas nested in brackets or strings. */
function splitTop(list: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let current = "";
  for (const ch of list) {
    const arrow = ch === ">" && (current.endsWith("-") || current.endsWith("="));
    if (quote) {
      if (ch === quote) quote = null;
    } else if (ch === '"' || ch === "'" || ch === "`") quote = ch;
    else if ("([{<".includes(ch)) depth++;
    else if (")]}>".includes(ch) && !arrow) depth--;
    else if (ch === "," && depth === 0) {
      parts.push(current);
      current = "";
      continue;
    }
    current += ch;
  }
  parts.push(current);
  return parts.map((p) => p.replace(/\/\/.*$/gm, "").replace(/\/\*[\s\S]*?\*\//g, "").trim()).filter(Boolean);
}

export function kotlinParams(source: string, name: string): Param[] {
  const at = source.search(new RegExp(`fun\\s+${name}\\s*\\(`));
  if (at < 0) throw new Error(`no \`fun ${name}(\``);
  return splitTop(balanced(source, source.indexOf("(", at))).map((p) => {
    const m = p.match(/^(\w+)\s*:\s*[^=]+?(?:=\s*([\s\S]+))?$/);
    if (!m) throw new Error(`cannot read Kotlin parameter: ${p}`);
    return { name: m[1], required: m[2] === undefined, default: m[2]?.trim() };
  });
}

export function typescriptParams(source: string, name: string): Param[] {
  const typeAt = source.search(new RegExp(`export\\s+type\\s+${name}Props\\s*=\\s*\\{`));
  if (typeAt < 0) throw new Error(`no \`export type ${name}Props = {\``);
  const body = balanced(source, source.indexOf("{", typeAt)).replace(/\/\*\*[\s\S]*?\*\//g, "");
  const fields = body.split(/;\s*\n|\n/).map((l) => l.trim()).filter((l) => /^\w+\??\s*:/.test(l));
  const fnAt = source.search(new RegExp(`export\\s+function\\s+${name}\\s*\\(`));
  if (fnAt < 0) throw new Error(`no \`export function ${name}(\``);
  const destructured = balanced(source, source.indexOf("{", fnAt));
  const defaults = new Map(
    splitTop(destructured).map((p) => {
      const [key, value] = p.split(/\s*=\s*/, 2);
      return [key.trim(), value?.trim()] as const;
    }),
  );
  return fields.map((f) => {
    const m = f.match(/^(\w+)(\?)?\s*:/)!;
    return { name: m[1], required: !m[2], default: defaults.get(m[1]) };
  });
}

export function dartParams(source: string, name: string): Param[] {
  const at = source.search(new RegExp(`const\\s+${name}\\s*\\(\\s*\\{`));
  if (at < 0) throw new Error(`no \`const ${name}({\``);
  return splitTop(balanced(source, source.indexOf("{", at))).map((p) => {
    const m = p.match(/^(required\s+)?(?:this|super)\.(\w+)(?:\s*=\s*([\s\S]+))?$/);
    if (!m) throw new Error(`cannot read Dart parameter: ${p}`);
    // A Dart field without `required` or a default is nullable and defaults to null.
    return { name: m[2], required: Boolean(m[1]), default: m[1] ? undefined : (m[3]?.trim() ?? "null") };
  });
}

/** Normalises a default value so `1200`, `1200L`, `1.0f` and `"x"` compare across languages. */
export function normalize(value: unknown): string {
  if (value === undefined) return "<none>";
  if (value === null) return "null";
  let v = String(value).trim();
  if (/^-?\d+(\.\d+)?[LlFfDd]?$/.test(v)) return String(Number(v.replace(/[LlFfDd]$/, "")));
  v = v.replace(/^(['"`])(.*)\1$/, "$2");
  return v;
}

const READERS: Record<Platform, (source: string, name: string) => Param[]> = {
  compose: kotlinParams,
  rn: typescriptParams,
  flutter: dartParams,
};

export function checkComponent(dir: string, spec: ReturnType<typeof findComponents>[number]["spec"]): string[] {
  const problems: string[] = [];
  const expected = new Map<string, { required: boolean; default?: unknown }>();
  for (const [name, prop] of Object.entries(spec.props ?? {})) {
    expected.set(name, { required: Boolean(prop.required), default: prop.required ? undefined : prop.default });
  }
  for (const [name, event] of Object.entries(spec.events ?? {})) {
    expected.set(name, { required: Boolean(event.required), default: event.required ? undefined : null });
  }
  for (const [platform, p] of Object.entries(spec.platforms) as [Platform, { file: string }][]) {
    let params: Param[];
    try {
      params = READERS[platform](readFileSync(join(dir, p.file), "utf8"), spec.name);
    } catch (error) {
      problems.push(`${platform}: ${(error as Error).message}`);
      continue;
    }
    const actual = new Map(params.map((x) => [x.name, x]));
    for (const [name, want] of expected) {
      const got = actual.get(name);
      if (!got) {
        problems.push(`${platform}: missing \`${name}\``);
        continue;
      }
      if (got.required !== want.required) {
        problems.push(`${platform}: \`${name}\` should be ${want.required ? "required" : "optional"}`);
      } else if (!want.required && normalize(got.default) !== normalize(want.default)) {
        problems.push(`${platform}: \`${name}\` defaults to ${got.default}, spec says ${String(want.default)}`);
      }
    }
    for (const name of actual.keys()) {
      if (!expected.has(name) && !PLATFORM_EXTRAS[platform].includes(name)) {
        problems.push(`${platform}: \`${name}\` is not in the spec`);
      }
    }
  }
  return problems;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const only = process.argv.slice(2);
  let failed = 0;
  for (const { dir, spec } of findComponents()) {
    if (only.length && !only.includes(spec.slug)) continue;
    const problems = checkComponent(dir, spec);
    if (problems.length) {
      failed++;
      console.error(`✗ ${spec.slug}`);
      for (const p of problems) console.error(`    ${p}`);
    } else {
      console.log(`✓ ${spec.slug} (${Object.keys(spec.platforms).join(", ")})`);
    }
  }
  if (failed) process.exit(1);
}
