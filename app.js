import { createEngine } from "./engine.js";
import {
  bestSpeakerPollUrl,
  cardClass,
  chipClass,
  clearStoredTopics,
  eligibleNames,
  escapeHtml,
  fmtTime,
  initials,
  isConcealed,
  loadConceal,
  loadOnboarded,
  loadStoredTopics,
  newlyDoneId,
  nextView,
  parsePaste,
  pickHint,
  POLL_MAX,
  saveConceal,
  saveOnboarded,
  saveStoredTopics,
  showWelcome,
  spokenNames,
  topicAux,
} from "./lib.js";

// ---- icons (inline so a single file ships) -----------------------
const ICON_X = `<svg viewBox="0 0 16 16" width="12" height="12" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8"/></svg>`;
const ICON_EDIT = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 2.5l2.5 2.5M9.5 4L3 10.5V13h2.5L12 6.5z"/></svg>`;
const ICON_TRASH = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 4.5h10M6 4.5V3h4v1.5M5 4.5l.6 8h4.8l.6-8"/></svg>`;
const ICON_REOPEN = `<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8a5 5 0 1 1 1.5 3.5M3 8V5M3 8h3"/></svg>`;
const ICON_DONE = `<svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8.5l3 3 7-7"/></svg>`;
const ICON_PERSON = `<svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8" cy="5" r="2.5"/><path d="M3.5 13a4.5 4.5 0 0 1 9 0"/></svg>`;
const ICON_DOT = `<svg class="ic" viewBox="0 0 16 16" aria-hidden="true"><circle cx="8" cy="8" r="3.2" fill="currentColor"/></svg>`;
const ICON_OPEN = `<svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true"><circle cx="8" cy="8" r="4.5"/></svg>`;
// Surprise-mode mask: an eye with a slash, shown in place of a hidden headline.
const ICON_HIDDEN = `<svg class="ic" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 8s2.2-4 6-4 6 4 6 4-2.2 4-6 4-6-4-6-4z"/><circle cx="8" cy="8" r="1.6"/><path d="M3 13L13 3"/></svg>`;
// Sit-out toggle uses calm media-player semantics: pause a person to bench them
// from the roll, press play to bring them back. Pause doubles as the "sitting
// out" state icon on a benched chip. Deliberately neutral, never the danger hue.
const ICON_PAUSE = `<svg class="ic" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><rect x="4.6" y="3.5" width="2.3" height="9" rx="1"/><rect x="9.1" y="3.5" width="2.3" height="9" rx="1"/></svg>`;
const ICON_PLAY = `<svg class="ic" viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><path d="M5 3.9v8.2a1 1 0 0 0 1.52.85l6.83-4.1a1 1 0 0 0 0-1.7L6.52 3.05A1 1 0 0 0 5 3.9z"/></svg>`;

const $ = (id) => document.getElementById(id);
// One MediaQueryList, read on every render; it tracks the OS setting live.
const REDUCED_MOTION = window.matchMedia("(prefers-reduced-motion: reduce)");
const reduceMotion = () => REDUCED_MOTION.matches;

// ---- API ---------------------------------------------------------
// One app.js, two transports. With a backend present (uv run board.py) we POST
// to /api/* and stream snapshots over SSE, preserving Zoom auto-read. Served
// statically (GitHub Pages) we drive a local engine.js with no network at all.
// The transport is chosen asynchronously at startup (we probe for a backend).
// Until it resolves, posts buffer on this promise instead of dropping, so an
// early click during the probe still reaches the engine/server; once resolved,
// the same expression flushes on the next microtask.
let markTransportReady;
const transportReady = new Promise((resolve) => {
  markTransportReady = resolve;
});
const post = (url, body) => transportReady.then((t) => t.post(url, body));

// Post and report success, so form handlers can keep the user's typed input
// when a request fails (server restart, network drop) instead of clearing it
// optimistically. The local transport resolves with no Response => success.
async function postOk(url, body) {
  try {
    const res = await post(url, body);
    return !res || res.ok;
  } catch {
    return false;
  }
}

// ---- state cache -------------------------------------------------
let state = {
  startedAt: Date.now(),
  participants: [],
  topics: [],
  selected: null,
  activeTopicId: null,
};

// ---- localStorage seed guard (topic storage lives in lib.js) -----
let seededThisLoad = false;

// Whether this browser has seen the first-run welcome. Held in memory so a
// dismiss re-renders instantly; mirrored to localStorage so it sticks.
let onboarded = loadOnboarded();

// True while the host has the welcome open again via the footer button.
let welcomeReopened = false;

// Surprise mode: when on, open topics are masked on the board and in the
// picking grid, and revealed only once picked. A host-only display preference,
// held in memory (like onboarded) and mirrored to localStorage so it sticks.
let conceal = loadConceal();

// ====================================================================
//  RENDER  — derive the active view purely from snapshot state.
//    activeTopicId != null  -> FOCUS
//    selected != null       -> PICKING
//    else                   -> BOARD
// ====================================================================
// The id of a topic that just transitioned to "done" this snapshot, so the
// board can give it a one-shot completion animation.
let justDoneId = null;

// Completion firework: a spark burst in the Toastmasters palette erupting from
// the finished card. Pure DOM, no library; particles self-remove.
const BURST_COLORS = ["#f2df74", "#f6e58a", "#006094", "#004165", "#772432", "#ffffff"];

