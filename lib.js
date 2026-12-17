// Pure, DOM-free helpers shared by the UI (app.js) and the unit tests.
// Nothing here touches the live DOM or runs on import, so it's safe to import
// directly in Node/jsdom — that's what makes it unit-testable in isolation.

// ---- formatters --------------------------------------------------
export const fmtTime = (ts) =>
  new Date(ts).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });

const HTML_ESCAPES = { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" };

export function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => HTML_ESCAPES[c]);
}

// ---- paste parsing -----------------------------------------------
// Leading list markers from wherever the host drafted their topics: "1." /
// "1)" / "(1)" numbering from Notes or Word, and "-" / "*" / "+" / "•" bullets.
// Hosts paste from a document, and the marker is the document's formatting, not
// part of the prompt -- left in, it gets read out to the room on the focus
// screen. Stripped here rather than at the input, so it applies to a pasted
// block and a re-seeded localStorage set alike.
//
// Deliberately not touched: a bare "1976" or "3 wishes" opening a real prompt
// has no trailing separator, and a lone "-" with nothing after it isn't a
// marker, it's the whole line.
const LIST_MARKER = /^\s*(?:\(?\d{1,3}[.)]|[-*+•‣▪])\s+/;

// One topic per line; the first "|" splits "headline | details". Blank lines
// and entries with no headline are dropped.
export function parsePaste(text) {
  return text
    .split("\n")
    .map((line) => line.replace(LIST_MARKER, "").trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.indexOf("|");
      if (i === -1) return { headline: line, details: "" };
      return {
        headline: line.slice(0, i).trim(),
        details: line.slice(i + 1).trim(),
      };
    })
    .filter((t) => t.headline);
}

