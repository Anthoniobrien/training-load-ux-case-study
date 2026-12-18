# 8. Success metrics

How I will know the redesign is better than v1. Baselines come from testing
v1 with the same tasks; targets are my assumptions until measured.

## Usability test metrics (research phase)

| Metric | How measured | v1 baseline | Target |
|---|---|---|---|
| Comprehension (T1) | Athlete correctly explains today's status and reason | To measure | 4 of 5 participants |
| Logging time (T2) | Seconds to log a session | To measure (CSV workflow) | Under 30 s median |
| Coach triage (T4) | Seconds to name athletes needing a check-in, with a correct reason | To measure | Under 60 s, 3 of 3 coaches |
| Misreading of risk | Participants who describe the load status as an injury prediction | To measure | 0 of 5 |
| System Usability Scale | SUS questionnaire after the test | To measure | 68 or higher (above average) |

## Product metrics (if the tool were live)

| Metric | Why it matters | Guardrail |
|---|---|---|
| Logging adherence: % of days with a log over 4 weeks | No data, no insight | Watch for logging fatigue in week 3-4 |
| Weekly active coaches opening the Squad view before sessions | Core coach job | |
| Flag-to-conversation rate (self-reported by coaches) | Flags lead to action | Too many flags = alert fatigue; aim for under 30% of a squad flagged on a typical day |
| "Did this help you decide today?" one-tap rating | Direct value check | |

## What would make me change direction

- Athletes still read "Ramping up faster than usual" as dangerous: rework wording again.
- Coaches ignore flags because there are too many: raise thresholds or add snooze.
- Nobody logs RPE: explore importing from watches before adding more features.
