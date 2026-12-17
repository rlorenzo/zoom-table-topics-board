---
name: Table Topics
description: A live Table Topics board for Zoom, built on the Toastmasters brand system.
colors:
  loyal-blue: "#004165"
  blissful-blue: "#006094"
  true-maroon: "#772432"
  happy-yellow: "#f2df74"
  cool-gray: "#a9b2b1"
  white: "#ffffff"
  page: "#edf1f4"
  surface: "#f5f6f6"
  surface-2: "#eceeef"
  line: "#dde2e2"
  line-2: "#c5cccc"
  ink: "#11252f"
  ink-soft: "#3a4d56"
  muted: "#54656d"
  faint: "#8a979d"
  primary-tint: "#e7eef3"
  primary-tint-2: "#cfe0ea"
  primary-press: "#002f49"
  accent-glow: "#f6e58a"
  accent-deep: "#6b560f"
  accent-tint: "#fbf4d4"
  danger: "#772432"
  danger-line: "#e3ccd1"
  stage-bg: "#05202e"
  stage-deep: "#021019"
  stage-card: "#0c2c3d"
  stage-card-2: "#123a4e"
  stage-line: "#1e4a60"
  stage-ink: "#f4fafc"
  stage-soft: "#bcd2dc"
  stage-muted: "#88a3b0"
typography:
  display:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "clamp(2.4rem, 6.5vw, 6rem)"
    fontWeight: 800
    lineHeight: 1.05
    letterSpacing: "-0.035em"
  stage-name:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "clamp(2.8rem, 9vw, 6rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.035em"
  focus-name:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "clamp(1.9rem, 1.3rem + 2.6vw, 3.3rem)"
    fontWeight: 800
    lineHeight: 1
    letterSpacing: "-0.025em"
  stage-detail:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "clamp(1.1rem, 2.4vw, 1.8rem)"
    fontWeight: 400
    lineHeight: 1.45
  headline:
    fontFamily: "Montserrat, system-ui, sans-serif"
    fontSize: "clamp(1.6rem, 1.2rem + 1.3vw, 2.15rem)"
    fontWeight: 700
    lineHeight: 1
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "1.05rem"
    fontWeight: 600
    lineHeight: 1.28
    letterSpacing: "-0.01em"
  name:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "1.0625rem"
    fontWeight: 600
  body:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.9375rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "normal"
  detail:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.45
  control:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.8125rem"
    fontWeight: 600
  caption:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.75rem"
    fontWeight: 400
    lineHeight: 1.5
  label:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.78rem"
    fontWeight: 700
    letterSpacing: "0.08em"
  status:
    fontFamily: "Source Sans 3, system-ui, sans-serif"
    fontSize: "0.66rem"
    fontWeight: 700
    letterSpacing: "0.06em"
  mono:
    fontFamily: "ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.75rem"
rounded:
  xs: "7px"
  sm: "11px"
  md: "15px"
  lg: "22px"
  pill: "999px"
components:
  button-primary:
    backgroundColor: "{colors.loyal-blue}"
    textColor: "{colors.white}"
    rounded: "{rounded.sm}"
    padding: "13px 22px"
  button-primary-hover:
    backgroundColor: "{colors.primary-press}"
  button-secondary:
    backgroundColor: "{colors.ink}"
    textColor: "{colors.white}"
    rounded: "{rounded.xs}"
    padding: "10px 16px"
  button-ghost:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink-soft}"
    rounded: "{rounded.xs}"
    padding: "10px 16px"
  button-surprise:
    backgroundColor: "{colors.happy-yellow}"
    textColor: "#06212e"
    typography: "{typography.control}"
    rounded: "{rounded.pill}"
    padding: "8px 16px"
  topic-card:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.md}"
    padding: "15px 17px 14px"
  input:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    rounded: "{rounded.xs}"
    padding: "11px 14px"
  status-open:
    backgroundColor: "{colors.primary-tint}"
    textColor: "{colors.loyal-blue}"
    rounded: "{rounded.pill}"
    padding: "3px 9px 3px 7px"
  roster-chip:
    backgroundColor: "{colors.white}"
    textColor: "{colors.ink}"
    typography: "{typography.name}"
    rounded: "{rounded.pill}"
    padding: "9px 10px 9px 16px"
  speaker-avatar:
    backgroundColor: "{colors.happy-yellow}"
    textColor: "#06212e"
    size: "clamp(58px, 7vw, 100px)"
  focus-headline:
    textColor: "{colors.stage-ink}"
    typography: "{typography.display}"
