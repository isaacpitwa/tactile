import assert from "node:assert/strict";
import { test } from "node:test";
import { dartParams, kotlinParams, normalize, typescriptParams } from "./index.ts";

test("reads Kotlin parameters, including lambda types and defaults", () => {
  const params = kotlinParams(
    `@Composable fun Foo(\n  label: String,\n  onDone: (Int, String) -> Unit,\n  count: Int = 3,\n  name: String? = null,\n) {}`,
    "Foo",
  );
  assert.deepEqual(params, [
    { name: "label", required: true, default: undefined },
    { name: "onDone", required: true, default: undefined },
    { name: "count", required: false, default: "3" },
    { name: "name", required: false, default: "null" },
  ]);
});

test("reads TypeScript props and destructured defaults", () => {
  const params = typescriptParams(
    `export type FooProps = {\n  /** doc */\n  label: string;\n  count?: number;\n  onDone: (a: number, b: string) => void;\n};\nexport function Foo({ label, count = 3, onDone }: FooProps) {}`,
    "Foo",
  );
  assert.deepEqual(params, [
    { name: "label", required: true, default: undefined },
    { name: "count", required: false, default: "3" },
    { name: "onDone", required: true, default: undefined },
  ]);
});

test("reads Dart constructor parameters; a bare nullable field defaults to null", () => {
  const params = dartParams(`const Foo({super.key, required this.label, this.count = 3, this.name});`, "Foo");
  assert.deepEqual(params, [
    { name: "key", required: false, default: "null" },
    { name: "label", required: true, default: undefined },
    { name: "count", required: false, default: "3" },
    { name: "name", required: false, default: "null" },
  ]);
});

test("normalises defaults across languages", () => {
  assert.equal(normalize("1200L"), normalize(1200));
  assert.equal(normalize("0.35f"), normalize(0.35));
  assert.equal(normalize("'hi'"), normalize('"hi"'));
  assert.notEqual(normalize("1000"), normalize(1200));
});