// A spark burst + shockwave ring centered on (ox, oy). Pure DOM; particles
// self-remove. `scale` widens the spread for bigger moments (the reveal).
function spawnBurst(ox, oy, { count = 26, scale = 1 } = {}) {
  const layer = document.createElement("div");
  layer.className = "celebrate-layer";

  const ring = document.createElement("div");
  ring.className = "celebrate-ring";
  ring.style.left = `${ox}px`;
  ring.style.top = `${oy}px`;
  layer.appendChild(ring);

  for (let i = 0; i < count; i++) {
    const bit = document.createElement("i");
    bit.className = `celebrate-bit${i % 3 === 0 ? " spark" : ""}`;
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const dist = (95 + Math.random() * 160) * scale;
    const tx = Math.cos(angle) * dist;
    const ty = Math.sin(angle) * dist + dist * 0.35; // slight gravity bias
    const size = 6 + Math.random() * 7;
    bit.style.left = `${ox}px`;
    bit.style.top = `${oy}px`;
    bit.style.width = bit.style.height = `${size.toFixed(1)}px`;
    bit.style.background = BURST_COLORS[i % BURST_COLORS.length];
    bit.style.setProperty("--tx", `${tx.toFixed(1)}px`);
    bit.style.setProperty("--ty", `${ty.toFixed(1)}px`);
    bit.style.setProperty("--rot", `${(Math.random() * 540 - 270).toFixed(0)}deg`);
    bit.style.setProperty("--dur", `${(950 + Math.random() * 550).toFixed(0)}ms`);
    bit.style.setProperty("--delay", `${(Math.random() * 70).toFixed(0)}ms`);
    layer.appendChild(bit);
  }

  document.body.appendChild(layer);
  setTimeout(() => layer.remove(), 1800);
}

// Completion firework from the just-finished card.
function celebrateCard(cardEl) {
  if (reduceMotion()) return;
  const rect = cardEl.getBoundingClientRect();
  spawnBurst(rect.left + rect.width / 2, rect.top + rect.height * 0.42);
}

// The reveal landing: a wider burst erupts from the settled name as the
// spotlight blooms, so the pick feels like an entrance, not just a label.
function celebrateReveal() {
  if (reduceMotion()) return;
  const rect = $("shuffleName").getBoundingClientRect();
  spawnBurst(rect.left + rect.width / 2, rect.top + rect.height / 2, { count: 34, scale: 1.3 });
}

// Leaving the picking view: tear down any in-flight reveal so re-picking the
// same person later (e.g. after Cancel) still triggers a fresh shuffle.
function resetReveal() {
  clearShuffle();
  clearTopicRoll();
  $("stage").classList.remove("lit");
  lastSelectedId = null;
  revealActive = false;
  settledId = null; // nothing is painted any more, so the next settle must run
}

// Monotonic render counter: a view transition applies its snapshot in an async
// callback, so without this guard a newer snapshot rendered in the meantime
// would be overwritten by the older, queued one.
let renderSeq = 0;

function render(s) {
  const prev = state;
  // Cinematic handoff: when a topic is assigned (picking -> focus), morph the
  // big settled name into the focus-view hero via the View Transitions API, so
  // the spotlight visibly "follows" the speaker. Falls back to a plain switch
  // where the API is missing or motion is reduced.
  const morph =
    nextView(prev) === "picking" &&
    nextView(s) === "focus" &&
    typeof document.startViewTransition === "function" &&
    !reduceMotion();
  const seq = ++renderSeq;
  if (morph) {
    document.startViewTransition(() => {
      if (seq === renderSeq) applyRender(s, prev);
    });
  } else {
    applyRender(s, prev);
  }
}

// True until the first snapshot lands. The boot-time placeholder state has no
// topics, so diffing the first real snapshot against it would replay a "just
// done" celebration for work finished long before this page load.
let firstSnapshot = true;

function applyRender(s, prev) {
  state = s;

  // A single topic flipping to done (host hit "Done") gets a celebration.
  const done = firstSnapshot ? null : newlyDoneId(prev.topics, s.topics);
  firstSnapshot = false;
  if (done) justDoneId = done;

  const view = nextView(s);
  $("board").hidden = view !== "board";
  $("stage").hidden = view !== "picking";
  $("focus").hidden = view !== "focus";

  if (view !== "picking") resetReveal();

  RENDERERS[view](s);

  // Persist the topic set whenever it changes, and one-time re-seed
  // from localStorage if the server starts empty.
  syncTopicStorage(s);
}

// Hidden/shown above; this maps the resolved view to its renderer.
const RENDERERS = { board: renderBoard, picking: renderPicking, focus: renderFocus };

// ---- topic localStorage sync + one-time re-seed ------------------
// The serialized form of the last set written to localStorage, so identical
// snapshots (roster churn re-broadcasts constantly) skip the synchronous write.
let lastSavedTopics = null;

function syncTopicStorage(s) {
  // Sample topics live only on the server: never mirror them into the host's
  // saved set. Re-arm the seed guard so exiting the demo re-seeds the saved
  // topics onto the emptied board instead of overwriting them with [] — a demo
  // must never cost the host their stored topic set.
  if (s.demo) {
    seededThisLoad = false;
    return;
  }

  const serverTopics = s.topics.map((t) => ({ headline: t.headline, details: t.details || "" }));

  if (!seededThisLoad) {
    // First non-demo snapshot (page load, or just after a demo). If the server
    // is empty, re-seed it once from whatever this browser remembered;
    // otherwise adopt the server set.
    seededThisLoad = true; // guard before the async call to avoid loops
    if (serverTopics.length === 0) {
      const stored = loadStoredTopics();
      if (stored.length > 0) {
        post("/api/topics", { topics: stored, replace: false });
      }
      return; // don't clobber the cache mid-reseed
    }
  }

  // After the initial seed, mirror the server's set on every change —
  // INCLUDING when it becomes empty — so deleting the last topic isn't
  // resurrected from a stale cache on the next reload.
  const serialized = JSON.stringify(serverTopics);
  if (serialized !== lastSavedTopics) {
    saveStoredTopics(serverTopics);
    lastSavedTopics = serialized;
  }
}