---

# Design System: Table Topics

## Overview

The creative north star is **"Center Stage."**

This is a tool with two temperaments, and the whole system lives in the gap
between them. The host's board is the calm preparation at the lectern: a pale,
composed control surface where a facilitator queues people and prompts without
fumbling in front of a room. The pick reveal and the full-screen focus view are
the moment of stepping into the light: the room dims to a deep Loyal Blue
auditorium and a warm Happy Yellow spotlight finds the speaker. Same design
system, dialed all the way down for work and all the way up for the show.

It is built on the **Toastmasters International** brand (Brand Manual v2.0):
Loyal Blue carries the product, Happy Yellow is the spotlight, True Maroon is a
secondary accent, Montserrat and Source Sans 3 stand in for Gotham and Myriad
Pro. The look should read as credibly Toastmasters to a club officer and as a
confident, modern tool to anyone else. It is professional and warm at once,
which is exactly the brand's stated voice: "clear, yet respectful; friendly, yet
professional."

What it explicitly rejects: the old cream-and-terracotta "paper" look it
replaced; childish or gamified treatments (cartoon confetti, bubbly rounding,
game-show kitsch); a dark "hacker terminal" aesthetic; and the generic
cool-gray-cards-plus-safe-blue SaaS dashboard. The energy comes from one warm
light in a dark room, not from novelty.

**Key Characteristics:**

- **Two surfaces, two temperaments:** a quiet pale board, a theatrical dark-blue stage.
- **The spotlight is the signature:** a Happy Yellow bloom that only fires when a name settles.
- **Brand-exact color:** every brand value is the literal hex from the Toastmasters manual.
- **Built to be read from the back row:** large Montserrat display, high contrast on both surfaces.
- **Calm by default, loud on cue:** motion and color are reserved for the reveal, not sprinkled everywhere.

## Colors

A confident Loyal Blue core, a single warm Happy Yellow spotlight, and a
restrained set of blue-tinted neutrals. The full Toastmasters palette is present
but each color has exactly one job.

### Primary

- **Loyal Blue** (`#004165`): The brand spine. Carries the primary CTA ("Pick next participant"), the focus-view "Done" button, selection and link color, the microphone brand mark, body ink's underlying tint, and the dark stage's hue family. White text always rides on it (10.8:1).
- **Blissful Blue** (`#006094`): The lighter brand blue. Used in the finish burst and as the hover state for the dark-stage "Done" button.

### Secondary

- **Happy Yellow** (`#f2df74`): The spotlight. On the dark stage it is the radial bloom behind the settled name, the glint, the "live" dot, the "IT'S" / "UP NOW" labels, the speaker's avatar, the topic-roll highlight, and the "Surprise me" button. On the board it appears only for the finish moment (the just-done glow and burst) and the active card's border. It is never text on a light surface (1.35:1 on white).
- **Accent Glow** (`#f6e58a`): The hotter centre of the light: the glint, the avatar's highlight, and the "Surprise me" hover.
- **Accent Deep** (`#6b560f`) / **Accent Tint** (`#fbf4d4`): Gold text and its pale fill for the "on now" state on the board (6.4:1 together).

### Tertiary

- **True Maroon** (`#772432`): The brand's third color, used sparingly. It marks the "HOST" badge in the roster and is the caution color for destructive affordances (remove topic, remove participant) on hover. The finish burst includes it as one of the brand colors; otherwise it is never decorative.

