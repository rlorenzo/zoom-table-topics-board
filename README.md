# Table Topics

Run **Table Topics** in a video meeting, in your browser or from one local
command. The board rolls a random person who has not gone yet and lets you hand
them a prompt, which then fills the screen for the whole room. Run it locally
and it also reads your Zoom Participants panel automatically. Screen-share the
browser tab and everyone sees who is up and what they have been asked.

One process, one command. No Node, no Zoom account, no credentials, nothing
saved on a server.

<p align="center">
  <video src="https://github.com/user-attachments/assets/ff7c856f-1bef-4aea-9868-7e4fb2b1ce40" poster="https://raw.githubusercontent.com/rlorenzo/zoom-table-topics-board/main/docs/reveal.png" autoplay loop muted playsinline controls width="860"></video>
</p>
<p align="center"><em>Load the sample meeting, roll a name under the spotlight,
hand them a prompt, and put it up for the room.</em></p>

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/board.png" alt="The host's control board" width="100%"><br>
      <em>The host's control board: a calm, light surface to queue people and prompts.</em>
    </td>
    <td width="50%" valign="top">
      <img src="docs/focus.png" alt="A topic prompt filling the screen" width="100%"><br>
      <em>The chosen prompt fills the screen for the whole room to read.</em>
    </td>
  </tr>
</table>

## Use it in your browser (no install)

A hosted version runs at
**<https://rlorenzo.github.io/zoom-table-topics-board/>**. It is the same board,
running entirely in your browser: no install, no Python, and nothing sent to a
server. Open it, screen-share the tab, and you are ready.

In the hosted version you add participants by hand (manual mode), and your topics
still save in your browser (localStorage) exactly like the local app, so a reload
or your next meeting pre-fills them.

The one thing the hosted version cannot do is auto-read Zoom's Participants
panel, because a browser tab cannot see another app's window. If you want the
roster filled for you automatically, run it locally (see [Quick start](#quick-start))
and the board reads Zoom for you. In short: hosted is a zero-setup manual board
for anyone, and local is that same board plus Zoom auto-read.

## Quick start

```bash
uv sync
uv run board.py
```

Open <http://localhost:3000> and screen-share that browser tab. That is the
whole setup.

- On **macOS** (with Accessibility granted) or **Windows** (with the bundled
  UIA backend), the board reads Zoom's Participants panel every few seconds and
  fills the roster for you.
- **Anywhere else**, or without permission, it runs in manual mode: type names
  in yourself. The board looks and works the same either way.

## How it works

1. **Build your topics.** Add a prompt (a headline plus optional details), one at
   a time or pasted in as a block. Topics are saved in your browser, so a reload
   or your next meeting pre-fills them. Nothing is stored on a server, and
   nothing is shared automatically.
2. **Pick someone.** Hit *Pick next participant*. The board rolls a random person
   who has not answered yet — the host included, since they are a full
   participant (anyone can sit out via the pause toggle on their name). Do not
   like the draw? Pick again.
3. **Hand them a topic.** Click an open topic, or hit *Surprise me* for a
   Press-Your-Luck spin that lands on a random one. The topic locks to that
   person and the screen goes full-screen with their name, the prompt, and any
   details, sized to read from across the room.
4. **Mark it done.** When they finish, hit *Done*. The topic grays out with their
   name, and you are back on the board to pick the next person.
5. **Vote for the best.** Once two people have spoken, *Vote for best speaker*
   opens [Show of Hands](https://showhands.rexlorenzo.com) in a new tab and
   creates a poll of everyone who spoke, with a QR code and a 4-letter code for
   the room. A poll holds 12 names, so if more than 12 people spoke, the link
   opens the Show of Hands form prefilled with the first 12 instead, and you
   choose who goes on the ballot before creating it. Results stay hidden until
   the poll closes, when you close it or after an hour. Speakers' names go to
   Show of Hands, where anyone with the code or link can see the poll, names
   included, until it is deleted 24 hours after that hour is up.

State lives for the meeting only. *New round* clears assignments and starts a
fresh round with the same topics and roster.

If the board dies mid-meeting — a crash, a closed terminal, a laptop asleep —
the next `uv run board.py` offers to pick up where you left off:

```text
  Resume session from 7:42 PM — 3 of 9 already gone? [Y/n]
```

Say no and it starts clean. This is crash recovery only: quitting normally with
Ctrl-C clears the saved session, and one more than a few hours old is never
offered, so nothing carries over between meetings. Pass `--no-resume` to skip
the question entirely.

## Auto-reading Zoom on macOS

Auto-read uses pyobjc and the macOS Accessibility permission. Both are installed
by `uv sync`. Then:

1. Grant Accessibility permission to the app you run this **from** (Terminal or
   iTerm), in **System Settings > Privacy & Security > Accessibility**.
2. Reopen that terminal so the new permission takes effect.
3. Start your meeting, open the Participants panel, then run `uv run board.py`.

Zoom's accessibility tree is undocumented and shifts between versions, so if names
do not appear, tune the matcher:

```bash
uv run board.py --anchor-regex 'participants|attendees' --debug
```

Known limits: virtualized participant lists may only expose the names currently
scrolled into view, and dial-in callers sometimes show up as phone numbers.

## Auto-reading Zoom on Windows

Windows auto-read uses UI Automation via the `uiautomation` package, which
`uv sync` installs for you. No extra permission prompt is needed.

## Manual mode (no setup)

Want to skip Zoom reading entirely, or running somewhere without the
accessibility backend? Add people by hand and pass `--no-ax`:

```bash
uv run board.py --no-ax
```

## CLI flags

| Flag | Default | Meaning |
| --- | --- | --- |
| `--port` | `3000` | Port for the local web UI |
| `--interval` | `5.0` | Seconds between Zoom panel reads |
| `--no-ax` | off | Manual entry only; never read Zoom |
| `--anchor-regex` | `participant` | Regex that locates the participants subtree |
| `--exclude` | (none) | Extra comma-separated terms to drop from names |
| `--min-len` | `2` | Minimum length for a string to count as a name |
| `--debug` | off | Print reader diagnostics to stderr |
| `--no-resume` | off | Always start fresh; never offer to restore an interrupted run |

## Design

The board is styled to match the **Toastmasters International** brand (Loyal
Blue, Happy Yellow, Montserrat and Source Sans 3), so it feels at home in a club
meeting. It is not an official Toastmasters product and does not use the
Toastmasters logo. The visual system is documented in
[`DESIGN.md`](DESIGN.md); the product direction lives in [`PRODUCT.md`](PRODUCT.md).

## Development

```bash
uv sync --dev
uv run pre-commit install                       # commit-stage git hooks
uv run pre-commit install --hook-type pre-push  # push-stage git hooks
uv run pytest          # tests
uv run ruff check .    # lint
uv run ty check        # type-check
uv run pre-commit run --all-files
```

Front-end checks and the demo recorder use Node:

```bash
npm install
npm test                          # vp test (vitest) unit tests
npm run check                     # lint + html-validate + coverage + dead code
npm run record:demo               # rewrites docs/demo.webm from a scripted run
```

The recorder also needs Chromium and ffmpeg available once:

```bash
npx playwright install chromium   # records the flow
brew install ffmpeg               # transcodes the capture to VP9 (or apt/choco)
```

## Credits

The Zoom-reading engine (accessibility scraping, name cleaning, host detection,
and the HTTP plus Server-Sent-Events server pattern) is shared in spirit with its
sibling project, the [Zoom Icebreaker tracker](https://github.com/rlorenzo/zoom-icebreaker).
