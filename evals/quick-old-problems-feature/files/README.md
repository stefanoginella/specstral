# Bookmarks

A small CLI that saves links in `~/.bookmarks.json`.

- `bookmarks add <url> [title]`: save a link.
- `bookmarks list [--sort]`: the links, newest first, or with `--sort` by title from A to Z, upper and lower case mixed.
- `bookmarks search <word>`: the links whose title holds the word, in upper or lower case.
- `bookmarks remove <title>`: remove the links with this title, in upper or lower case.
- `bookmarks duplicates`: the titles that more than one link has, in upper or lower case.