// ---- topic card markup (shared by board + picking choices) -------
function cardStatusTag(t) {
  if (t.status === "done") return `<span class="status-tag">${ICON_DONE}Done</span>`;
  if (t.status === "active") return `<span class="status-tag">${ICON_DOT}On now</span>`;
  return `<span class="status-tag">${ICON_OPEN}Open</span>`;
}

// The detail is a surprise: hidden on open cards, revealed only once the topic
// is chosen (the focus view, and afterward on the done/active card).
function cardDetails(t) {
  return t.details && t.status !== "open" ? `<div class="dt">${escapeHtml(t.details)}</div>` : "";
}

// In surprise mode an open topic's text stays masked until it's picked, so the
// screen-shared board (and the picking grid) give nothing away in advance. The
// real headline is never emitted into the DOM for a concealed card.
function cardHeadline(t, opts) {
  if (!isConcealed(t.status, conceal)) {
    return `<div class="hl">${escapeHtml(t.headline)}</div>`;
  }
  const tag = opts.pos ? ` #${opts.pos}` : "";
  return `<div class="hl hl-hidden">${ICON_HIDDEN}<span>Hidden topic${tag}</span></div>`;
}

function cardAssignee(t) {
  return t.assignee
    ? `<div class="assignee">${ICON_PERSON}<span class="who">${escapeHtml(t.assignee.name)}</span></div>`
    : "";
}

// Open cards (board only) get edit + remove — never in pick "choose" mode.
function cardTools(t, opts) {
  if (opts.pickMode || t.status !== "open") return "";
  return (
    `<div class="card-tools">` +
    `<button class="tool" type="button" data-act="edit" data-tid="${t.id}" aria-label="Edit topic">${ICON_EDIT}</button>` +
    `<button class="tool danger" type="button" data-act="remove-topic" data-tid="${t.id}" aria-label="Remove topic">${ICON_TRASH}</button>` +
    `</div>`
  );
}

// Done/active cards get a reopen link — never in pick "choose" mode.
function cardReopen(t, opts) {
  if (opts.pickMode || t.status === "open") return "";
  return `<button class="reopen-link" type="button" data-act="reopen" data-tid="${t.id}">${ICON_REOPEN}<span>Reopen</span></button>`;
}

function topicCard(t, opts = {}) {
  const choose = !!opts.choose && t.status === "open";
  const lockedOut = !!opts.pickMode && t.status !== "open";
  const masked = isConcealed(t.status, conceal);
  const inner =
    cardStatusTag(t) +
    cardHeadline(t, opts) +
    cardDetails(t) +
    cardAssignee(t) +
    cardReopen(t, opts);
  const cls = cardClass(t.status, choose, lockedOut) + (masked ? " concealed" : "");
  if (choose) {
    // A real button so it's keyboard-operable; click assigns the topic. When
    // masked, name it for screen readers since the visible text is a placeholder.
    const label = masked
      ? ` aria-label="Hidden topic${opts.pos ? ` ${opts.pos}` : ""}, pick to reveal"`
      : "";
    return `<button class="${cls}" type="button" data-act="assign" data-tid="${t.id}"${label}>${inner}</button>`;
  }
  // Static card (board open/active/done, or picking locked-out).
  return `<div class="${cls}" data-tid="${t.id}">${cardTools(t, opts)}${inner}</div>`;
}

// ============================== BOARD ==============================
// One-shot celebration for the card that just flipped to done.
function celebrateNewlyDone(host) {
  if (!justDoneId) return;
  const doneCard = host.querySelector(`.card.done[data-tid="${justDoneId}"]`);
  justDoneId = null; // consume it — this render only
  if (!doneCard || reduceMotion()) return;
  requestAnimationFrame(() => {
    doneCard.classList.add("just-done");
    celebrateCard(doneCard);
  });
}

function renderBoard(s) {
  $("since").textContent = fmtTime(s.startedAt);

  // First-run welcome vs. running demo vs. normal board. The welcome only
  // shows on a cold start; the demo banner shows whenever sample data is live.
  const welcome = showWelcome(s, onboarded, welcomeReopened);
  $("board").classList.toggle("first-run", welcome);
  $("welcome").hidden = !welcome;
  $("demoBar").hidden = !s.demo;
  $("welcomeBtn").hidden = s.demo;

  const present = s.participants.filter((p) => p.present);
  const answered = present.filter((p) => p.answered).length;
  // "Still to go" is exactly the pick-eligible pool — one predicate, shared
  // with the shuffle reveal, so the count and the roll can never disagree.
  const toGo = eligibleNames(s).length;
  // Present, unanswered people who opted out: when they're why the pool is
  // empty, the hint should say "sitting out", not "room is empty".
  const sittingOut = present.filter((p) => !p.answered && p.excluded).length;
  const tDone = s.topics.filter((t) => t.status === "done").length;
  const tTotal = s.topics.length;
  const openCount = s.topics.filter((t) => t.status === "open").length;

  $("topicsAux").textContent = topicAux({ tTotal, openCount, tDone });

  const host = $("topicsHost");
  if (tTotal === 0) {
    host.innerHTML = `<div class="topic-empty">
           <h3>No topics yet</h3>
           <p>They live only in this browser. Add one, or paste a whole list at once.</p>
           <button class="btn" type="button" data-act="open-add">Add topics</button>
         </div>`;
  } else {
    host.innerHTML = `<div class="topics">${s.topics.map((t, i) => topicCard(t, { pos: i + 1 })).join("")}</div>`;
  }
  celebrateNewlyDone(host);

  renderRoster(s);
  renderBestPoll(s);

  // Primary CTA: toGo is exactly the pick-eligible pool (present, !answered, !excluded).
  const hasOpen = openCount > 0;
  $("pickBtn").disabled = toGo === 0 || !hasOpen;
  // The hint line under the CTA carries the live "still to go" count while a
  // round is in progress (the number is the one metric the host paces by);
  // otherwise it explains why the pick is unavailable.
  if (toGo > 0 && hasOpen) {
    $("pickHint").innerHTML = `<b>${toGo}</b> still to go`;
  } else {
    $("pickHint").textContent = pickHint({ toGo, answered, hasOpen, sittingOut });
  }
}

