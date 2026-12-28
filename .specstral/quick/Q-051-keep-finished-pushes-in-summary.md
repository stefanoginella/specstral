---
id: Q-051
title: keep finished pushes and deploys in the compaction summary
type: feature
rigor: strict
status: defined
spec_hash: e36f8169410bdb49f026d1370a70aba6880afc2b73c388b6a9f530a7ab024e6b
---

## Spec

Before Claude Code replaces a long conversation with a summary (a compaction), the `pre-compact` hook tells it what the summary must keep. Today the hook asks for the pushes, deploys, and live writes that already ran only when a Specstral command ran them. In a plain session of a Specstral project, the summary can leave out such an action, and the session can run it a second time, which can do harm. The hook asks for these actions in every session of the project (B-347).

### Acceptance criteria

- AC-01: The instructions for the summary ask to keep each action outside the project that the session already ran (a push, a deploy, a live write), with its exact command, also when no Specstral command runs, when a manual or automatic compaction starts in a project with `.specstral/config.yaml`.

## Route

quick
