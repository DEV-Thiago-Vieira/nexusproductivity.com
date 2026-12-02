import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseChangelog, parseInline } from "./changelog.ts";

const FILES = ["CHANGELOG.md", "CHANGELOG.pt-BR.md", "CHANGELOG.es.md"];

const SAMPLE = `# Changelog

**English** · [Português](CHANGELOG.pt-BR.md)

## v2.1.2 — Past dates

### What changed

- **No past:** dates are checked.
- Round icon.

### Technical decisions

**Only what changed.** When editing, only changed fields.
Same paragraph.

## v2.1.1 — Toggles

- One item.
`;

test("parseChangelog splits releases with their version, title and blocks", () => {
  const releases = parseChangelog(SAMPLE);
  assert.deepEqual(
    releases.map((r) => [r.version, r.title]),
    [
      ["2.1.2", "Past dates"],
      ["2.1.1", "Toggles"],
    ],
  );
  assert.deepEqual(releases[0].blocks, [
    { kind: "heading", text: "What changed" },
    { kind: "list", items: ["**No past:** dates are checked.", "Round icon."] },
    { kind: "heading", text: "Technical decisions" },
    { kind: "paragraph", text: "**Only what changed.** When editing, only changed fields. Same paragraph." },
  ]);
  assert.deepEqual(releases[1].blocks, [{ kind: "list", items: ["One item."] }]);
});

test("parseChangelog ignores the title and the language links before the first release", () => {
  assert.deepEqual(parseChangelog("# Changelog\n\n[English](CHANGELOG.md)\n"), []);
});

test("parseInline reads bold, italic and code and keeps links as plain text", () => {
  assert.deepEqual(parseInline("**Bold** then `code`, *italic* and [a link](x.md)."), [
    { kind: "bold", text: "Bold" },
    { kind: "text", text: " then " },
    { kind: "code", text: "code" },
    { kind: "text", text: ", " },
    { kind: "italic", text: "italic" },
    { kind: "text", text: " and a link." },
  ]);
  assert.deepEqual(parseInline("plain"), [{ kind: "text", text: "plain" }]);
});

test("every language has a changelog whose latest release is the app version", () => {
  const { version } = JSON.parse(readFileSync("package.json", "utf8")) as { version: string };
  for (const file of FILES) assert.equal(parseChangelog(readFileSync(file, "utf8"))[0]?.version, version, file);
  const counts = FILES.map((file) => parseChangelog(readFileSync(file, "utf8")).length);
  assert.equal(new Set(counts).size, 1);
});