// A poll needs two names, and the demo's sample people shouldn't create a real one.
function renderBestPoll(s) {
  const names = spokenNames(s);
  const link = $("bestPollLink");
  link.hidden = s.demo || names.length < 2;
  if (!link.hidden) link.href = bestSpeakerPollUrl(names);
}

function rosterStateIcon(p) {
  if (!p.present) return ICON_DOT;
  if (p.answered) return `<span class="state-ic done">${ICON_DONE}</span>`;
  if (p.excluded) return `<span class="state-ic sitting">${ICON_PAUSE}</span>`;
  return `<span class="state-ic present">${ICON_OPEN}</span>`;
}

// The sit-out toggle: bench a present, not-yet-answered person from the random
// roll, or bring them back. The host gets one too (they're a full participant);
// only hidden for people who already had their turn. Pause = sit out, play =
// bring back; aria-pressed carries the on/off state.
function rosterSkipBtn(p) {
  if (!p.present || p.answered) return "";
  const name = escapeHtml(p.name);
  const label = p.excluded ? `Bring ${name} back in` : `Have ${name} sit out`;
  const icon = p.excluded ? ICON_PLAY : ICON_PAUSE;
  return (
    `<button class="skip" type="button" data-act="exclude" data-pid="${p.id}" ` +
    `aria-pressed="${p.excluded}" aria-label="${label}" title="${label}">${icon}</button>`
  );
}

function rosterChip(p) {
  // Clicking a present name manually selects them (host included). Someone who
  // already had their turn — or is sitting out — isn't selectable; same rule as
  // the random roll, and the server rejects it anyway.
  const canSelect = p.present && !p.answered && !p.excluded;
  const hostPill = p.is_host ? `<span class="host-pill">host</span>` : "";
  const nameBtn =
    `<button class="pick-name" type="button" ${canSelect ? "" : "disabled"} data-act="select" data-pid="${p.id}">` +
    rosterStateIcon(p) +
    `<span class="who">${escapeHtml(p.name)}</span>` +
    hostPill +
    `</button>`;
  // A calm "sitting out" tag (no strikethrough, no danger hue): the friendly
  // sibling of the "answered" state, signalling parked, not removed.
  const tag = p.excluded ? `<span class="chip-tag">Sitting out</span>` : "";
  const removeBtn = `<button class="x" type="button" data-act="remove-p" data-pid="${p.id}" aria-label="Remove ${escapeHtml(p.name)}">${ICON_X}</button>`;
  return `<span class="${chipClass(p)}">${nameBtn}${tag}${rosterSkipBtn(p)}${removeBtn}</span>`;
}

function renderRoster(s) {
  const roster = $("roster");
  if (!s.participants.length) {
    roster.innerHTML = `<div class="empty" style="width:100%">No one yet. Joins appear automatically, or add someone below.</div>`;
  } else {
    roster.innerHTML = s.participants.map(rosterChip).join("");
  }
  // The skip-icon legend only makes sense when at least one chip actually shows
  // a skip toggle (a present person who hasn't gone yet).
  const anySkippable = s.participants.some((p) => p.present && !p.answered);
  $("rosterLegend").hidden = !anySkippable;
}

// ============================= PICKING =============================
let shuffleTimer = null;
let shuffleTimeout = null;
let lastSelectedId = null;
let revealActive = false;

function clearShuffle() {
  if (shuffleTimer) {
    clearInterval(shuffleTimer);
    shuffleTimer = null;
  }
  if (shuffleTimeout) {
    clearTimeout(shuffleTimeout);
    shuffleTimeout = null;
  }
}

// ---- Press-Your-Luck topic randomizer -----------------------------
let topicRolling = false;
let topicRollTimer = null;

function clearTopicRoll() {
  if (topicRollTimer) {
    clearTimeout(topicRollTimer);
    topicRollTimer = null;
  }
  topicRolling = false;
  $("stage").classList.remove("rolling");
  $("randomTopicBtn").disabled = false;
  $("pickAgainBtn").disabled = false;
  document
    .querySelectorAll("#pickTopicsHost .card.flash, #pickTopicsHost .card.flash-final")
    .forEach((c) => {
      c.classList.remove("flash", "flash-final");
    });
}

// Hop a highlight across the open topic boxes, decelerate, land on a random
// open one, then assign it. Reduced motion skips straight to the pick.
function randomizeTopic() {
  if (topicRolling) return;
  const cards = [...document.querySelectorAll("#pickTopicsHost .card.choose")];
  if (!cards.length) return;
  startTopicRoll(cards, Math.floor(Math.random() * cards.length));
}

