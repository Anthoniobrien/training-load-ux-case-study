# Training Load Dashboard: UX case study

A UX redesign of my open-source
[training-load-dashboard](https://github.com/Anthoniobrien/training-load-dashboard),
from a single page of sport-science metrics to two focused views: one that
helps an **athlete** decide how today's session should go, and one that helps a
**coach** see who needs a check-in. Includes an expert review, proto-personas,
a research plan, journeys, screen specs, design decisions, success metrics and
a clickable prototype.

**[▶ Try the clickable prototype](https://anthoniobrien.github.io/training-load-ux-case-study/)**
(or open `prototype/index.html` locally). All athletes and data are synthetic.

![Athlete Today screen](assets/today.png)

> **Status: v0.1, research not yet run.** Personas and journeys are
> clearly marked assumptions. The next step is 8 interviews and 8 usability
> tests ([research plan](docs/03-research-plan.md)).

## The problem

Version 1 of the dashboard calculates the right numbers (session-RPE load,
ACWR, monotony, HRV readiness) but presents them like a research paper: raw
values, a dual-axis chart and a disclaimer at the bottom. An athlete looking
at `ACWR 1.42 (high)` cannot tell what to do, and a coach with 15 athletes has
to upload a CSV per person.

> **How might we** turn a training log into one clear, honest answer to "how
> should today go?" for athletes, and "who should I talk to?" for coaches,
> without overstating what the science can predict?

## Process

| Step | Output |
|---|---|
| 1. Expert review of v1 against Nielsen's heuristics | [8 findings, rated by severity](docs/01-problem.md) |
| 2. Proto-personas (athlete, coach) with testable assumptions | [Personas](docs/02-users-and-personas.md), [assumptions log](docs/assumptions-log.md) |
| 3. Research plan: interviews, usability tests, ethics, GDPR | [Research plan](docs/03-research-plan.md), [interview guide](docs/04-interview-guide.md) |
| 4. Current and future journeys | [User journeys](docs/05-user-journeys.md) |
| 5. Screen specs and clickable prototype | [Screen specs](docs/06-screen-specs.md), [prototype](prototype/index.html) |
| 6. Decisions and proposed code changes | [Design decisions](docs/07-design-decisions.md) |
| 7. How success is measured | [Success metrics](docs/08-success-metrics.md) |

## Key design decisions

1. **Answer first, metrics second.** One headline ("Worth a check-in today")
   with a reason, then three tiles in plain words. Numbers sit behind "Why this?".
2. **Honest wording.** ACWR is shown as "Ramping up faster than usual", never
   as a risk score, because its link to injury is contested
   (Impellizzeri et al., 2020).
3. **Less noisy HRV.** Status uses a 7-day rolling average of ln(RMSSD). In
   the synthetic squad this cut "below normal" flags from 6 of 8 athletes to 3.
4. **Two views for two jobs.** A coach squad list sorted by who needs
   attention, with the reason spelled out on each flag.
5. **One measure per chart**, status never shown by colour alone.

| Coach squad view | Trends with expert metrics |
|---|---|
| ![Squad](assets/coach.png) | ![Trends](assets/trends.png) |

## How to run

**Open the prototype:** double-click `prototype/index.html`. No install needed.

**Run the tests** (needs [Node.js](https://nodejs.org) 20 or newer).
In Windows PowerShell:

```powershell
cd training-load-ux-case-study
node --test
```

macOS or Linux: the same command in a terminal.

The tests check the prototype's logic (load maths, plain-language labels, that
no message mentions injury or risk) and that every link in these docs works.
CI runs them on every push, and a second workflow publishes the prototype to
GitHub Pages.

## Repository structure

```
├── docs/                 # the case study, numbered in reading order
├── prototype/
│   ├── index.html        # clickable prototype (no build step)
│   ├── app.js            # screens, routing, SVG charts
│   ├── logic.js          # pure functions: metrics + plain-language wording
│   └── styles.css
├── assets/               # screenshots
├── tests/                # node --test: logic and link checks
└── .github/workflows/    # CI and GitHub Pages
```

## What I learned

- **Correct is not the same as useful.** v1 was scientifically careful, but
  the care lived in a footnote. Moving the caveat into the wording itself
  ("faster than usual" instead of "high") did more than a disclaimer.
- **Simulating the data exposed a design flaw.** Building a synthetic squad
  showed that single-day HRV readings flag most athletes on any given day,
  which would teach coaches to ignore flags.
- **Separate users, separate questions.** Athletes and coaches look at the
  same numbers but ask different questions, so they need different screens.
- **Write assumptions down before research.** Each persona lists what it
  assumes, so interviews can prove me wrong.

## Next steps

- [ ] Run 5 athlete and 3 coach interviews; update personas and journeys
- [ ] Usability test the prototype (tasks T1-T5), report SUS and task times
- [ ] Ship the proposed changes to the Streamlit app as small pull requests

## References

- Foster C et al. (2001). A new approach to monitoring exercise training. *J Strength Cond Res*.
- Williams S et al. (2017). Better way to determine the acute:chronic workload ratio? *Br J Sports Med*.
- Plews DJ et al. (2013). Training adaptation and heart rate variability in elite endurance athletes. *Sports Med*.
- Impellizzeri FM et al. (2020). Acute:chronic workload ratio: conceptual issues and fundamental pitfalls. *Int J Sports Physiol Perform*.
- Nielsen J, Landauer TK (1993). A mathematical model of the finding of usability problems. *INTERCHI '93*.

## Data and privacy

All data is synthetic and generated in `prototype/logic.js`. Names in the coach
view are fictional. No real athlete, patient or research participant data is
stored in this repository.

## Licence

MIT, see [LICENSE](LICENSE).
