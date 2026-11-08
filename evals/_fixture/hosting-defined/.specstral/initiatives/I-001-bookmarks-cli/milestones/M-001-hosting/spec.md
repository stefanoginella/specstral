---
id: M-001
title: hosting
type: guard
rigor: lean
uat: no
status: planned
---

## Goal

The landing page is online at its own domain, and one command publishes a new version. Visitors then find the page, and the developer updates it in one step.

## Scope

- An `npm run deploy` script that publishes `web/` to the pubhost site `bookmarks`.
- The domain `links.example.com` on the site `bookmarks`.

## Out of scope

- A deploy from CI: a later guard milestone.

## Acceptance criteria

- AC-01: `npm run deploy` publishes `web/` to the pubhost site `bookmarks`. Check: `pubhost deploy web --site bookmarks --dry-run` exits 0, and the `deploy` script runs the same command without `--dry-run`.
- AC-02: The site `bookmarks` serves the domain `links.example.com`. Check: `pubhost domains list bookmarks` prints `links.example.com`.
