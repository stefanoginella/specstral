import { test } from "node:test";
import assert from "node:assert/strict";
import { clientCommit, commitAll, runClient, sh, workspaceUnit, write } from "./helpers.ts";

// Finding: with two quicks in the client set, remote is read from branch.release/<slugs>.remote,
// which does not exist at gate 2, so a client remote named upstream (tracked by each fix/<slug>)
// is reported as none, while the one-ID form reports it.
test("set form reports the remote of the fix branches, as the one-ID form does", () => {
  const ws = workspaceUnit();
  sh(ws.client, "remote", "add", "upstream", "git@github.com:acme/shop.git");
  for (const [id, slug] of [["Q-001", "login-timeout"], ["Q-002", "export-csv"]] as const) {
    sh(ws.client, "switch", "-q", "-c", "fix/" + slug, "main");
    const sha = clientCommit(ws.client, { ["src/" + slug + ".ts"]: "export const done = true;\n" }, "fix: " + slug);
    sh(ws.client, "switch", "-q", "main");
    sh(ws.client, "config", "branch.fix/" + slug + ".remote", "upstream");
    sh(ws.root, "switch", "-q", "-c", id.toLowerCase() + "-" + slug, "main");
    write(ws.root, ".specstral/quick/" + id + "-" + slug + ".md", "---\nid: " + id + "\ntitle: " + slug + "\ntype: feature\nrigor: lean\nstatus: done\nchangelog:\n  - \"Fixed: " + slug + ".\"\n---\n\n## Spec\n\nFix it.\n\n### Acceptance criteria\n\n- AC-01: It works, when the cart shows.\n\n## Client commits\n\n- " + sha + ": fix: " + slug + "\n");
    commitAll(ws.root, "docs: record " + slug);
    sh(ws.root, "switch", "-q", "main");
  }
  sh(ws.root, "switch", "-q", "q-001-login-timeout");
  const one = runClient(["workspace", "release", "Q-001"], ws.root, ws.client);
  assert.equal(one.status, 0, one.stderr);
  assert.match(one.stdout, /\nremote: github acme\/shop upstream\n/);
  sh(ws.root, "switch", "-q", "main");
  const set = runClient(["workspace", "release", "Q-001", "Q-002"], ws.root, ws.client);
  assert.equal(set.status, 0, set.stderr);
  assert.match(set.stdout, /^client-branch: release\/login-timeout-export-csv\n/);
  assert.match(set.stdout, /\nremote: github acme\/shop upstream\n/, set.stdout);
});
