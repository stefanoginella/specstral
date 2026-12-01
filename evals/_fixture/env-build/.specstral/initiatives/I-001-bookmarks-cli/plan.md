---
id: I-001
title: bookmarks CLI
status: active
---

## Summary

The bookmarks CLI already adds and lists links. This initiative backs them up to the user's own backup server. M-001 checks the sync setup; M-002 uploads the bookmarks.

## Problem

The bookmarks live in one file on one machine, and a lost disk loses them all.

## Outcome

The user uploads all bookmarks to the backup server with one command.

## Scope

In: the sync setup check, the upload. Out: a download, a merge of two machines, a browser extension.

## Approach

The sync token comes from the environment. The upload is one request with all bookmarks.

## Milestones

| ID | Slug | Type | Rigor | Goal | Scope sketch |
|---|---|---|---|---|---|
| M-001 | sync-check | | | → spec.md | |
| M-002 | upload | feature | lean | The user uploads all bookmarks to the backup server. | `bookmarks sync` sends the bookmarks in one request, with the token as a bearer header. |

## Decisions

| ID | Decision | Why | Rejected alternative |
|---|---|---|---|
| D-01 | The check before the upload | The user finds a missing token before any request | The upload first: a missing token fails only at the request |