### Neutral

- **Page** (`#edf1f4`): The board's background. A cool, soft off-white that is gentler than pure white on a projector, with no warm tint.
- **White** (`#ffffff`): Cards, chips, inputs, and dialogs, so they sit one step above the page.
- **Surface** (`#f5f6f6`) / **Surface-2** (`#eceeef`): The topic editor, empty states, and receded (done, answered, sitting-out) items; Surface-2 fills their tags and disabled buttons.
- **Line** (`#dde2e2`) / **Line-2** (`#c5cccc`): Hairlines and input borders.
- **Ink** (`#11252f`): Body and heading text on the board, a near-black tinted toward Loyal Blue (15.8:1 on white, 13.9:1 on the page).
- **Ink Soft** (`#3a4d56`): Secondary headings, detail text, ghost-button label.
- **Muted** (`#54656d`): Secondary and placeholder text. Held dark enough for ≥4.5:1 on every light surface (5.3:1 on the page); never lighter.
- **Faint** (`#8a979d`): Decorative icons and the chip "remove" glyph at rest only. Not for text that must be read.
- **Stage Bg** (`#05202e`) / **Stage Deep** (`#021019`): The darkened auditorium and its vignette, both in the Loyal Blue family.
- **Stage Card** (`#0c2c3d`) / **Stage Card 2** (`#123a4e`) / **Stage Line** (`#1e4a60`): Topic cards, their hover and highlighted fill, and their borders on the dark stage.
- **Stage Ink** (`#f4fafc`) / **Stage Soft** (`#bcd2dc`) / **Stage Muted** (`#88a3b0`): The text ramp on the dark stage.

### Color Rules

**The One Light Rule.** Happy Yellow is the spotlight and nothing else. It belongs to the dark stage and to the brief moment a topic is finished. It may fill exactly one control, "Surprise me", and only on the dark stage; on the light board it never becomes a button, a resting card fill, or a body color. Its scarcity is what makes the reveal feel like a reveal.

**The Brand-Exact Rule.** Loyal Blue is `#004165`, Happy Yellow is `#f2df74`, True Maroon is `#772432`, full stop. These are the Toastmasters manual's literal values and must not be re-tinted, "balanced," or nudged toward a custom hue.

## Typography

**Display Font:** Montserrat (with system-ui, sans-serif)
**Body Font:** Source Sans 3 (with system-ui, sans-serif)
**Mono Font:** The system monospace (ui-monospace, SFMono-Regular, Menlo), for code samples only

**Character:** A geometric, wide-stance display sans paired with a humanist text
sans, the exact contrast axis the brand intends. These are the free, web-safe
stand-ins the Toastmasters manual names for **Gotham** (display) and **Myriad
Pro** (body); use them in place of the licensed originals.

### Hierarchy

- **Stage name** (Montserrat 800, `clamp(2.8rem, 9vw, 6rem)`, line-height 1, `-0.035em`, max 16ch): The rolled name. It steps down for names over 15, 22, and 30 characters so the whole name stays on screen.
- **Display** (Montserrat 800, `clamp(2.4rem, 6.5vw, 6rem)`, line-height 1.05, `-0.035em`, max 18ch): The focus-view prompt. Built to be read across a room and capped at 6rem.
- **Focus name** (Montserrat 800, `clamp(1.9rem, 1.3rem + 2.6vw, 3.3rem)`, line-height 1): The speaker's name beside the avatar, subordinate to the prompt.
- **Stage detail** (Source Sans 3 400, `clamp(1.1rem, 2.4vw, 1.8rem)`, line-height 1.45, max 32ch): The prompt's supporting text in the focus view.
- **Headline** (Montserrat 700, `clamp(1.6rem, 1.2rem + 1.3vw, 2.15rem)`, line-height 1, `-0.025em`): The "Table Topics" wordmark. Welcome, empty-state, and dialog headings use Montserrat at smaller sizes.
- **Name** (Source Sans 3 600 to 700, `1.0625rem`): People on the board: roster chips and the name on a card.
- **Title** (Source Sans 3 600, `1.05rem`, line-height 1.28): Topic card headlines.
- **Body** (Source Sans 3 400, `0.9375rem`, line-height 1.5): Default text, inputs, and the primary button. Short prose blocks stay within 42 to 46ch.
- **Detail** (Source Sans 3 400, `0.875rem`, line-height 1.45): Topic details on cards, clamped to three lines.
- **Control** (Source Sans 3 600, `0.8125rem`): Buttons, tabs, and toggles; at regular weight, hints and meta text.
- **Caption** (Source Sans 3 400, `0.75rem`): Form hints and footer notes.
- **Label** (Source Sans 3 700, `0.78rem`, `0.08em`, uppercase): Section heads.
- **Status** (Source Sans 3 700, `0.66rem`, `0.06em`, uppercase): Status pills and the sitting-out tag. Always paired with an icon or a state change.
- **Mono** (system monospace, `0.75rem`): The paste-format sample in the topic editor.

