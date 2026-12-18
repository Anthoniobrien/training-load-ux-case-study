# 1. Problem and expert review

## Problem statement

Recreational endurance athletes and the coaches who support them already log
sessions, but the numbers rarely change what they do next. My
[training-load-dashboard](https://github.com/Anthoniobrien/training-load-dashboard)
calculates the right sport-science metrics (session-RPE, TRIMP, ACWR,
monotony, HRV readiness), yet version 1 shows them the way a researcher would:
one page, four KPI tiles, a dual-axis chart and a data table.

> **How might we** turn a training log into one clear, honest answer to
> "how should today go?" for athletes, and "who should I talk to?" for coaches,
> without overstating what the science can predict?

## Scope

| In scope | Out of scope (for now) |
|---|---|
| Athlete daily summary, session logging, trends | Wearable integrations (Garmin, Polar, Strava) |
| Coach squad overview and athlete detail | Training plan builder, messaging |
| Wording, information hierarchy, chart design, accessibility | Native mobile app, accounts and login |

## Expert review of version 1

Before talking to users I reviewed the existing Streamlit app
(`app/dashboard.py`) against Nielsen's 10 usability heuristics and basic
data-visualisation guidance. Severity: 1 = cosmetic, 4 = blocks the task.

| # | Finding | Heuristic | Severity |
|---|---|---|---|
| F1 | KPI tiles show raw numbers (`ACWR 1.42`, `Monotony 2.1`) with no meaning attached. A non-expert cannot tell if 1.42 is good or bad. | Match between system and real world | 4 |
| F2 | Load bars and the ACWR line share one chart with two y-axes. Readers compare the heights of two unrelated scales. | Aesthetic and minimalist design | 3 |
| F3 | ACWR zones are labelled "low / moderate / high / very high". Without a reference point "high" reads as "high risk", for a metric whose injury-prediction value is contested (Impellizzeri et al., 2020). The disclaimer sits at the very bottom of the page. | Match between system and real world; honesty | 3 |
| F4 | One page serves athletes and coaches. A coach with 15 athletes must re-upload a CSV per person. | Flexibility and efficiency of use | 4 |
| F5 | Logging happens outside the app (spreadsheet then CSV upload). This is the step most likely to be dropped. | Error prevention; efficiency | 4 |
| F6 | Sidebar asks for resting HR, max HR and sex before showing anything useful. | Recognition rather than recall | 2 |
| F7 | The 0.8-1.3 band on the chart is shown only as a faint green fill, with no label or text equivalent. | Accessibility (WCAG 1.4.1) | 2 |
| F8 | HRV status ("below baseline") is based on a single morning reading, which is noisy and can flip day to day. In the synthetic squad, single-day readings put 6 of 8 athletes "below baseline". | Match with real world (science) | 3 |

These findings are my own expert judgement, not user evidence. The research
plan ([03](03-research-plan.md)) is designed to confirm or reject them.
