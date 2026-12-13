# Site DNA — Skriptr (https://skriptr.ai/)

AUDIT_MODE: high-fidelity
Captured 2026-12-07 at 1280x800 in the built-in browser. Marketing home only; the product itself sits behind login. Values from computed styles unless marked "~" (estimated from screenshots). Cookie banner declined ("Only necessary").
Known gaps: sections 6 to 9 (testimonials, pricing, FAQ, close) were measured but not screenshotted; no per-element hover capture; the Lottie-like demo cards are real DOM, not media.

---

## 1.1 PAGE ARCHITECTURE

Total viewport sections: 9 `<section>` tags in `.landing-page` + fixed header + footer (page 11,980px)
Section-identification strategy used: `<section>` tags (class names lp-hero, lp-proofband, lp-film, lp-exam, lp-term, lp-love, lp-pricing, lp-faq, lp-close)

```
╔════════════════════════════════════════════════════════════════╗
║ NAV (fixed, h65) transparent over hero, paper bg when scrolled  ║
╠════════════════════════════════════════════════════════════════╣
║ S1 lp-hero      y=0     h800   BG #faf9f7 + full-bleed illustrated library photo, centred serif H1
╠════════════════════════════════════════════════════════════════╣
║ S2 lp-proofband y=800   h202   "Used by students at 150+ universities." logo band
╠════════════════════════════════════════════════════════════════╣
║ S3 lp-film      y=1002  h781   H2 "Context is everything." + video card (1:36) on dark-green rounded frame
╠════════════════════════════════════════════════════════════════╣
║ S4 lp-exam      y=1748  h1223  BG #2f3a2b, radius 36 36 0 0   serif H2 + live quiz card + feature list
╠════════════════════════════════════════════════════════════════╣
║ S5 lp-term      y=2971  h4640  BG #2f3a2b, radius 0 0 36 36   "From the first lecture to the exam." sticky-scroll product demo
╠════════════════════════════════════════════════════════════════╣
║ S6 lp-love      y=7575  h1072  testimonials
║ S7 lp-pricing   y=8647  h1159  "Free to start. Pro when the deadlines start."
║ S8 lp-faq       y=9806  h794   "Questions students ask" (FAQ schema)
║ S9 lp-close     y=10600 h786   "The work gets better. So do you."
║ FOOTER lp-footer lp-forest y=11386 h594 BG #2f3a2b
╚════════════════════════════════════════════════════════════════╝
```
OVERLAPPING sections: S4 and S5 are one continuous dark-green block whose outer corners are rounded 36px (top of S4, bottom of S5). A decorative plant illustration overlaps the S3 video frame top-right and a seated-reader illustration overlaps its bottom-left.

## 1.2 DESIGN TOKENS

```
PALETTE:
  Paper        "warm off-white": #f7f4ed body | #faf9f7 section bg | #f4f1eb | #e5e2dc hairlines (most used colour, 1,708 uses)
  Ink          "warm black":    #1c1b18 headings | #1c1b17 body
  Muted        :                #5c5a54 paragraphs | #8e8c85 labels | #75726c
  Forest       "dark olive green": #2f3a2b feature sections + footer
  Brand green  "sage/forest":   #3e7a5f primary button (shadow rgba(62,122,95,.65) 0 20px 44px -18px)
  Success      :                #1f8a5b correct-answer states only
  Translucent  :                rgba(244,241,235,.68) text on dark, rgba(28,27,24,.5)

TYPOGRAPHY SCALE:
  Role      | Family                  | Wt  | Size        | Tracking  | Line-Height
  Display   | Newsreader (serif)      | 400 | 64          | -2.05px   | 65.3 (1.02)
  H2 feature| Newsreader              | 400 | 61-63       | -2.2/-1.9px | tight
  H2 small  | Inter                   | 500 | 24          | -0.6px    | 30
  Body lead | Inter                   | 400 | 19          | -0.35px   | 29.5
  UI body   | Inter                   | 400 | 14          | -0.35px   | 21
  Feature list item | Inter           | 400 | 15          | -0.375px  | -
  Button    | Inter                   | 500 | 13-13.5     | -0.35px   | 21
  Mono/label| Geist Mono              | -   | small caps labels like "PACE FOR EXAM DAY", "QUESTION", "CASE"
  Other     | Be Vietnam Pro appears on 142 nodes (likely the embedded demo UI)
  ⚑ DRAMA NOTES: 64px light serif with strongly negative tracking against 13-15px Inter. Headlines are quiet but huge; UI text is tiny and tightly tracked. Do not lose the -0.03em serif tracking.

SPACING GRID: base 4/8px; buttons 8px 16px; sections 100px+ vertical rhythm
BORDER RADIUS: 4px (checks, chips) | 6px | 8px (buttons, inputs) | 12px (cards, modals) | 36px (dark section corners) | 9999px (pills; 37 uses)
SHADOW SYSTEM:
  button-green: rgba(62,122,95,.65) 0 20px 44px -18px
  card-soft:    rgba(28,27,24,.35) 0 14px 32px -18px
  floating-card: inset rgba(255,255,255,.08) 0 1px 0, rgba(28,27,24,.55) 0 48px 72px -40px, rgba(28,27,24,.35) 0 18px 32px -24px
  on-dark:      rgba(0,0,0,.55) 0 18px 40px -18px / rgba(0,0,0,.6) 0 22px 44px -20px
TEXTURE: none on UI; hero uses a soft illustrated photo
```