function startTopicRoll(cards, targetIdx) {
  const targetTid = cards[targetIdx].dataset.tid;
  const assign = () => {
    if (targetTid) post(`/api/topic/${targetTid}/assign`);
  };
  // Reduced motion or a single option: skip straight to the pick.
  if (reduceMotion() || cards.length === 1) return assign();

  topicRolling = true;
  $("stage").classList.add("rolling");
  $("randomTopicBtn").disabled = true;
  $("pickAgainBtn").disabled = true;

  const n = cards.length;
  const totalSteps = n * 2 + targetIdx + 1; // ~2 loops, then settle on target
  const minD = 70;
  const maxD = 360;
  let step = 0;

  const tick = () => {
    for (const c of cards) c.classList.remove("flash");
    const card = cards[step % n];
    card.classList.add("flash");
    step++;
    if (step >= totalSteps) {
      card.classList.add("flash-final");
      topicRollTimer = setTimeout(() => {
        topicRolling = false;
        assign();
      }, 520);
      return;
    }
    const t = step / totalSteps; // quadratic ease-out deceleration
    topicRollTimer = setTimeout(tick, minD + (maxD - minD) * t * t);
  };
  tick();
}

// Render the open topic cards as the choice grid. While a Press-Your-Luck roll
// animates, the grid is left in place so the highlight chase isn't wiped by an
// incoming snapshot.
function renderPickChoices(s) {
  const choices = s.topics
    .map((t, i) => topicCard(t, { pickMode: true, choose: t.status === "open", pos: i + 1 }))
    .join("");
  $("pickTopicsHost").innerHTML = s.topics.length
    ? `<div class="topics">${choices}</div>`
    : `<div class="empty" style="width:100%">No topics to assign. Cancel and add some first.</div>`;
  $("randomTopicBtn").disabled = !s.topics.some((t) => t.status === "open");
}

// Set by the roster's "select" action: the id the host picked by hand, awaiting
// the snapshot that confirms it. Cleared as soon as any selection lands, so it
// can never leak onto a later random roll.
let pendingManualPid = null;

// Whose name is currently painted in the settled state. settleReveal restarts
// the "flourish" pop every time it runs, and renderPicking runs on every
// snapshot — with the Zoom poller broadcasting every few seconds, re-settling
// an already-settled name made the spotlight pulse on a timer for the whole
// room. Tracked so a re-render only repaints when the selection actually
// changed.
let settledId = null;

// A brand-new selection plays the shuffle reveal; re-rendering onto an
// already-settled one (e.g. a topic was removed mid-pick) keeps the settled UI.
// A hand-picked person skips the roll and lands settled immediately.
function applyReveal(s, sel, isNew) {
  const manual = sel && sel.id === pendingManualPid;
  if (isNew) {
    pendingManualPid = null;
    // Re-picking after scrolling the topics: bring the name back into view.
    document.querySelector(".stage-mid").scrollTop = 0;
  }
  if (isNew && !manual) {
    startReveal(s, sel);
  } else if (isNew || (!revealActive && (sel ? sel.id : null) !== settledId)) {
    settleReveal(sel);
  }
}

function renderPicking(s) {
  const sel = s.selected;
  $("stagePool").textContent = "";
  if (!topicRolling) renderPickChoices(s);

  const isNew = sel && sel.id !== lastSelectedId;
  lastSelectedId = sel ? sel.id : null;
  applyReveal(s, sel, isNew);
}

// Size the spotlight name to its length so a long name doesn't overflow the
// stage (it's overflow:hidden, so the excess is clipped) and shove the topic
// choices off-screen. Short names keep the full dramatic display size; longer
// ones step down so the whole name and the choices stay on screen.
function fitShuffleName(name) {
  const n = (name || "").length;
  let size = ""; // default clamp from CSS — the largest, for short names
  if (n > 30) size = "clamp(1.7rem, 4.6vw, 3.1rem)";
  else if (n > 22) size = "clamp(2rem, 5.6vw, 3.8rem)";
  else if (n > 15) size = "clamp(2.3rem, 6.6vw, 4.6rem)";
  $("shuffleName").style.fontSize = size;
}

function startReveal(s, sel) {
  revealActive = true;
  clearShuffle();

  const nameEl = $("shuffleName");
  const label = $("shuffleLabel");
  const spark = $("spark");
  const banner = $("pickBanner");
  const choicesBox = $("pickChoices");

  // Reset staged elements.
  label.textContent = "Rolling…";
  label.style.visibility = "visible";
  spark.classList.remove("show");
  banner.classList.remove("show");
  choicesBox.classList.remove("show");
  nameEl.classList.remove("settled", "flourish");
  $("stage").classList.remove("lit"); // dim the spotlight while rolling
  fitShuffleName(sel.name);

  if (reduceMotion()) {
    // Skip straight to the settled name — motion is never the only carrier.
    settleReveal(sel);
    revealActive = false;
    return;
  }

  // Cycle through eligible names rapidly, then settle on the real pick.
  let pool = eligibleNames(s).filter((n) => n); // names only
  if (!pool.length) pool = [sel.name];
  nameEl.classList.add("cycling");

  let i = 0;
  const flash = () => {
    nameEl.textContent = pool[i % pool.length];
    i++;
  };
  flash();
  shuffleTimer = setInterval(flash, 70);

  // After ~1s, settle. Keep the handle so a rapid re-pick can cancel it —
  // an orphaned timeout would settle on the previous person mid-animation.
  shuffleTimeout = setTimeout(() => {
    shuffleTimeout = null;
    clearShuffle();
    settleReveal(sel, true);
    revealActive = false;
  }, 1000);
}