// ---- speaker initials (focus-view avatar) ------------------------
// Up to two letters from a display name: first letters of the first and last
// word ("Diego Santos" -> "DS", "Maya" -> "M"). Falls back to the first
// alphanumeric character, then to a dot so the avatar is never blank.
export function initials(name) {
  const words = String(name || "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (!words.length) return "·";
  const pick = words.length === 1 ? [words[0]] : [words[0], words[words.length - 1]];
  const letters = pick.map((w) => [...w].find((c) => /[\p{L}\p{N}]/u.test(c)) || "").join("");
  return (letters || "·").toUpperCase();
}

// ---- pick eligibility --------------------------------------------
// The random roll's candidate names: present, not yet answered, and not opted
// out (excluded). The host is included — a full participant. Mirrors the
// server-side pool.
export function eligibleNames(s) {
  return s.participants.filter((p) => p.present && !p.answered && !p.excluded).map((p) => p.name);
}

// ---- best-speaker poll (Show of Hands) ---------------------------
// Everyone who has spoken this round, including people who have since left.
// Labels are pre-sanitized so Show of Hands' sanitizeText leaves them unchanged:
// "<" and ">" are dropped (not whole tags, so "<Alex>" stays "Alex" instead of
// vanishing), control characters removed, whitespace collapsed, 80-char cap. A
// name shared by two speakers gets their topic appended, and any label that
// still collides gets a " (2)" counter, so every speaker gets a distinct option.
export function spokenNames(s) {
  const spoke = s.participants.filter((p) => p.answered);
  const clean = (t) =>
    String(t)
      .normalize("NFC") // "José" typed precomposed or decomposed is one name
      // oxlint-disable-next-line no-control-regex -- mirrors Show of Hands' sanitizer
      .replace(/[<>\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f-\u009f]/g, "")
      .replace(/\s+/g, " ")
      .trim();
  // Cut on a code point boundary: a split emoji's lone high surrogate becomes
  // U+FFFD in the URL, which could make two distinct labels identical.
  const fit = (t, max = OPTION_MAX) =>
    t
      .slice(0, max)
      .replace(/[\uD800-\uDBFF]$/, "")
      .trim();
  const counts = new Map();
  for (const p of spoke) counts.set(clean(p.name), (counts.get(clean(p.name)) || 0) + 1);
  const seen = new Set();
  return spoke.map((p) => {
    const name = clean(p.name) || "Speaker";
    const t =
      counts.get(clean(p.name)) > 1 &&
      s.topics.find((x) => x.status === "done" && x.assignee?.id === p.id);
    const base = fit(t ? clean(`${name} – ${t.headline}`) : name);
    let label = base;
    for (let n = 2; seen.has(label); n++) {
      label = `${fit(base, OPTION_MAX - ` (${n})`.length)} (${n})`;
    }
    seen.add(label);
    return label;
  });
}

// Show of Hands' own limits (OPTIONS_MAX and OPTION_MAX in its validation.ts).
export const POLL_MAX = 12;
const OPTION_MAX = 80;

// A link that opens Show of Hands and creates the poll there, so the host owns
// it and can close it. Names ride in the fragment, which browsers never send to
// the server. Results stay hidden until the host closes the poll. An overfull
// round only prefills the form, so no poll is created with someone silently cut.
export function bestSpeakerPollUrl(names) {
  const params = new URLSearchParams([
    ["q", "Who gave the best Table Topics speech?"],
    ...names.slice(0, POLL_MAX).map((name) => ["o", name]),
    ["results", "after_close"],
    ["expiry", "1h"],
  ]);
  if (names.length <= POLL_MAX) params.append("create", "1");
  return `https://showhands.rexlorenzo.com/#${params}`;
}

// ---- localStorage: the host's topic set (no server persistence) --
// Exported so tests seed the same key the loader reads — a version bump here
// can't silently leave tests writing to a dead key.
export const TOPICS_STORAGE_KEY = "tabletopics.topics.v1";

export function loadStoredTopics() {
  try {
    const raw = localStorage.getItem(TOPICS_STORAGE_KEY);
    if (!raw) return [];
    const arr = JSON.parse(raw);
    if (!Array.isArray(arr)) return [];
    return arr
      .map((t) => ({
        headline: String(t?.headline || "").trim(),
        details: String(t?.details || "").trim(),
      }))
      .filter((t) => t.headline);
  } catch {
    return [];
  }
}

export function saveStoredTopics(topics) {
  try {
    const slim = topics.map((t) => ({ headline: t.headline, details: t.details || "" }));
    localStorage.setItem(TOPICS_STORAGE_KEY, JSON.stringify(slim));
  } catch {
    /* private mode / quota — non-fatal */
  }
}

export function clearStoredTopics() {
  try {
    localStorage.removeItem(TOPICS_STORAGE_KEY);
  } catch {
    /* ignore */
  }
}

// ---- localStorage: the first-run flag ----------------------------
// Set once the host has either tried the demo or chosen to set up their own
// board, so the welcome screen never nags on later visits.
const ONBOARDED_KEY = "tabletopics.onboarded.v1";

export function loadOnboarded() {
  try {
    return localStorage.getItem(ONBOARDED_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveOnboarded() {
  try {
    localStorage.setItem(ONBOARDED_KEY, "1");
  } catch {
    /* private mode / quota — non-fatal */
  }
}

// Whether to show the first-run welcome: only on a genuinely cold start (no
// topics and no one in the room), when the host hasn't onboarded yet and a
// demo isn't already running. `reopened` is the host asking for it back from
// the footer, which works on any board.
export function showWelcome(s, onboarded, reopened = false) {
  if (s.demo) return false;
  return reopened || (!onboarded && s.topics.length === 0 && s.participants.length === 0);
}

// ---- localStorage: surprise mode (hide topics until picked) ------
// A host-only display preference, kept in this browser like the onboarded flag
// and consulted at render time. When on, open topics are masked on the board
// and in the picking grid; the text is revealed only once a topic is picked.
const CONCEAL_KEY = "tabletopics.conceal.v1";

export function loadConceal() {
  try {
    return localStorage.getItem(CONCEAL_KEY) === "1";
  } catch {
    return false;
  }
}

export function saveConceal(on) {
  try {
    if (on) localStorage.setItem(CONCEAL_KEY, "1");
    else localStorage.removeItem(CONCEAL_KEY);
  } catch {
    /* private mode / quota — non-fatal */
  }
}

// Whether a topic's text should be masked right now: surprise mode is on AND the
// topic hasn't been picked yet (still "open"). Active/done topics always show —
// they've already been revealed to the room.
export function isConcealed(status, conceal) {
  return !!conceal && status === "open";
}

// ---- view / board decision logic ---------------------------------
// Which top-level view a snapshot maps to: focus > picking > board.
export function nextView(s) {
  if (s.activeTopicId) return "focus";
  if (s.selected) return "picking";
  return "board";
}

// The id of the single topic that flipped to "done" between two snapshots, so
// the board can play a one-shot celebration. null if zero or more than one did.
export function newlyDoneId(prevTopics, topics) {
  const wasDone = new Set((prevTopics || []).filter((t) => t.status === "done").map((t) => t.id));
  const nowDone = topics.filter((t) => t.status === "done" && !wasDone.has(t.id));
  return nowDone.length === 1 ? nowDone[0].id : null;
}

// The pick-button hint: distinguishes "round finished" from "everyone benched"
// from "room still empty" rather than keying off whether topics exist.
// `sittingOut` counts present, unanswered people who opted out — when they're
// the reason the pool is empty, point the host at the sit-out toggles instead
// of claiming the room is empty or the round is over.
export function pickHint({ toGo, answered, hasOpen, sittingOut }) {
  if (toGo === 0 && sittingOut > 0) return "Everyone still to go is sitting out.";
  if (toGo === 0 && answered > 0) return "Everyone has had a topic.";
  if (toGo === 0) return "Add people to the room first.";
  if (!hasOpen) return "Add an open topic to pick.";
  return "";
}

// The "N open · M done" topics subhead (empty until there are topics).
export function topicAux({ tTotal, openCount, tDone }) {
  return tTotal ? `${openCount} open · ${tDone} done` : "";
}

// ---- class-list builders -----------------------------------------
export function cardClass(status, choose, lockedOut) {
  return ["card", status, choose ? "choose" : "", lockedOut ? "locked-out" : ""]
    .filter(Boolean)
    .join(" ");
}

export function chipClass(p) {
  return [
    "chip",
    p.answered ? "answered" : "",
    p.excluded ? "excluded" : "",
    p.present ? "" : "left",
  ]
    .filter(Boolean)
    .join(" ");
}