## 1.3 SECTION BLUEPRINTS

### SECTION 1: HERO
Height 800 | BG: full-bleed illustration of a sunlit library hall (paper-toned) | Content centred, max ~560px
```
│                  nav: skriptr. | Product▾ Company▾ AI modules Pricing | Download  Log in  [Start for free] │
│                                                                                                        │
│                          Your new                                                                      │
│                       study workspace.      (Newsreader 64/400, 2 lines, centred)                     │
│        Learn your course, prepare for the exam and write your papers,                                  │
│                   with our AI made for students.          (Inter 19, muted)                            │
│              [ Start for free → ]  [ ▶ Watch demo ]       (green solid 8px | white pill-ish soft shadow)│
│   photo continues: long wooden table, laptop open in the centre, plants, chairs                          │
```
### SECTION 3: FILM
Video card, 1:36, "Context is everything." serif over footage; frame = dark green rounded 24px with thick border; sage plant illustration top-right and a seated-reader illustration bottom-left overlap the frame. Caption below: "AI made studying faster. It did not make everyone smarter."

### SECTION 4: EXAM (dark)
```
│ H2 serif 61px "Exam prep, made from your own course."  [Start preparing for free] │
│ ┌ quiz card (white, r12, big soft shadow) ┐   Feature list (right)                │
│ │ ‹ 1 of 5 ›     • Revealed preference… │   ▣ Quizzes & flashcards   (ACTIVE: ink, 36px serif-like, icon tile)│
│ │ question 16px/500                       │     Past exam questions, graded the moment you answer.            │
│ │ 1 Use values only  ✓ Correct (selected) │     Quiz yourself →  (underlined)                                  │
│ │ 2 Non-use values only                    │   Visuals / Videos / Voice lessons / Mock exams / Progress (dimmed)│
│ │ Correct + explanation + source line      │                                                                    │
```
The right-hand list: active item full opacity with icon tile and sub-copy; inactive items ~35% opacity, large serif titles. Clicking switches the demo card on the left (quiz, flashcard "Click anywhere to reveal", visual, video lesson, voice "Got your lesson ready / Listening", mock exam, progress).

### SECTION 5: TERM (sticky product walkthrough)
Left: H2 "From the first lecture to the exam." + list (Add your course / Take notes in class / Ask about a reading / Write the assignment / Work with your group), active item underlined with a progress line. Right: a framed product screenshot (~500px tall, radius 12, inner border) whose content changes per step (add-course modal over a blurred workspace). Section height 4,640px implies scroll-pinned steps.

## 1.3b COMPOSITION MAPS: Hero
Element count: ~14 (illustration, not DOM)
```
BACKGROUND: sunlit hall, arched window left (tall panes, cypress outside), bookshelf right, doorway centre-back with second room
CENTER:    long wooden table running toward the viewer, open laptop centred (screen shows the product), potted plant in front
ABOVE:     nothing overlaps the headline; text sits on the pale wall/ceiling area
FLANKING:  6 chairs (sage green and terracotta, alternating), left plant in terracotta pot, right fig tree
FOREGROUND: open book, notebook with pen, two stacked green books, terracotta mug
AMBIENT:   warm daylight, soft floor reflections, paper-white haze at top fading into #faf9f7
```