function settleReveal(sel, burst = false) {
  clearShuffle();
  const nameEl = $("shuffleName");
  const label = $("shuffleLabel");
  const spark = $("spark");
  const banner = $("pickBanner");
  const choicesBox = $("pickChoices");

  nameEl.classList.remove("cycling");
  nameEl.classList.add("settled");
  nameEl.textContent = sel ? sel.name : "";
  fitShuffleName(sel ? sel.name : "");
  if (!reduceMotion()) {
    // restart the pop animation
    nameEl.classList.remove("flourish");
    void nameEl.offsetWidth;
    nameEl.classList.add("flourish");
  }
  label.textContent = "It's";
  spark.classList.add("show");
  banner.innerHTML = sel ? `<b>${escapeHtml(sel.name)}</b> is up. Pick a topic.` : "";
  banner.classList.add("show");
  choicesBox.classList.add("show");
  $("stage").classList.add("lit"); // bloom the spotlight on the settled name
  settledId = sel ? sel.id : null;
  if (burst && sel) celebrateReveal();
}

// ============================== FOCUS ==============================
function renderFocus(s) {
  const t = s.topics.find((x) => x.id === s.activeTopicId);
  if (!t) return; // snapshot will correct itself
  const who = t.assignee ? t.assignee.name : "";
  $("focusName").textContent = who;
  $("focusInitials").textContent = who ? initials(who) : "";
  $("focusHeadline").textContent = t.headline;
  const dt = $("focusDetails");
  if (t.details) {
    dt.textContent = t.details;
    dt.hidden = false;
  } else {
    dt.textContent = "";
    dt.hidden = true;
  }
  // Stash active id on the buttons for the click handlers.
  $("focusDoneBtn").dataset.tid = t.id;
  $("focusBackBtn").dataset.tid = t.id;
}

// ====================================================================
//  EVENT WIRING
// ====================================================================

// ---- Board: primary CTA + reset + clear --------------------------
$("pickBtn").addEventListener("click", () => {
  if ($("pickBtn").disabled) return;
  post("/api/pick", {});
});
$("bestPollLink").addEventListener("click", (e) => {
  const leftOff = spokenNames(state).slice(POLL_MAX);
  if (
    leftOff.length &&
    !confirm(
      `A poll holds ${POLL_MAX} names. This leaves off: ${leftOff.join(", ")}. Open the poll form to review it before creating?`,
    )
  )
    e.preventDefault();
});
$("resetBtn").addEventListener("click", () => {
  if (
    confirm("Start a new round? Topics and the roster are kept; everyone becomes eligible again.")
  )
    post("/api/reset");
});
$("clearTopicsBtn").addEventListener("click", () => {
  if (!confirm("Clear all topics? This removes them from the board and your browser.")) return;
  clearStoredTopics();
  post("/api/topics", { topics: [], replace: true });
});

// ---- First-run welcome + demo mode -------------------------------
// Mark the welcome seen so it stays away until asked for; remembered across
// visits.
function markOnboarded() {
  onboarded = true;
  welcomeReopened = false;
  saveOnboarded();
}
// "Try a quick demo": the server seeds the sample meeting and the snapshot it
// broadcasts re-renders us into demo mode.
// On a reopened welcome there may be a live board behind it, which the demo wipes.
$("demoStartBtn").addEventListener("click", () => {
  if (
    (state.participants.length || state.topics.length) &&
    !confirm(
      "Start the demo? It clears the people and progress on this board. Your topics come back when you exit.",
    )
  )
    return;
  markOnboarded();
  post("/api/demo/start");
});
// "Set up my own board": no server change, so re-render the cached snapshot to
// drop the welcome and reveal the normal (empty) board.
$("demoSkipBtn").addEventListener("click", () => {
  const reopened = welcomeReopened;
  markOnboarded();
  renderBoard(state);
  if (reopened) $("welcomeBtn").focus();
});
$("welcomeBtn").addEventListener("click", () => {
  welcomeReopened = true;
  renderBoard(state);
  $("demoStartBtn").focus();
});
// "Exit demo": wipe the sample meeting back to a clean slate. Only sample data
// is at stake, so no confirm — keep it one click.
$("demoExitBtn").addEventListener("click", () => post("/api/demo/stop"));

// ---- Add-topic tabs ----------------------------------------------
function showTab(which) {
  const single = which === "single";
  $("tabSingle").classList.toggle("on", single);
  $("tabPaste").classList.toggle("on", !single);
  $("tabSingle").setAttribute("aria-selected", String(single));
  $("tabPaste").setAttribute("aria-selected", String(!single));
  $("singleForm").hidden = !single;
  $("pasteForm").hidden = single;
  if (!single) growPaste(); // size the box now that it's visible
}
$("tabSingle").addEventListener("click", () => showTab("single"));
$("tabPaste").addEventListener("click", () => showTab("paste"));

// The paste box grows to fit its content (up to a cap, then scrolls) so a long
// pasted list isn't hidden behind a short, fixed-height box and read as "cut
// off". Only meaningful while visible; CSS min-height handles the empty state.
const PASTE_MAX_H = 400;
function growPaste() {
  const ta = $("pasteBox");
  if (ta.hidden || !ta.offsetParent) return;
  ta.style.height = "auto";
  const borders = ta.offsetHeight - ta.clientHeight; // border-box: add borders back
  ta.style.height = `${Math.min(ta.scrollHeight + borders, PASTE_MAX_H)}px`;
}
$("pasteBox").addEventListener("input", growPaste);

// ---- Add-topic editor toggle (collapsed by default) --------------
function setAddOpen(open) {
  $("addArea").hidden = !open;
  $("addToggle").setAttribute("aria-expanded", String(open));
  $("addToggleLabel").textContent = open ? "Hide topic editor" : "Add or edit topics";
}
function openAddEditor() {
  setAddOpen(true);
  // Scroll to the section header so the jump down is visible, then focus the
  // first field without letting focus() yank the scroll to the input itself.
  $("addToggle").scrollIntoView({
    behavior: reduceMotion() ? "auto" : "smooth",
    block: "start",
  });
  $("hl").focus({ preventScroll: true });
}
$("addToggle").addEventListener("click", () => setAddOpen($("addArea").hidden));

