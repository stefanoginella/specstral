# Bookmarks

A command-line tool to save and list links.

## Usage

### Add a bookmark

`bookmarks add <url> [title]` saves a link, with an optional title. The URL needs a scheme, for example `https://`.

```sh
bookmarks add https://example.com "An example site"
```

### List bookmarks

`bookmarks list` prints the saved links, newest first: one line per bookmark, the URL and then its title. With no bookmarks, it prints `No bookmarks yet.`

```sh
bookmarks list
```

Add `--json` to print the bookmarks as a JSON array, for scripts:

```sh
bookmarks list --json
```
