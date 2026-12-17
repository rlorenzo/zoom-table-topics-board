import { afterEach, beforeEach, describe, expect, it } from "vite-plus/test";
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
  TOPICS_STORAGE_KEY,
} from "./lib.js";

// Imported, not re-declared: a version bump of the storage key must not leave
// these tests silently seeding a key the loader no longer reads.
const LS_KEY = TOPICS_STORAGE_KEY;

describe("escapeHtml", () => {
  it("escapes the five HTML-significant characters", () => {
    expect(escapeHtml(`<a href="x" data-y='z'>&</a>`)).toBe(
      "&lt;a href=&quot;x&quot; data-y=&#39;z&#39;&gt;&amp;&lt;/a&gt;",
    );
  });
  it("leaves a plain string untouched", () => {
    expect(escapeHtml("Tell us about your week")).toBe("Tell us about your week");
  });
  it("coerces non-strings before escaping", () => {
    expect(escapeHtml(42)).toBe("42");
  });
});

describe("parsePaste", () => {
  it("treats each non-empty line as a headline", () => {
    expect(parsePaste("First\nSecond")).toEqual([
      { headline: "First", details: "" },
      { headline: "Second", details: "" },
    ]);
  });
  it("splits on the first pipe only", () => {
    expect(parsePaste("Topic | a | b")).toEqual([{ headline: "Topic", details: "a | b" }]);
  });
  it("trims whitespace and drops blank lines", () => {
    expect(parsePaste("  A  \n\n   \n B | d ")).toEqual([
      { headline: "A", details: "" },
      { headline: "B", details: "d" },
    ]);
  });
  it("drops entries with no headline (leading pipe)", () => {
    expect(parsePaste("| just details")).toEqual([]);
  });
  it("returns [] for empty input", () => {
    expect(parsePaste("")).toEqual([]);
  });

  // Hosts draft topics in Notes/Word and paste the block in. The list marker is
  // the document's formatting, not the prompt — left in, it gets read out to
  // the room on the focus screen.
  it("strips numbered list markers", () => {
    expect(parsePaste("1. First\n2. Second\n10. Tenth")).toEqual([
      { headline: "First", details: "" },
      { headline: "Second", details: "" },
      { headline: "Tenth", details: "" },
    ]);
  });
  it("strips the other numbering styles", () => {
    expect(parsePaste("1) Paren\n(2) Wrapped")).toEqual([
      { headline: "Paren", details: "" },
      { headline: "Wrapped", details: "" },
    ]);
  });
  it("strips bullet markers", () => {
    expect(parsePaste("- Dash\n* Star\n+ Plus\n• Dot")).toEqual([
      { headline: "Dash", details: "" },
      { headline: "Star", details: "" },
      { headline: "Plus", details: "" },
      { headline: "Dot", details: "" },
    ]);
  });
  it("keeps a leading number that is part of the prompt", () => {
    // No trailing "." or ")" separator, so it isn't a list marker.
    expect(parsePaste("1976 was a big year\n3 wishes, one regret")).toEqual([
      { headline: "1976 was a big year", details: "" },
      { headline: "3 wishes, one regret", details: "" },
    ]);
  });
  it("keeps a lone dash, which is a line not a marker", () => {
    expect(parsePaste("-")).toEqual([{ headline: "-", details: "" }]);
  });
  it("strips the marker before splitting details", () => {
    expect(parsePaste("1. Topic | details")).toEqual([{ headline: "Topic", details: "details" }]);
  });
});

describe("eligibleNames", () => {
  it("returns present, unanswered names in order, host included", () => {
    const s = {
      participants: [
        { name: "Host", present: true, answered: false, is_host: true },
        { name: "Ann", present: true, answered: false, is_host: false },
        { name: "Bob", present: true, answered: true, is_host: false },
        { name: "Cy", present: false, answered: false, is_host: false },
        { name: "Dee", present: true, answered: false, is_host: false },
      ],
    };
    expect(eligibleNames(s)).toEqual(["Host", "Ann", "Dee"]);
  });
  it("includes the host (a full participant)", () => {
    const s = {
      participants: [{ name: "Host", present: true, answered: false, is_host: true }],
    };
    expect(eligibleNames(s)).toEqual(["Host"]);
  });
  it("excludes opted-out (excluded) people", () => {
    const s = {
      participants: [
        { name: "Ann", present: true, answered: false, is_host: false, excluded: true },
        { name: "Bob", present: true, answered: false, is_host: false, excluded: false },
      ],
    };
    expect(eligibleNames(s)).toEqual(["Bob"]);
  });
});