// ---- Surprise mode toggle (hide topics until picked) -------------
// Reflect the saved preference, then re-render the board in place on change.
// The checkbox lives in the board's editor, so it's only reachable on the board.
$("concealTopics").checked = conceal;
$("concealTopics").addEventListener("change", (e) => {
  conceal = e.target.checked;
  saveConceal(conceal);
  renderBoard(state);
});

// ---- Add one topic -----------------------------------------------
// Inputs clear only after the post succeeds: clearing first would destroy the
// user's typed topic with no feedback if the request fails.
$("singleForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const headline = $("hl").value.trim();
  if (!headline) {
    $("hl").focus();
    return;
  }
  const details = $("dt").value.trim();
  if (!(await postOk("/api/topic", { headline, details }))) return;
  $("hl").value = "";
  $("dt").value = "";
  $("hl").focus();
});

// ---- Paste many ---------------------------------------------------
// The pasted list clears only after the post succeeds (same as the single
// form) — a failed request must not eat a whole prepared topic list.
$("pasteForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const topics = parsePaste($("pasteBox").value);
  const replace = $("pasteReplace").checked;
  if (!topics.length && !replace) {
    $("pasteBox").focus();
    return;
  }
  if (!(await postOk("/api/topics", { topics, replace }))) return;
  $("pasteBox").value = "";
  $("pasteReplace").checked = false;
  growPaste(); // shrink back now that it's empty
});

// ---- Roster: add / select / remove -------------------------------
$("rosterAddForm").addEventListener("submit", async (e) => {
  e.preventDefault();
  const input = $("rosterAddName");
  const name = input.value.trim();
  if (!name) return;
  if (!(await postOk("/api/participant", { name }))) return;
  input.value = "";
});

// ---- Picking: actions --------------------------------------------
$("pickAgainBtn").addEventListener("click", () => {
  if ($("pickAgainBtn").disabled) return;
  const ex = state.selected ? state.selected.id : null;
  post("/api/pick", ex ? { exclude: ex } : {});
});
$("pickCancelBtn").addEventListener("click", () => {
  // Stop any in-flight topic roll synchronously so its settle timer can't fire
  // a late /assign that overrides this cancel before the server roundtrip lands.
  clearTopicRoll();
  post("/api/pick/cancel");
});
$("randomTopicBtn").addEventListener("click", randomizeTopic);

// ---- Focus: done / back ------------------------------------------
$("focusDoneBtn").addEventListener("click", () => {
  const tid = $("focusDoneBtn").dataset.tid;
  if (tid) post(`/api/topic/${tid}/done`);
});
$("focusBackBtn").addEventListener("click", () => {
  const tid = $("focusBackBtn").dataset.tid;
  // Back from the focus view: reopen the topic but keep the same person up, so
  // we return to the topic list to pick a different one (not all the way out).
  if (tid) post(`/api/topic/${tid}/reopen`, { reselect: true });
});

// ---- Global click delegation (topic cards, roster chips) ---------
const CLICK_ACTIONS = {
  assign: (tid) => tid && post(`/api/topic/${tid}/assign`),
  reopen: (tid) => tid && post(`/api/topic/${tid}/reopen`),
  "remove-topic": (tid) => tid && confirm("Remove this topic?") && post(`/api/topic/${tid}/remove`),
  edit: (tid) => tid && editTopic(tid),
  select: (_tid, pid) => {
    if (!pid) return;
    // The host chose this person deliberately, so there is no draw to dramatize
    // — rolling through other names would be theatre for a decision already
    // made, and it delays the room seeing who is up. Remembered by id so a
    // *random* roll that happens to land on the same person still gets its
    // reveal.
    pendingManualPid = pid;
    postOk("/api/select", { pid }).then((ok) => {
      // A rejected select never becomes a selection, so nothing clears the
      // marker — it would sit there until some later random roll happened to
      // land on this same person, and then rob that draw of its reveal.
      // Guarded on the id in case a second pick was started in the meantime.
      if (!ok && pendingManualPid === pid) pendingManualPid = null;
    });
  },
  "remove-p": (_tid, pid) => pid && post(`/api/participant/${pid}/remove`),
  exclude: (_tid, pid) => {
    if (!pid) return;
    const p = state.participants.find((x) => x.id === pid);
    if (p) post(`/api/participant/${pid}/exclude`, { excluded: !p.excluded });
  },
  "open-add": () => openAddEditor(),
};
document.addEventListener("click", (e) => {
  const el = e.target.closest("[data-act]");
  if (!el) return;
  CLICK_ACTIONS[el.dataset.act]?.(el.dataset.tid, el.dataset.pid);
});

// Edit via a small on-brand dialog (native <dialog>: accessible, ESC-to-close,
// and unaffected by the live grid re-render that would wipe an inline form).
let editingTid = null;
function editTopic(tid) {
  const t = state.topics.find((x) => x.id === tid);
  if (!t) return;
  editingTid = tid;
  $("editHl").value = t.headline;
  $("editDt").value = t.details || "";
  const d = $("editDialog");
  if (typeof d.showModal === "function") d.showModal();
  else d.setAttribute("open", "");
  $("editHl").focus();
  $("editHl").select();
}
// Mirror the showModal/open-attr guard used to open: on browsers without native
// <dialog>, .close() is undefined and would throw, locking the UI.
function closeEditDialog() {
  editingTid = null;
  const d = $("editDialog");
  if (typeof d.close === "function") d.close();
  else d.removeAttribute("open");
}
$("editForm").addEventListener("submit", (e) => {
  e.preventDefault();
  const headline = $("editHl").value.trim();
  if (!headline) {
    $("editHl").focus();
    return;
  } // server rejects blank
  const details = $("editDt").value.trim();
  if (editingTid) post(`/api/topic/${editingTid}/edit`, { headline, details });
  closeEditDialog();
});
$("editCancel").addEventListener("click", closeEditDialog);
// Native <dialog> Escape/backdrop close bypasses closeEditDialog(); keep the
// editingTid lifecycle correct no matter how the dialog goes away.
$("editDialog").addEventListener("close", () => {
  editingTid = null;
});

