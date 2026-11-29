import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "../../..");
export const COMPONENTS_DIR = join(ROOT, "components");
export const GENERATED_DIR = join(ROOT, "generated/tokens");
export const REGISTRY_DIR = join(ROOT, "registry");
