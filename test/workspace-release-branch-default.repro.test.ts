import { test } from "node:test";
import assert from "node:assert/strict";
import { clientCommit, commitAll, originHead, runClient, sh, workspaceUnit, write, type WorkspaceUnit } from "./helpers.ts";

// Finding: the client release branch release/<slugs> that client step 1 of a workspace combined
// release makes (also with no client remote) is not main, master, feat/*, or fix/*, so with
// refs/remotes/origin/HEAD unset the client default branch becomes unknown (rule workspace-default).

const BRANCH = "release/login-timeout-export-csv";

// Two done quicks, each on its own q-###- root branch, each with one client commit on its fix/<slug>
// branch listed in ## Client commits; the client repo has no remote; the root stays on main.
function twoQuicks(): WorkspaceUnit {
  const ws = workspaceUnit();
  for (const [id, slug] of [["Q-001", "login-timeout"], ["Q-002", "export-csv"]] as const) {
    sh(ws.client, "switch", "-q", "-c", "fix/" + slug, "main");
    const commit = clientCommit(ws.client, { ["src/" + slug + ".ts"]: "export const done = true;\n" }, "fix: " + slug);
    sh(ws.client, "switch", "-q", "main");
    sh(ws.root, "switch", "-q", "-c", id.toLowerCase() + "-" + slug, "main");
    write(ws.root, ".specstral/quick/" + id + "-" + slug + ".md", "---\nid: " + id + "\ntitle: " + slug + "\ntype: feature\nrigor: lean\nstatus: done\nchangelog:\n  - \"Fixed: the " + slug + " works.\"\n---\n\n## Spec\n\nFix the " + slug + ".\n\n### Acceptance criteria\n\n- AC-01: The " + slug + " works, when the cart shows.\n\n## Client commits\n\n- " + commit + ": fix: " + slug + "\n");
    commitAll(ws.root, "docs: record the " + slug);
    sh(ws.root, "switch", "-q", "main");
  }
  return ws;
}

// Client step 1 of workspace-combined-release.md ## Order without a remote: switch -c <client release
// branch> <default>, then merge --no-ff --no-edit each fix/<slug> in the order given.
function clientStep1(ws: WorkspaceUnit): void {
  sh(ws.client, "switch", "-q", "-c", BRANCH, "main");
  sh(ws.client, "merge", "-q", "--no-ff", "--no-edit", "fix/login-timeout");
  sh(ws.client, "merge", "-q", "--no-ff", "--no-edit", "fix/export-csv");
}

test("repro: the verb of a resumed workspace combined release (AC-08) reads the set after client step 1, in a client repo with no remote", () => {
  const ws = twoQuicks();
  const before = runClient(["workspace", "release", "Q-001", "Q-002"], ws.root, ws.client);
  assert.equal(before.status, 0, before.stderr);
  assert.match(before.stdout, /^client-branch: release\/login-timeout-export-csv\n/);
  clientStep1(ws);
  const resume = runClient(["workspace", "release", "Q-001", "Q-002"], ws.root, ws.client);
  assert.equal(resume.status, 0, resume.stderr);
});

test("control: the same resume verb with refs/remotes/origin/HEAD set reads the set", () => {
  const ws = twoQuicks();
  originHead(ws.client);
  clientStep1(ws);
  const resume = runClient(["workspace", "release", "Q-001", "Q-002"], ws.root, ws.client);
  assert.equal(resume.status, 0, resume.stderr);
  assert.match(resume.stdout, /^client-branch: release\/login-timeout-export-csv\n/);
});

test("repro: after a finished workspace combined release with no client remote, set building and check of a later workspace unit do not refuse with workspace-default", () => {
  const ws = twoQuicks();
  clientStep1(ws);
  sh(ws.client, "switch", "-q", "main");
  sh(ws.client, "merge", "-q", "--no-ff", "--no-edit", BRANCH);
  const check = runClient(["check", "M-001"], ws.root, ws.client);
  const defaults = check.stdout.split("\n").filter((l) => / workspace-default: /.test(l));
  const set = runClient(["set", "M-001", "building"], ws.root, ws.client);
  assert.deepEqual(defaults, [], check.stdout);
  assert.equal(set.status, 0, set.stderr);
});