describe("topic localStorage", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("returns [] when nothing is stored", () => {
    expect(loadStoredTopics()).toEqual([]);
  });

  it("round-trips a saved set, slimmed to headline/details", () => {
    saveStoredTopics([{ headline: "A", details: "d", status: "open", id: "x" }, { headline: "B" }]);
    expect(loadStoredTopics()).toEqual([
      { headline: "A", details: "d" },
      { headline: "B", details: "" },
    ]);
  });

  it("trims and drops entries without a headline", () => {
    localStorage.setItem(
      LS_KEY,
      JSON.stringify([{ headline: "  Keep  ", details: " yes " }, { headline: "   " }, {}]),
    );
    expect(loadStoredTopics()).toEqual([{ headline: "Keep", details: "yes" }]);
  });

  it("returns [] for malformed JSON", () => {
    localStorage.setItem(LS_KEY, "{not json");
    expect(loadStoredTopics()).toEqual([]);
  });

  it("returns [] when the stored value is not an array", () => {
    localStorage.setItem(LS_KEY, JSON.stringify({ headline: "x" }));
    expect(loadStoredTopics()).toEqual([]);
  });

  it("clearStoredTopics removes the stored set", () => {
    saveStoredTopics([{ headline: "A", details: "" }]);
    clearStoredTopics();
    expect(loadStoredTopics()).toEqual([]);
  });
});

describe("onboarded flag", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("is false until set", () => {
    expect(loadOnboarded()).toBe(false);
  });

  it("reads true after saveOnboarded", () => {
    saveOnboarded();
    expect(loadOnboarded()).toBe(true);
  });
});

describe("conceal flag", () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => localStorage.clear());

  it("is false until set", () => {
    expect(loadConceal()).toBe(false);
  });
  it("round-trips on then off", () => {
    saveConceal(true);
    expect(loadConceal()).toBe(true);
    saveConceal(false);
    expect(loadConceal()).toBe(false);
  });
});

describe("isConcealed", () => {
  it("masks an open topic only while surprise mode is on", () => {
    expect(isConcealed("open", true)).toBe(true);
    expect(isConcealed("open", false)).toBe(false);
  });
  it("never masks a picked topic, even in surprise mode", () => {
    expect(isConcealed("active", true)).toBe(false);
    expect(isConcealed("done", true)).toBe(false);
  });
});

describe("showWelcome", () => {
  const cold = { demo: false, topics: [], participants: [] };

  it("shows on a cold start when not onboarded", () => {
    expect(showWelcome(cold, false)).toBe(true);
  });
  it("hides once onboarded", () => {
    expect(showWelcome(cold, true)).toBe(false);
  });
  it("hides while a demo is running", () => {
    expect(showWelcome({ ...cold, demo: true }, false)).toBe(false);
  });
  it("hides when topics already exist", () => {
    expect(showWelcome({ ...cold, topics: [{ id: "t1" }] }, false)).toBe(false);
  });
  it("reopens on request, even onboarded with a board in progress", () => {
    const busy = { demo: false, topics: [{ id: "t1" }], participants: [{ id: "p1" }] };
    expect(showWelcome(busy, true, true)).toBe(true);
    expect(showWelcome({ ...busy, demo: true }, true, true)).toBe(false);
  });
  it("hides when someone is already in the room", () => {
    expect(showWelcome({ ...cold, participants: [{ id: "p1" }] }, false)).toBe(false);
  });
});

