import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { lintSharedRuns } from "../scripts/lint-prompts.ts";
import { tempDir } from "./helpers.ts";

const words = Array.from({ length: 45 }, (_, i) => "w" + String(i + 1).padStart(2, "0")).join(" ");

test("M-035.AC-06: a labelled line in a file its equal-line rule does not cover is not lint-kept", () => {
  const dir = tempDir("specstral-shared-run-repro-");
  for (const name of ["a", "b"]) {
    const path = join(dir, "skills", name, "SKILL.md");
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, "# " + name + "\n\n- Dry run: " + words + "\n");
  }
  assert.ok(lintSharedRuns(dir, []).length > 0, "a 45-word copy in two skills passed the shared-run guard");
});
