# 6. Screen specs

The [clickable prototype](../prototype/index.html) implements these screens.
Open it by double-clicking `prototype/index.html`; no install needed.

## Information architecture

```
Choose role
├── Athlete
│   ├── Today        (default)
│   ├── Log session
│   └── Trends       (+ "Show expert metrics")
└── Coach
    ├── Squad        (default)
    └── Athlete detail (Today + Trends, coach wording)
```

## S1 Today (athlete)

![Today screen](../assets/today.png)

| Element | Content | Rules |
|---|---|---|
| Headline card | Icon + headline + one-sentence reason + actions | Tone from `todayMessage()`: ✓ On track, ! Building quickly, ◆ Worth a check-in, i Keep logging. Never uses "risk", "injury" or "danger". |
| Tile: This week's load | Sum of last 7 days (AU) and % vs the 4 weeks before | "What is this?" explains RPE × minutes |
| Tile: Load trend | Plain-language status from ACWR | ACWR value only inside "Why this?" |
| Tile: Morning HRV | Plain-language status from 7-day rolling ln(RMSSD) | z-score only inside "Why this?" |
| Primary action | "Log today's session" | 44 px minimum touch target |

**States:** fewer than 28 days of data shows "Keep logging to unlock insights"
with tile status "Not enough history yet".

## S2 Log session (athlete)

![Log screen](../assets/log.png)

| Field | Input | Validation |
|---|---|---|
| Date | Date picker, default today, max today | Required |
| Duration | Number, minutes | 1-600 |
| Effort | 11 large buttons, CR-10 with verbal anchors (Foster et al., 2001) | Default 5; asked ~30 min after the session |
| Morning HRV | Number, ms, optional | 5-250 |
| Live preview | "Session load: 5 × 45 min = 225 AU" | Teaches the formula while logging |

Saving returns to Today with a confirmation toast.

## S3 Trends (athlete)

![Trends screen](../assets/trends.png)

- **Weekly load**: bar chart, 8 weeks, one y-axis, hover tooltip per bar.
- **Morning HRV**: daily dots with the personal normal range drawn as a grey band, hover crosshair.
- **Show expert metrics** (off by default): ACWR line with a labelled 0.8-1.3 band and the evidence caveat beside it, monotony, and a 14-day data table.

## S4 Squad (coach)

![Squad screen](../assets/coach.png)

| Column | Content |
|---|---|
| Athlete | Name, links to detail |
| Check-in? | Chips naming each reason: "Load ramping up", "HRV below normal", "No log for N days", or "No flags" |
| Load trend / Morning HRV | Same statuses as the athlete sees (icon + words) |
| This week (AU) | Right-aligned, tabular numbers |

Sorted by number of reasons, then name. Summary line: "5 of 8 athletes may
need a check-in before today's session." Rows are keyboard reachable (Tab, Enter).

## S5 Athlete detail (coach)

![Athlete detail](../assets/coach-detail.png)

Same layout as S1 and S3 with third-person wording ("their usual range",
"Consider asking how they feel before the session").

## Visual and accessibility rules

- Status colour is never the only cue: every status has an icon and words.
- One measure per chart, never two y-axes.
- Body text 16 px, contrast at least 4.5:1, touch targets at least 44 px.
- Works in light and dark mode (`prefers-color-scheme`).
- Skip link, visible focus states, `aria-live` on the headline card and toast.
