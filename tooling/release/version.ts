// Keeps every package on one version number.
//   tsx tooling/release/version.ts set 0.2.0     write the version everywhere
//   tsx tooling/release/version.ts check v0.2.0  fail unless every package matches the tag
//   tsx tooling/release/version.ts notes v0.2.0  print that version's CHANGELOG section (release notes)
import { readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { ROOT } from "../codegen/src/paths.ts";

type Target = { file: string; read: (s: string) => string | undefined; write: (s: string, v: string) => string };

const json = (file: string): Target => ({
  file,
  read: (s) => JSON.parse(s).version,
  write: (s, v) => JSON.stringify({ ...JSON.parse(s), version: v }, null, 2) + "\n",
});
const line = (file: string, re: RegExp, make: (v: string) => string): Target => ({
  file,
  read: (s) => s.match(re)?.[1],
  write: (s, v) => s.replace(re, make(v)),
});

export const TARGETS: Target[] = [
  json("tooling/cli/package.json"),
  json("platforms/react-native/package.json"),
  json("apps/rn-catalog/package.json"),
  line("platforms/flutter/pubspec.yaml", /^version: (.+)$/m, (v) => `version: ${v}`),
  line("apps/flutter-catalog/pubspec.yaml", /^version: ([^+\n]+)\+\d+$/m, (v) => `version: ${v}+1`),
  line("platforms/android/gradle.properties", /^VERSION_NAME=(.+)$/m, (v) => `VERSION_NAME=${v}`),
];

const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

export function versions(): Record<string, string | undefined> {
  return Object.fromEntries(TARGETS.map((t) => [t.file, t.read(readFileSync(join(ROOT, t.file), "utf8"))]));
}

export function changelogSection(version: string): string | undefined {
  const changelog = readFileSync(join(ROOT, "CHANGELOG.md"), "utf8");
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const match = changelog.match(new RegExp(`^## \\[?${escaped}\\]?[^\\n]*\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m"));
  return match?.[1]?.trim();
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [command, arg] = process.argv.slice(2);
  const version = arg?.replace(/^v/, "");
  if (!version || !SEMVER.test(version) || !["set", "check", "notes"].includes(command ?? "")) {
    console.error("Usage: version.ts <set|check|notes> <version>, for example `set 0.2.0` or `check v0.2.0`");
    process.exit(1);
  }
  if (command === "set") {
    for (const t of TARGETS) {
      const path = join(ROOT, t.file);
      writeFileSync(path, t.write(readFileSync(path, "utf8"), version));
      console.log(`${t.file}: ${version}`);
    }
  } else if (command === "check") {
    const wrong = Object.entries(versions()).filter(([, v]) => v !== version);
    for (const [file, v] of wrong) console.error(`${file} is at ${v ?? "no version"}, the tag says ${version}`);
    if (!changelogSection(version)) console.error(`CHANGELOG.md has no "## ${version}" section`);
    if (wrong.length || !changelogSection(version)) process.exit(1);
    console.log(`All packages are at ${version}.`);
  } else {
    process.stdout.write((changelogSection(version) ?? "") + "\n");
  }
}