### Type Rules

**The Display-Is-For-The-Room Rule.** Montserrat at display weight is reserved for the name, the prompt, the wordmark, and a screen's single heading (welcome, empty state, dialog). Everything operational is Source Sans 3.

**The Short-Label Rule.** Uppercase is allowed only on labels of four words or fewer (section heads, status pills, badges). Never set a sentence in caps.

**The Code-Only Mono Rule.** Monospace appears only inside an inline code sample that shows the host what to type. It is never used for labels, numbers, or headings.

## Layout

Three full-screen views share one page: the board scrolls as a normal document;
the stage and focus views are fixed overlays that fill the screen.

- **Board container:** Centered, max width `1240px`, padded `clamp(28px, 5vh, 56px)` by `clamp(20px, 5vw, 48px)`. Order is header and Pick button, topics, roster, topic editor, footer.
- **Topic grid:** `repeat(auto-fill, minmax(244px, 1fr))` with a `10px` gap, so the column count follows the width without breakpoints. Cards are at least `118px` tall.
- **Stage:** A column of status line, centered reveal, and actions. The topic choices sit in the middle area, up to `1000px` wide. When they outgrow the screen that area scrolls from the top, so the name is never cut off and the actions stay in place.
- **Focus:** Left-aligned, not centered: speaker at the top, prompt in the middle, actions at the bottom.
- **Rhythm:** Tight `7px` to `14px` gaps inside and between controls; `30px` to `44px` between board sections. There is no spacing token scale; match the neighboring values.
- **Breakpoints:** At `760px` the title row stacks and the Pick button fills the width. At `520px` the single-topic form stacks.

## Elevation & Depth

Flat by default, blue-tinted shadows on demand. The board is mostly borders and
tonal layering (white on Page); shadows appear as a response to state and
to lift the things that matter. All shadow tints are Loyal Blue
(`rgba(0,65,101,...)`), never neutral black, so depth stays on-brand. On the dark
stage, "elevation" is light, not shadow: the spotlight bloom and a yellow
hover-glow do the lifting.

### Shadow Vocabulary

- **Ambient small** (`box-shadow: 0 1px 2px rgba(0,65,101,.06), 0 2px 6px rgba(0,65,101,.05)`): The active tab, the active card, and a board card on hover.
- **Hover medium** (`box-shadow: 0 10px 34px -16px rgba(0,65,101,.26)`): A choosable topic card lifting on hover, and the welcome card.
- **Pop** (`box-shadow: 0 22px 60px -24px rgba(0,65,101,.42)`): The edit dialog, over a dimmed `rgba(5,32,46,.45)` backdrop with a 2px blur.
- **CTA** (`box-shadow: 0 6px 20px -8px rgba(0,65,101,.45)`): The primary "Pick" button, so the main action sits slightly proud.
- **Spotlight glow** (`text-shadow: 0 0 52px rgba(242,223,116,.38)` / radial Happy-Yellow bloom): The stage's only "elevation," carried by light.

