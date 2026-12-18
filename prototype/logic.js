/*
 * logic.js - the pure "brains" of the prototype.
 *
 * Everything here is a plain function with no DOM access, so it can be
 * unit-tested in Node (see tests/logic.test.js) and reused by app.js in the
 * browser. The maths mirrors the training-load-dashboard repo:
 *   - session-RPE load = RPE x minutes (Foster et al., 2001)
 *   - ACWR with EWMA, lambda = 2 / (N + 1) (Williams et al., 2017)
 *   - HRV readiness = z-score of ln(RMSSD) vs the previous 28 days (Plews et al., 2013)
 *
 * The design change is in the *wording*: numbers are translated into plain
 * language with neutral, non-alarming labels (see docs/07-design-decisions.md).
 *
 * All data is synthetic. No real athlete or patient data is used.
 */
(function (root) {
  "use strict";

  // ---------------------------------------------------------------------
  // Synthetic data
  // ---------------------------------------------------------------------

  /** Small seeded random number generator so the demo looks the same every time. */
  function mulberry32(seed) {
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function addDays(isoDate, n) {
    const d = new Date(isoDate + "T00:00:00Z");
    d.setUTCDate(d.getUTCDate() + n);
    return d.toISOString().slice(0, 10);
  }

  /**
   * Make a synthetic training log.
   * rampFactor > 1 makes the last 10 days heavier; hrvDip lowers HRV at the end.
   * stopLoggingDaysAgo leaves the most recent days empty (a "silent" athlete).
   */
  function makeAthlete({ seed = 1, days = 70, endDate = "2026-12-18",
    rampFactor = 1, hrvDip = 0, baseRmssd = 62, stopLoggingDaysAgo = 0 } = {}) {
    const rand = mulberry32(seed);
    // Typical week: rest, easy, hard, easy, rest, hard, long (index = day % 7)
    const pattern = [0, 0.5, 0.85, 0.5, 0, 0.8, 1];
    const sessions = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = addDays(endDate, -i);
      if (i < stopLoggingDaysAgo) continue;
      const intensity = pattern[(days - 1 - i) % 7];
      const late = i < 10;
      const ramp = late ? rampFactor : 1;
      const lnBase = Math.log(baseRmssd) - (late ? hrvDip * (1 - i / 10) : 0);
      const rmssd = Math.round(Math.exp(lnBase + (rand() - 0.5) * 0.16) * 10) / 10;
      if (intensity === 0) {
        sessions.push({ date, durationMin: 0, rpe: 0, rmssd });
        continue;
      }
      const durationMin = Math.round((35 + 55 * intensity + rand() * 15) * ramp);
      const rpe = Math.min(10, Math.max(1, Math.round(2 + 6 * intensity + (rand() - 0.5) * 2)));
      sessions.push({ date, durationMin, rpe, rmssd });
    }
    return sessions;
  }

  // ---------------------------------------------------------------------
  // Metrics
  // ---------------------------------------------------------------------

  function sessionLoad(rpe, durationMin) {
    if (!(rpe >= 0 && rpe <= 10)) throw new RangeError("RPE must be on the CR-10 scale (0-10)");
    if (!(durationMin >= 0)) throw new RangeError("Duration cannot be negative");
    return rpe * durationMin;
  }

  /** One row per calendar day (rest days = 0 load). rmssd is the last value logged that day. */
  function dailySeries(sessions, endDate, days) {
    const byDate = new Map();
    for (const s of sessions) {
      const row = byDate.get(s.date) || { load: 0, rmssd: null };
      row.load += sessionLoad(s.rpe, s.durationMin);
      if (s.rmssd != null) row.rmssd = s.rmssd;
      byDate.set(s.date, row);
    }
    const out = [];
    for (let i = days - 1; i >= 0; i--) {
      const date = addDays(endDate, -i);
      const row = byDate.get(date) || { load: 0, rmssd: null };
      out.push({ date, load: row.load, rmssd: row.rmssd, logged: byDate.has(date) });
    }
    return out;
  }

  /** Exponentially weighted moving average, lambda = 2 / (N + 1), seeded with the first value. */
  function ewma(values, n) {
    const lambda = 2 / (n + 1);
    const out = [];
    let prev = null;
    for (const v of values) {
      prev = prev === null ? v : lambda * v + (1 - lambda) * prev;
      out.push(prev);
    }
    return out;
  }

  /** ACWR (EWMA 7 / EWMA 28). Returns null for the first 27 days (not enough history). */
  function acwrSeries(loads, acute = 7, chronic = 28) {
    const a = ewma(loads, acute);
    const c = ewma(loads, chronic);
    return loads.map((_, i) => (i < chronic - 1 || c[i] === 0 ? null : a[i] / c[i]));
  }

  function mean(xs) { return xs.reduce((s, x) => s + x, 0) / xs.length; }
  function sd(xs) {
    const m = mean(xs);
    return Math.sqrt(xs.reduce((s, x) => s + (x - m) ** 2, 0) / (xs.length - 1));
  }

  /**
   * HRV readiness for each day.
   * "Today" = 7-day rolling mean of ln(RMSSD) (needs >= 3 readings), which
   * smooths day-to-day noise (Plews et al., 2013). It is compared with the
   * mean and SD of daily ln(RMSSD) over the previous `window` days.
   * Returns a z-like score in baseline SD units, or null without enough data.
   */
  function hrvZSeries(rmssd, window = 28, minDays = 14, rolling = 7) {
    return rmssd.map((v, i) => {
      const recent = rmssd.slice(Math.max(0, i - rolling + 1), i + 1).filter((x) => x != null).map(Math.log);
      if (v == null || recent.length < 3) return null;
      const past = rmssd.slice(Math.max(0, i - rolling + 1 - window), i - rolling + 1).filter((x) => x != null).map(Math.log);
      if (past.length < minDays) return null;
      const s = sd(past);
      return s === 0 ? 0 : (mean(recent) - mean(past)) / s;
    });
  }

  /** Personal "normal range" band for the HRV chart: baseline +/- 0.5 SD (in ms). */
  function hrvBand(rmssd, i, window = 28, minDays = 14) {
    const past = rmssd.slice(Math.max(0, i - window), i).filter((x) => x != null).map(Math.log);
    if (past.length < minDays) return null;
    const m = mean(past), s = sd(past);
    return { low: Math.exp(m - 0.5 * s), mid: Math.exp(m), high: Math.exp(m + 0.5 * s) };
  }

  // ---------------------------------------------------------------------
  // Plain-language translation (the UX layer)
  // ---------------------------------------------------------------------

  /** Load trend in words. Thresholds 0.8 / 1.3 kept from the original app, but labels are neutral. */
  function classifyLoad(acwr) {
    if (acwr == null || Number.isNaN(acwr)) return { key: "unknown", label: "Not enough history yet" };
    if (acwr < 0.8) return { key: "lower", label: "Lighter than usual" };
    if (acwr <= 1.3) return { key: "usual", label: "Within usual range" };
    return { key: "higher", label: "Ramping up faster than usual" };
  }

  /** HRV in words, using +/- 0.5 SD as the smallest meaningful change. */
  function classifyHrv(z) {
    if (z == null || Number.isNaN(z)) return { key: "unknown", label: "No morning reading" };
    if (z < -0.5) return { key: "below", label: "Below normal range" };
    if (z > 0.5) return { key: "above", label: "Above normal range" };
    return { key: "typical", label: "Within normal range" };
  }

  /**
   * Today's headline for the athlete. Deliberately framed as a prompt for
   * reflection, never as a medical or injury-risk statement.
   */
  function todayMessage(loadKey, hrvKey, audience = "athlete") {
    const c = audience === "coach";
    const their = c ? "their" : "your";
    if (hrvKey === "below" && loadKey === "higher") {
      return { tone: "check", headline: "Worth a check-in today",
        detail: c ? "Load has climbed quickly and morning HRV is below their normal range. Consider asking how they feel before the session."
                  : "Your load has climbed quickly and your morning HRV is below your normal range. Consider an easier day and talk it through with your coach." };
    }
    if (hrvKey === "below") {
      return { tone: "check", headline: "Recovery looks lower than usual",
        detail: c ? "Morning HRV is below their normal range. A quick question in the warm-up may be enough."
                  : "Your morning HRV is below your normal range. Notice how you feel in the warm-up and adjust if needed." };
    }
    if (loadKey === "higher") {
      return { tone: "note", headline: c ? "Building quickly" : "You are building quickly",
        detail: `Recent load is ramping up faster than usual. That can be planned. Check it matches what ${c ? "you" : "you and your coach"} intended.` };
    }
    if (hrvKey === "unknown" || loadKey === "unknown") {
      return { tone: "info", headline: "Keep logging to unlock insights",
        detail: `About four weeks of sessions and two weeks of morning HRV readings are needed to compare today against ${their} normal.` };
    }
    return { tone: "ok", headline: "On track",
      detail: `Load and recovery are in ${their} usual range.${c ? "" : " Train as planned."}` };
  }

  /** Sum of load per 7-day block, oldest first, ending on the last day. */
  function weeklyTotals(daily, weeks = 8) {
    const out = [];
    for (let w = weeks - 1; w >= 0; w--) {
      const end = daily.length - w * 7;
      const block = daily.slice(Math.max(0, end - 7), end);
      if (block.length === 0) continue;
      out.push({ weekEnding: block[block.length - 1].date, load: block.reduce((s, d) => s + d.load, 0) });
    }
    return out;
  }

  /** Training monotony (weekly mean / SD of daily load) over the last 7 days (Foster, 1998). */
  function monotony(daily) {
    const last = daily.slice(-7).map((d) => d.load);
    const s = sd(last);
    return s === 0 ? null : mean(last) / s;
  }

  function daysSinceLastLog(daily) {
    for (let i = daily.length - 1; i >= 0; i--) if (daily[i].logged) return daily.length - 1 - i;
    return daily.length;
  }

  /** Everything the screens need for one athlete. */
  function summarise(sessions, endDate = "2026-12-18", days = 70, audience = "athlete") {
    const daily = dailySeries(sessions, endDate, days);
    const loads = daily.map((d) => d.load);
    const acwr = acwrSeries(loads);
    const z = hrvZSeries(daily.map((d) => d.rmssd));
    const lastAcwr = acwr[acwr.length - 1];
    const lastZ = z[z.length - 1];
    const load = classifyLoad(lastAcwr);
    const hrv = classifyHrv(lastZ);
    const weeks = weeklyTotals(daily, 8);
    const thisWeek = weeks[weeks.length - 1].load;
    const usualWeek = mean(weeks.slice(-5, -1).map((w) => w.load));
    const silentDays = daysSinceLastLog(daily);
    return {
      daily, acwr, z, weeks, load, hrv,
      lastAcwr, lastZ, thisWeek, usualWeek,
      weekChangePct: usualWeek ? Math.round(((thisWeek - usualWeek) / usualWeek) * 100) : null,
      monotony: monotony(daily),
      silentDays,
      message: todayMessage(load.key, hrv.key, audience),
    };
  }

  /** Reasons a coach might want to check in. Empty list = nothing to flag. */
  function checkInReasons(summary) {
    const reasons = [];
    if (summary.load.key === "higher") reasons.push("Load ramping up");
    if (summary.hrv.key === "below") reasons.push("HRV below normal");
    if (summary.silentDays >= 3) reasons.push(`No log for ${summary.silentDays} days`);
    return reasons;
  }

  const api = {
    mulberry32, addDays, makeAthlete, sessionLoad, dailySeries, ewma, acwrSeries,
    hrvZSeries, hrvBand, classifyLoad, classifyHrv, todayMessage, weeklyTotals,
    monotony, daysSinceLastLog, summarise, checkInReasons,
  };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  else root.TL = api;
})(typeof globalThis !== "undefined" ? globalThis : this);
