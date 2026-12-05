# Development Progress

Living status file for the Managa Reader client. Update it whenever a feature lands,
changes scope, or is deliberately deferred — it is the shared context for future work.

**Last updated:** 2026-11-28

---

## Project snapshot

A dependency-free, static manga/comic reader client. No package manager, no build step:
open `index.html` in a browser (or serve the folder) and it runs.

| File | Lines | Role |
|---|---|---|
| `index.html` | ~97 | Markup: navbar, library view, empty state, add-series dialog, toast host |
| `styles.css` | ~580 | All styling: theme tokens, layout, components, responsive rules |
| `app.js` | ~225 | Library state, persistence, dialog/import flow, rendering, toasts |

Load order: `styles.css` in `<head>`; `<script src="app.js" defer>` at the end of `<body>`.

## Stack decisions

- **Vanilla HTML/CSS/JS.** No framework, bundler, or runtime dependencies.
- **Tailwind:** evaluated and deferred. Proper adoption would add a build step; the
  hand-written CSS is currently considered sufficient. Revisit if the UI grows
  (reader view, settings, shelves).
- **Import format: CBZ only** (`.cbz`, ZIP-based). The original `.cbr` requirement was
  changed; CBR/RAR is not supported.
- **Import is a scaffold:** files are recorded as chapter metadata only. No archive
  extraction, thumbnails, or page rendering yet.

## Feature tracker

Legend: ✅ done · 🟡 partial · ⬜ not started · ⏸ deferred

| Area | Feature | Status | Notes |
|---|---|---|---|
| Navbar | Brand, single Library tab | ✅ | Home/Browse/Bookmarks and the mobile hamburger were removed |
| Navbar | Search field | ⬜ | Visual only; no filtering logic |
| Navbar | Account avatar | ⬜ | Placeholder link |
| Library | Empty-state prompt ("Add series") | ✅ | Shown when `library.length === 0` |
| Library | Add-series dialog | ✅ | Native `<dialog>`, Esc/backdrop close, series title + file chips |
| Library | CBZ file validation & multi-file import | ✅ | Rejects non-`.cbz`, de-dupes by name+size |
| Library | Series cards | ✅ | Title, chapter count, hashed gradient cover, remove action |
| Library | Persistence | ✅ | `localStorage` key `managa.library.v1`, metadata only |
| Library | Card click → open series | ⬜ | Cards are currently non-interactive |
| Reader | Unpack CBZ and list pages | ⬜ | Likely needs a ZIP library (e.g. `fflate`/`JSZip`) |
| Reader | Page viewer (single/continuous, zoom, fit) | ⬜ | |
| Reader | Reading progress (last page per chapter) | ⬜ | |
| Library | Edit/rename series, reorder, sort/filter | ⬜ | |
| Library | Duplicate/conflict handling on import | ⬜ | Only within a single dialog session today |
| General | Keyboard & screen-reader pass | 🟡 | Cards are not focusable; dialog/dropzone/inputs are labeled |
| General | Offline/PWA packaging | ⬜ | Files are local, but no service worker |

## Data model

Persisted at `localStorage["managa.library.v1"]` as a JSON array:

```json
[
  {
    "id": "uuid-or-timestamp",
    "title": "Series title",
    "chapters": [{ "name": "Chapter 01.cbz", "size": 1234567 }],
    "addedAt": "2026-11-28T00:00:00.000Z"
  }
]
```

Notes:
- File bytes are **not** stored; chapter entries are metadata only.
- `loadLibrary()` drops malformed records (requires string `id`/`title`, array `chapters`).
- Changing the schema requires bumping the key (e.g. `managa.library.v2`) or writing a migration.

## DOM contract (`index.html` → `app.js`)

IDs and hooks the script depends on — keep in sync when editing markup:

- `#library-grid`, `#empty-state`, `#library-count`
- `#add-series-dialog`, `#series-title`, `#cbz-input` (hidden file input), `#dropzone`,
  `#file-list`, `#confirm-add`, `#toast`
- Attributes: `[data-add-series]`, `[data-close-dialog]`, `[data-remove]`, `[data-file-index]`

Rendering is a full `innerHTML` re-render of the grid on every change; all user-supplied
strings go through `escapeHtml()`. Keep new template class names literal so Tailwind
(if introduced later) can detect them.

## Conventions

- 4-space indentation; CSS custom properties for theme tokens (`--bg`, `--surface`,
  `--border`, `--text`, `--muted`, `--accent`).
- Dark theme only; cards use a title-hashed HSL gradient as cover art.
- `.cbz` is the only accepted extension; validation is case-insensitive.
- Destructive actions (remove series) are immediate — no confirm dialog yet.

## Next up (suggested order)

1. Make series cards focusable and open a series view (chapter list).
2. Add CBZ unpacking with a vendored/self-hosted ZIP library; render page images.
3. Track last-read position and resume.
4. Wire up search/filter against series titles.
5. Accessibility pass (card semantics, focus management in the reader).

## Changelog

- **2026-11-28** — Navbar added; demo card grid created; styles split into `styles.css`;
  demo data removed in favour of an empty-library state; add-series dialog with `.cbz`
  import (UI scaffold, metadata in `localStorage`); navbar trimmed to a single Library
  tab; script extracted to `app.js`; import format switched from `.cbr` to `.cbz`.