### Elevation Rules

**The Flat-By-Default Rule.** Surfaces rest flat. A shadow means "this is interactive, this just changed, or this is floating above the board" (hover, the Pick button, the dialog). If a shadow isn't earning a state, delete it.

**The Blue-Shadow Rule.** Shadows are tinted Loyal Blue, never gray-black. A neutral drop shadow reads as a 2014 app; the blue tint keeps it in the brand.

## Shapes

Gently rounded rectangles for things you work with, full pills for people and
status, circles for light.

- **Extra small** (`7px`): Inputs, standard buttons, card tools.
- **Small** (`11px`): The Pick button, the focus-view Done button, the demo bar, the editor toggle.
- **Medium** (`15px`): Topic cards, the editor panel, empty states.
- **Large** (`22px`): The welcome card and the edit dialog only.
- **Pill** (`999px`): Roster chips, status pills, tabs, "Surprise me".
- **Circle:** The spotlight, the avatar, live dots, and chip icon buttons.

Borders are `1px`. A dashed border means "not here yet or hidden": empty states,
the closed editor toggle, and hidden topics.

## Components

### Buttons

- **Shape:** Gently rounded (CTA `11px`, secondary/ghost `7px`).
- **Primary (the "Pick" CTA):** Loyal Blue fill, white label, `13px 22px`, CTA shadow. The single most important action on the board.
- **Hover / Focus:** Darken to `#002f49` and lift `translateY(-1px)`; focus-visible is a 2px Loyal Blue ring at 3px offset. Disabled drops to Surface-2 with Faint text, and the hint beneath says why.
- **Secondary ("Add topic", form submits):** Ink fill, white label, `7px` radius. Deliberately quieter than the blue CTA so the hierarchy stays clear.
- **Ghost / Quiet ("Add", "New round", "Cancel"):** White (or transparent) fill, Ink-Soft label, Line-2 border. On the dark stage these flip to Stage-Card fills with Stage-Soft text.
- **Done (focus view):** Loyal Blue on the dark stage, white label; hover to Blissful Blue. Keyboard focus is a Happy Yellow ring on every stage control.
- **Surprise me (stage only):** Happy Yellow pill, `#06212e` label (12.3:1), `8px 16px`. Hover brightens to Accent Glow and lifts 1px. The only yellow button in the product.

### Chips (roster)

- **Style:** White pill, Line-2 border, name in Ink (`1.0625rem`, 600), padding `9px 10px 9px 16px`. Clicking the name hands that person a topic.
- **State (colorblind-safe):** Present uses a Loyal Blue ring icon. Answered drops to Surface with Muted text and a check. Sitting out recedes the same way with its own icon and tag; it is calm, never a warning. Left fades to 50% opacity. State is always icon + color, never color alone. The **HOST** badge is a filled True Maroon pill.
- **Actions:** Round Faint icon buttons for sit out and remove. Sit out darkens to Ink-Soft on hover; remove turns True Maroon.

### Topic Cards

- **Corner Style:** `15px` radius.
- **Background:** White on the board; Stage Card (`#0c2c3d`) on the dark stage.
- **Shadow Strategy:** Flat at rest. Board hover is a slight Ambient-small lift that reveals the edit and remove tools; the larger Hover-medium lift is only for choosable cards. On the dark stage, hover is a Happy Yellow ring + glow.
- **Border:** 1px Line at rest; Loyal Blue (board) or Happy Yellow (stage) on choosable hover.
- **Status pill:** Open = Loyal Blue on Primary-Tint; On-now = Accent-Deep on Accent-Tint; Done = Muted on Surface-2. Always icon + word + color.
- **Hidden topic (surprise mode):** Dashed Line-2 border, faint diagonal hatch, and an italic Muted "Hidden topic" placeholder. The status pill stays, so the room can see a topic is queued without reading it.
- **Just done:** One short Happy Yellow glow, a stamped check, and a spark burst, then the card recedes to Surface. Skipped under reduced motion.
- **Internal Padding:** `15px 17px 14px`.

