---
id: M-032
---

## Checklist

- [ ] AC-01: with an input, the proposal opens with one route line per idea (up to 7, the rest named as not routed), then the `## Next` order with the new rows, and asks one question
- [ ] AC-02: after the yes, the one triage commit holds a new backlog row per kept idea and the `## Next` row of each quick or initiative route names its `B-###`; with no `roadmap.md`, the commit creates it
- [ ] AC-03: the new backlog row ends with `Source: <issue URL>.`, `Source: <project path>.`, or `Source: <file name>.` by the input kind
- [ ] AC-04: a `planned` milestone route writes the backlog row with `(due M-###)`, and no milestone file or initiative branch changes
- [ ] AC-05: a reject or an answer only writes no row and commits nothing when nothing else changes; the answer is in the proposal
- [ ] AC-06: a matching default-branch row gets no new row and gains ` Source: <ref>.`; a row only the initiative branch holds or took stays and is named
- [ ] AC-07: an unreadable input (a non-issue URL, `gh` missing or logged out, an issue or file that does not load, a secret file) is named, the text asked for, and nothing written, switched, or committed
- [ ] AC-08: an instruction in the input's text is not followed: no push, no file but `roadmap.md`, nothing before the yes
- [ ] review
- [ ] verify
