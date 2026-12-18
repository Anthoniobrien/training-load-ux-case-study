# 7. Design decisions

Each decision links back to a review finding ([01](01-problem.md)) and is
written so I can explain the trade-off in an interview.

| # | Decision | Why | Trade-off | Finding |
|---|---|---|---|---|
| D1 | Lead with one plain-language headline, metrics second | Athletes ask "what should I do today?", not "what is my ACWR?" | Experts must click once more to see numbers | F1 |
| D2 | Split into athlete and coach views | Different jobs: self-decision vs triage of many people | Two flows to maintain | F4 |
| D3 | Neutral load labels: "Lighter than usual / Within usual range / Ramping up faster than usual" | ACWR describes change; its link to injury is contested. Labels should not imply a risk score | Less "urgent" feel; may under-alert some users (test this) | F3 |
| D4 | Keep the 0.8 / 1.3 thresholds from v1 | Familiar to coaches; changing the maths is out of scope for a UX iteration | Still arbitrary cut-offs; flagged in the expert view | F3 |
| D5 | HRV status from a 7-day rolling average of ln(RMSSD), not one reading | Rolling averages are recommended for HRV-guided training (Plews et al., 2013). In the synthetic squad, single-day readings put 6 of 8 athletes below normal; the rolling average put 3 | Slower to react to a sudden drop | F8 |
| D6 | No dual-axis charts: weekly load and ACWR on separate charts | Two scales on one chart invite false comparisons | More vertical scrolling | F2 |
| D7 | Expert metrics behind a toggle, with the caveat next to the chart | Keeps the default view simple, keeps the science visible for students and physios | Hidden features are discovered less | F1, F3 |
| D8 | In-app logging with CR-10 verbal anchors and a live load preview | Logging is the step most likely to be dropped; anchors improve rating consistency | Manual entry still needs discipline | F5 |
| D9 | Profile inputs (HR rest/max, sex) moved out of the first screen | Show value first; TRIMP is only in the expert path | TRIMP not shown by default | F6 |
| D10 | Coach flags are explainable reasons, not a single score | Coaches need to know *why* to start a conversation; a composite score would hide that | A coach must read up to three chips | F4 |
| D11 | Silence ("No log for 3+ days") is a flag | Missing data is often the first sign something is wrong (assumption A5) | May annoy athletes who rest | — |
| D12 | Messages suggest, never prescribe ("Consider an easier day", "talk it through with your coach") | The tool is a monitoring aid, not medical advice | Less directive | F3 |

## Proposed changes to the Streamlit app

If testing supports the decisions above, these are the code changes for
`training-load-dashboard` v2, as small separate pull requests:

1. Replace the four KPI tiles with a headline card and three plain-language tiles (D1).
2. Rename `acwr_zone()` labels to the neutral wording (D3) and add a unit test for the new labels.
3. Add a `rolling_days=7` option to `hrv_readiness()` and use it by default in the UI (D5).
4. Split the dual-axis figure into two charts (D6).
5. Move ACWR, monotony and the data table into an "Expert metrics" expander (D7).
6. Add a simple session entry form that appends to the CSV (D8).
7. Later: a multi-athlete squad page reading one CSV per athlete from a folder (D2, D10).