describe("best-speaker poll", () => {
  it("lists everyone who has spoken, even if they left", () => {
    const s = {
      participants: [
        { name: "Ana", answered: true, present: true },
        { name: "Ben", answered: false, present: true },
        { name: "Cy", answered: true, present: false },
      ],
    };
    expect(spokenNames(s)).toEqual(["Ana", "Cy"]);
  });
  it("puts the names in the fragment only, escaped and in order", () => {
    const url = new URL(bestSpeakerPollUrl(["Bond Wang- Speaker 2", "A&o=B #1"]));
    expect(url.search).toBe("");
    const params = new URLSearchParams(url.hash.slice(1));
    expect(params.getAll("o")).toEqual(["Bond Wang- Speaker 2", "A&o=B #1"]);
    expect(params.get("results")).toBe("after_close");
    expect(params.get("expiry")).toBe("1h");
    expect(params.get("create")).toBe("1");
  });
  it("never sends more names than a poll can hold", () => {
    const names = Array.from({ length: POLL_MAX + 3 }, (_, i) => `P${i}`);
    const params = new URLSearchParams(new URL(bestSpeakerPollUrl(names)).hash.slice(1));
    expect(params.getAll("o")).toEqual(names.slice(0, POLL_MAX));
    // Overfull: prefill only, so the host reviews who was cut before creating.
    expect(params.get("create")).toBeNull();
  });
  it("keeps same-name speakers apart with their topic", () => {
    const s = {
      participants: [
        { id: "m1", name: "Alex  Chen", answered: true },
        { id: "m2", name: "Alex Chen", answered: true },
        { id: "m3", name: "Bo", answered: true },
      ],
      topics: [
        { status: "done", headline: "Pets", assignee: { id: "m1" } },
        { status: "done", headline: "Travel", assignee: { id: "m2" } },
        { status: "done", headline: "Food", assignee: { id: "m3" } },
      ],
    };
    expect(spokenNames(s)).toEqual(["Alex Chen – Pets", "Alex Chen – Travel", "Bo"]);
  });
  it("treats precomposed and decomposed accents as the same name", () => {
    const s = {
      participants: [
        { id: "m1", name: "Jos\u00E9", answered: true },
        { id: "m2", name: "Jose\u0301", answered: true },
      ],
      topics: [
        { status: "done", headline: "Pets", assignee: { id: "m1" } },
        { status: "done", headline: "Travel", assignee: { id: "m2" } },
      ],
    };
    const params = new URLSearchParams(new URL(bestSpeakerPollUrl(spokenNames(s))).hash.slice(1));
    expect(params.getAll("o")).toEqual(["Jos\u00E9 – Pets", "Jos\u00E9 – Travel"]);
  });
  it("numbers labels that still collide after the topic is added", () => {
    const s = {
      participants: [
        { id: "m1", name: "Alex Chen", answered: true },
        { id: "m2", name: "Alex Chen", answered: true },
      ],
      topics: [
        { status: "done", headline: "Pets", assignee: { id: "m1" } },
        { status: "done", headline: "Pets", assignee: { id: "m2" } },
      ],
    };
    expect(spokenNames(s)).toEqual(["Alex Chen – Pets", "Alex Chen – Pets (2)"]);
  });
  it("keeps labels intact and distinct through Show of Hands' sanitizer", () => {
    const long = "x".repeat(90);
    const s = {
      participants: [
        { name: "<Alex>", answered: true },
        { name: "<>", answered: true },
        { name: long, answered: true },
        { name: `${long}y`, answered: true },
      ],
      topics: [],
    };
    const labels = spokenNames(s);
    expect(labels.slice(0, 2)).toEqual(["Alex", "Speaker"]);
    expect(labels[2]).toBe("x".repeat(80));
    expect(labels[3]).toBe(`${"x".repeat(76)} (2)`);
  });
  it("never splits an emoji, so labels stay distinct after URL encoding", () => {
    const head = "h".repeat(72); // "Alex – " + head = 79 units; emoji straddles 80
    const s = {
      participants: [
        { id: "m1", name: "Alex", answered: true },
        { id: "m2", name: "Alex", answered: true },
      ],
      topics: [
        { status: "done", headline: `${head}😀`, assignee: { id: "m1" } },
        { status: "done", headline: `${head}🦊`, assignee: { id: "m2" } },
      ],
    };
    const params = new URLSearchParams(new URL(bestSpeakerPollUrl(spokenNames(s))).hash.slice(1));
    const opts = params.getAll("o");
    expect(new Set(opts).size).toBe(2);
    expect(opts.join("")).not.toContain("\uFFFD");
  });
});

