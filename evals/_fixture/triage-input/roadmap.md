# Roadmap

## Next

- Folders: put each bookmark in one folder and list one folder at a time (B-003)
- Export: write the bookmarks to an HTML file that a browser can import; each entry carries its folder, so it comes after Folders (B-004)

## Later

- Import: read bookmarks from an HTML export file, once Export has shipped.

## Backlog

- B-001: `bookmarks list` crashes when the data file is empty (0 bytes); it should print "No bookmarks yet." (added 2026-11-20)
- B-002: `bookmarks add` with no URL prints only "invalid URL"; it should also print the usage line. (added 2026-11-20)
- B-003: `bookmarks add --folder <name>` saves the link in that folder (added 2026-11-21)
- B-004: The export writes the folder of each bookmark as an HTML heading (added 2026-11-21)
