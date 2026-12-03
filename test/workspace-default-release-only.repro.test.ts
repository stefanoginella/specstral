import { test } from "node:test";
import assert from "node:assert/strict";
import { clientCommit, runClient, sh, workspaceUnit, WS_BRANCH } from "./helpers.ts";

// Finding: origin/HEAD unset, no main or master, only release/* branches (a client default branch
// release/2.x): the client default branch is guessed as none, as for a client repo with no commit.
test("repro: a client repo whose only branch is release/2.x", () => {
  const ws = workspaceUnit();
  // The client's own history on its default branch release/2.x, with an ID-like token in a message.
  clientCommit(ws.client, { "src/legacy.ts": "export const v = 1;\n" }, "fix: handle form B-123");
  sh(ws.client, "branch", "-m", "main", "release/2.x");
  const set = runClient(["set", "M-001", "building"], ws.root, ws.client);
  sh(ws.client, "switch", "-q", "-c", WS_BRANCH, "release/2.x");
  clientCommit(ws.client, { "src/cart.ts": "export const cart = 0;\n" }, "feat: add the cart");
  sh(ws.client, "switch", "-q", "release/2.x");
  runClient(["check", "M-001"], ws.root, ws.client);
  assert.notEqual(set.status, 0, "set building accepted a client repo whose default branch is unknown");
});