describe("initials", () => {
  it("takes the first and last word initials", () => {
    expect(initials("Diego Santos")).toBe("DS");
  });
  it("uses one letter for a single name", () => {
    expect(initials("Maya")).toBe("M");
  });
  it("ignores middle words", () => {
    expect(initials("Ana Maria Lopez")).toBe("AL");
  });
  it("uppercases", () => {
    expect(initials("priya patel")).toBe("PP");
  });
  it("skips leading punctuation/emoji to the first real character", () => {
    expect(initials("🎤 Sam")).toBe("S");
  });
  it("falls back to a dot for an empty name", () => {
    expect(initials("   ")).toBe("·");
    expect(initials("")).toBe("·");
  });
});

describe("fmtTime", () => {
  it("formats a timestamp as a time string", () => {
    const out = fmtTime(Date.UTC(2026, 0, 1, 15, 30));
    expect(typeof out).toBe("string");
    expect(out).toMatch(/\d/);
  });
});

describe("nextView", () => {
  it("prioritises focus > picking > board", () => {
    expect(nextView({ activeTopicId: "t", selected: { id: "p" } })).toBe("focus");
    expect(nextView({ activeTopicId: null, selected: { id: "p" } })).toBe("picking");
    expect(nextView({ activeTopicId: null, selected: null })).toBe("board");
  });
});

describe("newlyDoneId", () => {
  const open = (id) => ({ id, status: "open" });
  const done = (id) => ({ id, status: "done" });
  it("returns the id of the one topic that just became done", () => {
    expect(newlyDoneId([open("a")], [done("a")])).toBe("a");
  });
  it("returns null when nothing newly completed", () => {
    expect(newlyDoneId([done("a")], [done("a")])).toBeNull();
  });
  it("returns null when more than one completed at once", () => {
    expect(newlyDoneId([open("a"), open("b")], [done("a"), done("b")])).toBeNull();
  });
  it("tolerates a missing previous list", () => {
    expect(newlyDoneId(undefined, [done("a")])).toBe("a");
  });
});

describe("pickHint", () => {
  it("says everyone went when the pool is empty but someone answered", () => {
    expect(pickHint({ toGo: 0, answered: 3, hasOpen: true, sittingOut: 0 })).toBe(
      "Everyone has had a topic.",
    );
  });
  it("asks for people when the room is empty", () => {
    expect(pickHint({ toGo: 0, answered: 0, hasOpen: true, sittingOut: 0 })).toBe(
      "Add people to the room first.",
    );
  });
  it("points at the sit-out state when benched people empty the pool", () => {
    // A populated room where the unanswered are all sitting out is neither
    // "empty" nor "finished" — misdirecting the host hides the fix (unpause).
    expect(pickHint({ toGo: 0, answered: 0, hasOpen: true, sittingOut: 2 })).toBe(
      "Everyone still to go is sitting out.",
    );
    expect(pickHint({ toGo: 0, answered: 1, hasOpen: true, sittingOut: 1 })).toBe(
      "Everyone still to go is sitting out.",
    );
  });
  it("asks for a topic when none are open", () => {
    expect(pickHint({ toGo: 2, answered: 0, hasOpen: false })).toBe("Add an open topic to pick.");
  });
  it("is empty when a pick is possible", () => {
    expect(pickHint({ toGo: 2, answered: 0, hasOpen: true })).toBe("");
  });
});

describe("topicAux", () => {
  it("summarises open/done counts", () => {
    expect(topicAux({ tTotal: 5, openCount: 3, tDone: 2 })).toBe("3 open · 2 done");
  });
  it("is empty with no topics", () => {
    expect(topicAux({ tTotal: 0, openCount: 0, tDone: 0 })).toBe("");
  });
});

describe("cardClass / chipClass", () => {
  it("builds a card class, dropping empty parts", () => {
    expect(cardClass("open", false, false)).toBe("card open");
    expect(cardClass("open", true, false)).toBe("card open choose");
    expect(cardClass("done", false, true)).toBe("card done locked-out");
  });
  it("builds a chip class from participant flags", () => {
    expect(chipClass({ answered: true, present: true })).toBe("chip answered");
    expect(chipClass({ answered: false, present: false })).toBe("chip left");
    expect(chipClass({ answered: false, present: true })).toBe("chip");
    expect(chipClass({ answered: false, present: true, excluded: true })).toBe("chip excluded");
  });
});