### Inputs / Fields

- **Style:** White fill, Line-2 stroke, `7px` radius.
- **Focus:** Border shifts to Loyal Blue with a 3px Primary-Tint-2 glow ring. No browser default outline.

### Panels and Dialogs

- **Welcome card:** The only thing shown on a first run. White, `22px` radius, max `540px`, one primary button and one quiet text link.
- **Demo bar:** A Primary-Tint strip with a Loyal Blue icon tile while the sample meeting is loaded. Blue only, so it never competes with the spotlight.
- **Topic editor:** A Surface panel behind a dashed toggle at the bottom of the board, with pill tabs for one or many topics.
- **Edit dialog:** White, `22px` radius, max `460px`, Pop shadow. Its save button is Loyal Blue.

### Navigation

There is no nav. The app is three full-screen views (board, picking, focus) switched by state, not by chrome. Keep it that way; do not add a nav bar.

### Signature Component: The Spotlight Reveal

The defining moment. On a new pick the stage cycles eligible names (~70ms each)
for ~1s, then settles: the name snaps to white with a `name-pop` scale, a Happy
Yellow radial bloom blooms in behind it (`.stage.lit`), the glint and banner
fade up, and the topic choices appear. The board→stage transition is the house
lights going down. Under `prefers-reduced-motion`, the shuffle is skipped and the
spotlight is simply on: the reveal never depends on motion to deliver the name.

### Signature Component: The Speaker Avatar

In the focus view the speaker leads as a Happy Yellow disc
(`clamp(58px, 7vw, 100px)`) with their initials in dark Montserrat and a slow,
breathing glow. The settled name morphs from the stage into its place beside the
avatar, so the spotlight follows the speaker into their moment.

## Do's and Don'ts

### Do

- **Do** use the literal Toastmasters hex values: Loyal Blue `#004165`, Happy Yellow `#f2df74`, True Maroon `#772432`, Cool Gray `#a9b2b1`.
- **Do** keep Happy Yellow for the stage, the finish moment, and the one "Surprise me" button; let Loyal Blue carry actions and structure.
- **Do** pair Montserrat (display) with Source Sans 3 (body) as the free stand-ins for Gotham and Myriad Pro.
- **Do** keep body and placeholder text at Muted (`#54656d`) or darker for ≥4.5:1; on the dark stage keep white-on-blue and never black-on-blue (per the manual's contrast note).
- **Do** carry state with icon + word + color together, so open / on-now / done survive colorblindness and a low-quality screen share.
- **Do** tint shadows Loyal Blue; keep the board flat until a state earns a lift.
- **Do** keep the whole name on screen at every window size, with the topics scrolling beneath it.
- **Do** leave a clean header slot where the official Toastmasters logo could be placed for official club use.

### Don't

- **Don't** recreate, redraw, or customize the Toastmasters globe logo, and don't invent a club logo or tagline. The Brand Manual prohibits it; the current header uses a generic microphone mark, not the logo.
- **Don't** put a patterned or colored glow behind the official logo if one is ever added (a manual prohibition); the yellow bloom belongs behind the speaker's name, not behind a logo.
- **Don't** re-tint or "balance" the brand colors, and don't introduce a non-brand accent.
- **Don't** drift back toward the old cream-and-terracotta "paper" look, or any warm-neutral body background.
- **Don't** go childish or gamified: no cartoon confetti (the finish burst is crisp sparks in brand colors), no bubbly oversized rounding, no game-show kitsch.
- **Don't** turn the board into a dark "hacker terminal," and don't reach for the generic cool-gray-cards-plus-safe-blue SaaS dashboard.
- **Don't** let Happy Yellow carry text on a light surface (it fails contrast); use Accent-Deep `#6b560f` for gold text instead.
- **Don't** use a `border-left`/`border-right` greater than 1px as a colored accent stripe, gradient-filled text, or decorative glassmorphism.
- **Don't** use em dashes in UI copy.