## 1.4 ANIMATION TIMELINES
```
ANIMATION: lp-enter (scroll/enter reveal; [data-reveal] attribute)
Trigger: element enters viewport  Library: CSS keyframes + IntersectionObserver (noscript fallback sets opacity:1)
  t=0ms    element FROM opacity 0, translateY small
  t=0-900ms TO opacity 1, translateY 0   DURATION 900ms  EASING cubic-bezier(0.22,0.61,0.21,1)
  also transition: opacity .38s, transform .65s same easing, filter .38s (blur-in)
ANIMATION: lp-unis-drift  (university logo band) 80000ms linear infinite  (marquee)
ANIMATION: lp-exam-spin   800ms linear  (grading spinner "Grading your answers")
ANIMATION: hd-quiz-*      1400ms steps(1)  (scripted demo: answer highlight toggles frame by frame)
PROPERTIES ANIMATED: opacity, transform, filter, background
```

## 1.5 MICRO-INTERACTIONS
```
INTERACTION: primary CTA "Start for free" (nav and hero)
STATE   | background | color | transform | box-shadow | other
DEFAULT | #3e7a5f | #fff | none | none (hero: green glow 0 20px 44px -18px) | radius 8, pad 8px 16px, 13px/500
HOVER   | (not captured; transition declared on background and transform 200ms cubic-bezier(.22,.61,.21,1) → colour darkens and slight lift likely)
MECHANISM: CSS transition  DURATION 200ms  EASING cubic-bezier(0.22, 0.61, 0.21, 1)
INTERACTION: nav links: color .18s same easing; cards: transform .25s + box-shadow .25s + background .25s (lift on hover)
```

## 1.6 STATE MACHINES
```
STATE MACHINE: Feature switcher (S4)  Type: Toggle/cycler  States: Quizzes & flashcards | Visuals | Videos | Voice lessons | Mock exams | Progress
  Initial: Quizzes. Trigger: click (and auto-advance with the stepped hd-quiz animation inside the card).
  Transition: left card swaps content, right list swaps active styling (opacity 35% → 100%, icon tile fills).
STATE MACHINE: Quiz card  States: unanswered → selected-correct (row tinted #e8f3ee, green check, "Correct" label) → explanation + source line
STATE MACHINE: Flashcard  States: question → "Click anywhere to reveal" → answer with 3 self-rating buttons (No clue / Heard about it / I know this!)
STATE MACHINE: Pace panel  States: Behind | On pace | Ahead (segmented), text beneath changes
STATE MACHINE: Term walkthrough (S5) Type: scroll-pinned sequence, 5 steps (Add course … Group work)
```

## 1.7 SCROLL CHOREOGRAPHY MAP
```
Scroll % │ Viewport Position │ Event
0%       │ load              │ hero visible, nav transparent
~7%      │ film section      │ video card reveals (lp-enter)
~15%     │ exam section      │ dark block with rounded top corners rises; feature list active item = first
~25-64%  │ term section      │ pinned walkthrough (4,640px tall), steps change with scroll
~64%+    │ light sections    │ reveals on enter
SCROLL BEHAVIORS: no parallax measured; scroll uses smooth/hijacked behaviour (programmatic scrollTo did not move the page, wheel scrolling did); nav turns from transparent to paper after leaving the hero.
```

## 1.8 TECHNICAL STACK
```
Framework: React-style app with hashed chunk names, not Next.js (no __NEXT_DATA__), confidence medium
Animation: CSS keyframes + transitions; no GSAP or Lenis detected
Scroll:    native with pinned sections (CSS sticky) 
UI Lib:    Tailwind-style utility classes present, plus custom lp-* classes
Other:     1 video, 1 canvas, JSON-LD for FAQ and VideoObject, fonts Inter, Newsreader, Geist Mono, Be Vietnam Pro
Performance (one cold run): DOMContentLoaded 0.40s, load 3.15s, 154 requests, 4.4MB (mostly imagery)
```

## 1.9 MOTION PHILOSOPHY + COPY VOICE
```
MOTION PHILOSOPHY:
Calm and editorial. One easing curve (0.22, 0.61, 0.21, 1) runs through every transition, so everything decelerates the same way. Reveals are slow (0.9s) but small; the product demos use stepped animation to look like a real session. Remove the motion and the product demos would stop feeling alive, but the page would still read well.

COPY VOICE PATTERN:
  Tone:          warm, confident, slightly wry
  Sentence form: short full sentences with a turn ("AI made studying faster. It did not make everyone smarter.")
  Key device:    contrast then promise; "From X to Y" journeys
  Example pattern: "The work gets better. So do you."
```