// ---- Keyboard: Escape cancels a pick -----------------------------
document.addEventListener("keydown", (e) => {
  if (e.key !== "Escape") return;
  if (!$("stage").hidden && state.selected) {
    // Mirror the Cancel button: stop any in-flight topic roll synchronously so
    // its settle timer can't fire a late /assign that overrides this cancel.
    clearTopicRoll();
    post("/api/pick/cancel");
  }
});

// ====================================================================
//  LIVE STREAM
// ====================================================================
// The connection status is shown twice (board header and picking stage).
function setLive(text, stale) {
  for (const id of ["live", "live2"]) $(id).textContent = text;
  for (const id of ["liveDot", "liveDot2"]) $(id).classList.toggle("stale", !!stale);
}

// Server transport: today's exact behavior, just moved behind the interface.
// post() fetches /api/*; subscribe() streams snapshots from the /events SSE.
function serverTransport() {
  return {
    post(url, body) {
      // Strip the leading slash so requests resolve relative to the page, like
      // the hasServer() probe — a board served under a subpath (reverse proxy)
      // must not fall back to the origin root and 404 on every action.
      return fetch(url.replace(/^\//, ""), {
        method: "POST",
        headers: body ? { "Content-Type": "application/json" } : {},
        body: body ? JSON.stringify(body) : undefined,
      });
    },
    subscribe(onSnapshot) {
      // Relative for the same reason as post() above.
      const es = new EventSource("events");
      es.onmessage = (e) => {
        let snap;
        try {
          snap = JSON.parse(e.data);
        } catch {
          return;
        }
        onSnapshot(snap);
      };
      es.onerror = () => setLive("reconnecting", true);
      es.onopen = () => setLive("live", false);
    },
  };
}

// Local transport: no backend. post() routes the /api/* URL to an engine.js
// method (the same calls board.py makes server-side); subscribe() wires the
// engine's snapshot stream straight into render(). There's no connection to
// drop here, so the status reads "live" once and never goes "reconnecting".
const LOCAL_ROUTES = [
  [/^\/api\/participant$/, (e, _m, b) => e.addParticipant(b.name)],
  [/^\/api\/participant\/([^/]+)\/remove$/, (e, m) => e.removeParticipant(m[1])],
  [/^\/api\/participant\/([^/]+)\/exclude$/, (e, m, b) => e.setExcluded(m[1], b.excluded)],
  [/^\/api\/topic$/, (e, _m, b) => e.addTopic(b.headline, b.details)],
  [/^\/api\/topics$/, (e, _m, b) => e.addTopics(b.topics, b.replace)],
  [/^\/api\/topic\/([^/]+)\/edit$/, (e, m, b) => e.editTopic(m[1], b.headline, b.details)],
  [/^\/api\/topic\/([^/]+)\/remove$/, (e, m) => e.removeTopic(m[1])],
  [/^\/api\/topic\/([^/]+)\/done$/, (e, m) => e.markDone(m[1])],
  [/^\/api\/topic\/([^/]+)\/reopen$/, (e, m, b) => e.reopenTopic(m[1], b.reselect)],
  [/^\/api\/topic\/([^/]+)\/assign$/, (e, m) => e.assign(m[1])],
  [/^\/api\/pick$/, (e, _m, b) => e.pick(b.exclude)],
  [/^\/api\/select$/, (e, _m, b) => e.select(b.pid)],
  [/^\/api\/pick\/cancel$/, (e) => e.cancelPick()],
  [/^\/api\/reset$/, (e) => e.reset()],
  [/^\/api\/demo\/start$/, (e) => e.startDemo()],
  [/^\/api\/demo\/stop$/, (e) => e.stopDemo()],
];

function localTransport(engine) {
  return {
    post(url, body) {
      // Match on the path only; app.js passes bare paths, but be robust to a
      // full URL too. An unknown route is a safe no-op (mirrors board.py's 404).
      const path = new URL(url, "http://x").pathname;
      const b = body || {};
      for (const [re, run] of LOCAL_ROUTES) {
        const m = re.exec(path);
        if (m) {
          run(engine, m, b);
          break;
        }
      }
      return Promise.resolve();
    },
    subscribe(onSnapshot) {
      engine.subscribe(onSnapshot);
      setLive("live", false);
    },
  };
}

// Probe for a backend: GET events and confirm it's an SSE stream. Any failure
// (no server, wrong content-type, timeout) means we're a static page, so fall
// back to standalone. The path is relative so it works from any GitHub Pages
// subpath. We open and immediately cancel the stream we used to probe.
async function hasServer() {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 1500);
  try {
    const res = await fetch("events", { signal: ctrl.signal });
    const ct = res.headers.get("content-type") || "";
    res.body?.cancel?.();
    return res.ok && ct.includes("text/event-stream");
  } catch {
    return false;
  } finally {
    clearTimeout(t);
  }
}

// app.js is a module, so top-level await is allowed. The event handlers above
// registered synchronously already; any post() they fire before the probe
// resolves is buffered on transportReady and flushed once we mark it ready.
const engine = createEngine();
const transport = (await hasServer()) ? serverTransport() : localTransport(engine);
markTransportReady(transport);
transport.subscribe(render);
