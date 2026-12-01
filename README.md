# trip2g webchat template

A [trip2g](https://github.com/trip2g/trip2g) layout: a chat page for a
[Hermes Agent](https://github.com/NousResearch/hermes-agent) API server, with a
file explorer over the site's own stored files.

![The chat page: chats grouped by day on the left, an answer about an attached PDF in the middle with two files waiting as chips in the message box, the files drawer with a preview on the right](docs/screenshot.png)

- **Left** – chats, grouped by day (today, the previous 7 days, earlier), with
  the language switch and the site's sign-in corner and theme toggle at the
  foot. **Middle** – the conversation in one centred column: your messages as
  bubbles, the agent's answers streamed under its mark. **Right** – a files
  drawer that folds away and stays as you left it in this browser: search,
  preview, and "Add to message", which adds the file as a chip.
- **Message box** – a rounded box under the column. A paperclip (or a dropped or pasted file) attaches a file to the message as a chip with its type; the message carries its path as `@<folder>/<name>` and the chip shows the name. With the box empty, a microphone records a voice message that goes as transcribed text with the recording's token.
- **While the agent answers** – Stop ends only the display (the agent may finish in the background; the page says so); messages typed meanwhile wait in a per-chat queue kept in this browser and go one by one when the turn ends. Under an answer: a copy button and a small gear that lists the tools used.
- **Files in answers** – `@name`, `@/opt/webchat-files/name`, `sandbox:/opt/webchat-files/…` and `MEDIA:/opt/webchat-files/…` become chips (pictures show inline); a path outside that folder is a muted chip.
- One HTML file, plain JavaScript and CSS, no build step and no external
  scripts. You (or an agent) can edit it in place in the vault.
- Light and dark, follows the site's theme toggle; on phones the chat fills
  the screen, the chats slide in from the left and the files from the right.

## Files

| File | What it is |
|---|---|
| `_layouts/webchat.html` | the whole page |
| `webchat.md` | the page note, served at `/webchat` (`layout: webchat`, `free: true`: the page opens without a site sign-in; the chat itself still asks for its own) |
| `_webchat/README.md` | notes for whoever edits the page: where each part lives, the rules that keep it working |
| `webchat/sessions.md`, `webchat/chat.md`, `webchat/files.md` | the chat list, the chat and the files as pages of their own (`/webchat/sessions`, `/webchat/chat`, `/webchat/files`), for putting into frames; `free: true` like the page |
| `_layouts/view.html` | a page made of frames of other pages of the site, laid out from the note's ```` ```view ```` block |

## A page made of frames

A note with `layout: view` shows other pages of the same site side by side, in
rows or in tabs. The layout is the first ```` ```view ```` block in the note, a JSON
tree of nodes. It is the page's one layout, the same for everyone who opens it:

| Node | Fields |
|---|---|
| `split` | `direction` (`row` or `column`), `items`, `sizes` (CSS grid: `240px`, `1fr`, `30%`), `resizable: true` for drag handles, `name` |
| `frame` | `name`, `src`: a path on this site whose first segment does not start with `_` and is not `admin`, `oauth2`, `api` or `graphql`, with no `%` in it; a query is dropped, a hash is kept |
| `sessions` | the chat list (`/webchat/sessions`) in a frame named `sessions`, or `name`; `title` in tabs |
| `tabs` | `items`: frames or `sessions` with a `title` |
| `message` | `text` |
| `responsive` | `branches`: `{ min, layout }`; `min` is `mobile` (0), `tablet` (768), `desktop` (1200) or a number of pixels; the widest branch that fits wins, again on every resize |

````markdown
---
title: Site project
layout: view
---

```view
{
  "type": "responsive",
  "branches": [
    {
      "min": "desktop",
      "layout": {
        "type": "split",
        "name": "main",
        "direction": "row",
        "sizes": [
          "240px",
          "1fr",
          "420px"
        ],
        "resizable": true,
        "items": [
          {
            "type": "sessions"
          },
          {
            "type": "frame",
            "name": "board",
            "src": "/projects/site/board"
          },
          {
            "type": "frame",
            "name": "chat",
            "src": "/webchat/chat"
          }
        ]
      }
    },
    {
      "min": "mobile",
      "layout": {
        "type": "tabs",
        "items": [
          {
            "type": "frame",
            "name": "board",
            "title": "Board",
            "src": "/projects/site/board"
          },
          {
            "type": "frame",
            "name": "chat",
            "title": "Chat",
            "src": "/webchat/chat"
          },
          {
            "type": "sessions",
            "title": "Chats"
          }
        ]
      }
    }
  ]
}
```
````

- Each iframe's `name` is the frame's name. Every frame is sandboxed (`allow-scripts allow-same-origin allow-forms allow-popups allow-top-navigation-by-user-activation`: no downloads, the whole page navigated only on a click). A sandboxed frame may not navigate a sibling, so `<a href="/webchat/chat#session=abc" target="chat">` in another frame opens a new tab; the chat list asks the outer page to open the chat in the `chat` frame instead.
- Sizes: `px` from 48 to 4000, `%` at least 5, `fr` from 0.1 to 100; anything else is `1fr`.
- At most 8 frames on screen at once.
- The chat opens `#session=<id>`, or the latest chat when the address names none, and follows `hashchange`.
- **A dragged size goes into the note.** When the drag ends the page rewrites the block with the new sizes (shares of 100, in `fr`) through trip2g's `updateNotes`, replacing the exact text it was drawn from, so an edit made meanwhile is never overwritten: the page asks to be reloaded instead. That needs the visitor to be the site's admin. For anyone else the size is kept in this browser only, per page and split `name`, and only while the note still holds the sizes it was dragged from; the page says so once.
- **The chat and the chat list talk through the outer page.** The chat tells the outer page which chat it shows and whether the agent is answering; the outer page passes it on to its other frames, so the list marks the open chat and shows "answering…". A chat picked in the list, or a new chat started there, opens in the `chat` frame.
- **The chat part has a switcher** beside its title: the chats, newest first, and "New chat". It needs no `sessions` node.
- An unknown node type, a `src` that is not a path on this site, a tree deeper than 8 levels, over 64 nodes or over 32 KB is refused with a visible "not supported".

### The agent changes the layout

To change the page for everyone, the agent edits the ```` ```view ```` block in the
page's note and saves it. When the agent's answer ends, the chat tells the outer
page, which reads its own note again and draws the new layout if the block
changed (once more five seconds later if it had not yet).

An answer may also carry a fenced block

````
```view
{"type":"open","target":"board","src":"/projects/other/board"}
```
````

The chat page hides it and, when the answer ends, hands it to the page around it
(`postMessage`, this origin only; the outer page accepts it only from its frame
named `chat`). `{"type":"open","target":"<frame>","src":"/path"}` changes one frame
and, in `tabs`, switches to it; a whole tree replaces the layout. Both last until
the tab is reloaded and change nothing in the note, and a size dragged in such a
layout stays in the browser. The block is parsed as JSON and never run.

### The agent knows what is open

On every message the chat asks the outer page which frames are open and at
which paths, and sends them as `view: [{ "name": "board", "path": "/projects/site/board" }, …]`
beside the message, and the outer page's note as `view_page` (`projects/site.md`;
a path of letters, digits, spaces and `_ . ( ) -` in folders, ending in `.md`,
at most 160 characters, or nothing). A name outside `[a-z][a-z0-9_-]{0,31}` or a path outside
`^/[a-z0-9._/-]{1,120}$` is dropped, so a frame that went somewhere unusual is
simply not mentioned. A chat in a frame that needs to sign in asks the outer page,
which goes to the sign-in door itself. A chat opened on its own sends no `view`.

## Install

Copy the files into your trip2g vault at the same paths and sync. Open
`/webchat` signed in as the site admin. Copying them again resets the page.

## What it needs

### 1. A same-origin proxy to a Hermes Agent API server

The page calls the Hermes Agent API server's session endpoints on its own
origin, under one path prefix:

```js
var WEBCHAT_API_PREFIX = '/_system/webchatproxy'
```

It is the first `<script>` in `_layouts/webchat.html`; change it there if your
proxy lives elsewhere (no trailing slash). Formats are Hermes' own, unchanged.

| Method and path (after the prefix) | Request | Response fields the page reads |
|---|---|---|
| `GET /api/sessions?limit=100` | – | `data[]`: `id`, `title`, `preview`, `source`, `last_active`, `started_at` |
| `POST /api/sessions` | JSON `{}` | `session.id` |
| `PATCH /api/sessions/{id}` | JSON `{"title": "…"}` | renames a chat (click the title, the ✎ on a row, or the menu) |
| `GET /api/sessions/{id}/messages` | – | `data[]`: `role` (`user` / `assistant`; others are skipped), `content` (a string, or a list of parts with `type: "text"` / `"image_url"`) |
| `POST /api/sessions/{id}/chat/stream` | JSON `{"message": "<text>"}` (or a list of parts: text and `image_url` for pictures up to 4 MB), `Accept: text/event-stream` | server-sent events, below |

Server-sent events the page uses; every other event is ignored:

| Event | `data` fields read | What the page does |
|---|---|---|
| `assistant.delta` | `delta` | appends the text to the reply |
| `tool.started` | `tool_name` | adds the tool's name to the gear's list under the reply |
| `assistant.completed` | `content` | replaces the reply with the final text |
| `error` | `message` | shows the error under the reply |

Optional, for voice messages: `GET <prefix>/api/transcribe` answers 2xx when the
proxy can turn speech into text (on any other status the microphone stays
hidden), and `POST <prefix>/api/transcribe` takes a multipart form with an
`audio` file (webm or ogg, opus) and answers JSON `{ "text": "…" }`.

Every request is `fetch` with `credentials: 'same-origin'`; POSTs carry
`Content-Type: application/json`. The page sends no token of its own:
**authentication is whatever the proxy enforces**, usually with a cookie. How
the page reads the answers:

- `401`, a redirect, or an HTML page: "Sign in", a link to
  `<prefix>/oauth2/start?rd=<this page's path>` (the oauth2-proxy sign-in path).
- `403`, `502`, `503`: "not available right now, try again".
- any other non-2xx: the status and the start of the body.

Everyone who can open the page and pass the proxy sees every session the API
lists. Restrict that in the proxy if you need to.

### 2. Libraries and files, through the same proxy

Answers are rendered with marked and DOMPurify, code with highlight.js; KaTeX
and mermaid load only when an answer has math or a mermaid block. All of them
come from the proxy, not from a CDN: `GET <prefix>/static/manifest.json` answers
`{ "marked": "marked@18.3.0.js", … }` (roles `marked`, `dompurify`, `highlight`,
`katex`, `katex.css`, `mermaid`) and `GET <prefix>/static/<file>` serves each file
with a long immutable cache. If the list cannot be read the page falls back to a
plain renderer.


Attached files and the files an agent shows live in one folder the proxy keeps
(on the agent's disk, `/opt/webchat-files`); the page never talks to the
site's own file store.

| Method and path (after the prefix) | Request | Response |
|---|---|---|
| `GET /api/files` | – | `{ "files": [{ "name", "path", "size", "modified" }] }`, newest first; `name` may carry a folder (`out/chart.png`) |
| `POST /api/files` | multipart form, one file in `file`, at most 10 MB | `{ "name", "path", "size", "modified" }`; a name never has spaces; the answer's `name` is `<folder>/<name>` |
| `GET /api/files/{name}` | – | the file's bytes; 404 once it was deleted to make room |

The message carries a file as `@<folder>/<name>` (the file
`/opt/webchat-files/<folder>/<name>` on the agent's disk; every upload gets a
folder of its own, so a name is never reused and an old link never shows another file); the agent shows a file by copying it into
`/opt/webchat-files/out/` and linking `sandbox:/opt/webchat-files/out/name`.

The sign-in corner at the foot of the chat list is trip2g's own
(`defaultTemplate.UserSpaceScripts()`); it also holds the theme toggle.

## Extend

Everything is in `_layouts/webchat.html`; `_webchat/README.md` maps each part
(colours, columns, chat, streaming, markdown, file list, preview, upload,
attach) to the code. Two rules:

- trip2g's template engine (Jet) parses the whole file, the script included.
  Never write two opening curly braces in a row, or an opening curly brace
  followed by a star, outside the template calls already there.
- Never put text from a message or a file name into `innerHTML`. The page runs
  with the admin's session; use the `el(...)` helper or `textContent`.

## Tests

`tests/page.test.mjs` loads the real layout in jsdom with a stubbed API and the
libraries the proxy serves, and renders injection payloads (raw HTML, styles, forms,
remote pictures, `..` in file paths). `tests/view.test.mjs` feeds the frame layout
hostile trees (other sites, `javascript:`, depth bombs, huge JSON, unknown types,
messages from other origins); `tests/parts.test.mjs` covers the three parts, `tests/notes.test.mjs` that the page and its parts open without a site sign-in, the
`#session=` address, the `view` block and the open frames sent with a message.
Run them with jsdom 24 and the library directory of the proxy:

```sh
LIBS_DIR=<webchatproxy>/internal/static/files NODE_PATH=<dir with jsdom@24>/node_modules \
  node --test tests/*.test.mjs
```
