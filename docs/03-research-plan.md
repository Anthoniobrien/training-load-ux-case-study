# 3. Research plan

**Status: planned, not yet run.** Target: run in January-February 2027.

## Research goals

1. Understand how recreational endurance athletes and club coaches decide what to do with a planned session today.
2. Learn which signals (feel, RPE, HRV, load, sleep, coach advice) they trust and why.
3. Test whether the redesign's plain-language summary and coach squad view are understood correctly and quickly.

## Research questions

| Question | Tests assumption |
|---|---|
| How do athletes decide to keep, swap or skip a session? | A1 |
| What is the smallest amount of logging they will do every day? | A2 |
| How do people react to risk-style colour warnings? | A3 |
| When, where and on what device do coaches review athlete data? | A4 |
| Which signals make a coach reach out to an athlete? | A5, A6 |

## Methods

| Phase | Method | Participants | Output |
|---|---|---|---|
| 1. Discover | 45-min semi-structured interviews ([guide](04-interview-guide.md)) | 5 athletes, 3 coaches | Affinity map, updated personas, journey map |
| 2. Evaluate | 30-min moderated usability test of the [prototype](../prototype/index.html), think-aloud | 5 athletes, 3 coaches (new people) | Task success, time on task, SUS, issues list |
| 3. Iterate | Fix top issues, re-test the worst task with 3 people | 3 | Before/after comparison |

Five participants per round finds most usability problems for a single user
group (Nielsen & Landauer, 1993). Two user groups means a few more.

## Recruitment

- Running and triathlon clubs in Halland and Västra Götaland, university sports clubs, my own network.
- Screener: trains 3+ times a week for an endurance event, or coaches at least 5 endurance athletes.
- Mix of watch users and non-users, at least 2 women and 2 men per group.

## Ethics and data protection

- This is a portfolio project, not a clinical study, and collects no health data from participants. Participants use the prototype's **synthetic** data only.
- Written informed consent before each session; participants can withdraw at any time.
- Notes are pseudonymised (P1, P2...). No names, recordings or contact details are committed to GitHub. Raw notes live outside the repo (`research-raw/` is git-ignored).
- Under GDPR, recordings and notes are deleted within 6 months of the project ending.

## Usability test tasks

| ID | Persona | Task | Success criterion |
|---|---|---|---|
| T1 | Athlete | "Based on this screen, would you do your planned hard session today? Why?" | Correctly explains the status and its reason |
| T2 | Athlete | "Log yesterday's 50-minute tempo run." | Completed in under 30 s without help |
| T3 | Athlete | "Has your training gone up or down over the last month?" | Correct answer from the Trends screen |
| T4 | Coach | "Who would you talk to before tonight's session, and why?" | Names the flagged athletes and a correct reason within 60 s |
| T5 | Coach | "Is Noah's HRV drop a one-off or a trend?" | Uses the HRV chart to answer correctly |

## Timeline (part-time)

| Week | Activity |
|---|---|
| 1 | Recruit, finalise guide, pilot with one friend |
| 2-3 | Interviews and synthesis |
| 4 | Update personas, journeys and prototype |
| 5 | Usability tests |
| 6 | Iterate and write up findings in this repo |
