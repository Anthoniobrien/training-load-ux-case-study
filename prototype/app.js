/*
 * app.js - screens and routing for the clickable prototype.
 * Uses hash routes so it works by double-clicking index.html (no server needed).
 *   #/             choose a role
 *   #/today        athlete: today's summary
 *   #/log          athlete: log a session
 *   #/trends       athlete: 8-week trends
 *   #/coach        coach: squad overview
 *   #/coach/<id>   coach: one athlete
 */
(function () {
  "use strict";
  const TL = window.TL;
  const TODAY = "2026-12-18";
  const $main = document.getElementById("main");
  const $nav = document.getElementById("nav");
  const $tip = document.getElementById("tooltip");
  const $toast = document.getElementById("toast");

  // ---- Synthetic data (fictional names) --------------------------------
  const me = { id: "you", name: "You", sessions: TL.makeAthlete({ seed: 2, rampFactor: 1.6, hrvDip: 0.35 }) };
  const squad = [
    { id: "alva", name: "Alva", seed: 11 },
    { id: "noah", name: "Noah", seed: 12, rampFactor: 1.6, hrvDip: 0.4 },
    { id: "elsa", name: "Elsa", seed: 13, rampFactor: 1.5 },
    { id: "liam", name: "Liam", seed: 14, stopLoggingDaysAgo: 4 },
    { id: "maja", name: "Maja", seed: 15, hrvDip: 0.45 },
    { id: "hugo", name: "Hugo", seed: 16, rampFactor: 0.6 },
    { id: "saga", name: "Saga", seed: 17 },
    { id: "omar", name: "Omar", seed: 18, baseRmssd: 48 },
  ].map((a) => ({ ...a, sessions: TL.makeAthlete(a) }));

  const fmt = (n) => Math.round(n).toLocaleString("en-GB");
  const dateLabel = (iso) => new Date(iso + "T00:00:00Z").toLocaleDateString("en-GB", { day: "numeric", month: "short", timeZone: "UTC" });
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const ICON = { ok: "✓", note: "!", check: "◆", info: "i" };
  const DOT = { usual: "✓", typical: "✓", above: "✓", lower: "–", higher: "!", below: "◆", unknown: "?" };
  const status = (c) => `<span class="status s-${c.key}"><span class="dot" aria-hidden="true">${DOT[c.key]}</span>${esc(c.label)}</span>`;

  let role = "athlete";
  let showExpert = /expert=1/.test(location.search);

  function setNav(route) {
    const links = role === "coach"
      ? [["#/coach", "Squad"], ["#/", "Switch role"]]
      : [["#/today", "Today"], ["#/log", "Log session"], ["#/trends", "Trends"], ["#/", "Switch role"]];
    $nav.innerHTML = links.map(([h, t]) =>
      `<a href="${h}"${route.startsWith(h) && h !== "#/" ? ' aria-current="page"' : ""}>${t}</a>`).join("");
  }

  function toast(msg) {
    $toast.textContent = msg; $toast.hidden = false;
    clearTimeout(toast.t); toast.t = setTimeout(() => ($toast.hidden = true), 3000);
  }

  // ---- Charts (hand-rolled SVG, one y-axis each, hover tooltips) -------
  function showTip(evt, html) {
    $tip.innerHTML = html; $tip.hidden = false;
    const x = Math.min(evt.clientX + 12, window.innerWidth - 230);
    $tip.style.left = x + "px"; $tip.style.top = evt.clientY + 12 + "px";
  }
  function hideTip() { $tip.hidden = true; }

  function axis(W, H, pad, yMax, ticks, fmtY) {
    let g = '<g class="grid">';
    for (const t of ticks) {
      const y = pad.t + (H - pad.t - pad.b) * (1 - t / yMax);
      g += `<line x1="${pad.l}" x2="${W - pad.r}" y1="${y}" y2="${y}"/><text x="${pad.l - 6}" y="${y + 4}" text-anchor="end">${fmtY(t)}</text>`;
    }
    return g + "</g>";
  }

  function barChart(weeks, title) {
    const W = 640, H = 220, pad = { t: 12, r: 12, b: 28, l: 52 };
    const max = Math.max(...weeks.map((w) => w.load)) * 1.1;
    const step = Math.pow(10, Math.floor(Math.log10(max))) * (max > 5 * Math.pow(10, Math.floor(Math.log10(max))) ? 1 : 0.5);
    const ticks = []; for (let t = 0; t <= max; t += step) ticks.push(t);
    const bw = (W - pad.l - pad.r) / weeks.length;
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">` + axis(W, H, pad, max, ticks, fmt);
    weeks.forEach((w, i) => {
      const h = (H - pad.t - pad.b) * (w.load / max);
      const x = pad.l + i * bw + bw * 0.2, y = H - pad.b - h, wd = bw * 0.6;
      s += `<path class="bar" d="M${x},${H - pad.b} V${y + 4} q0,-4 4,-4 h${wd - 8} q4,0 4,4 V${H - pad.b} Z"/>`;
      s += `<rect class="hit" x="${pad.l + i * bw}" y="${pad.t}" width="${bw}" height="${H - pad.t - pad.b}" data-tip="Week ending ${dateLabel(w.weekEnding)}<br><b>${fmt(w.load)} AU</b>"/>`;
      s += `<text x="${pad.l + i * bw + bw / 2}" y="${H - 8}" text-anchor="middle">${dateLabel(w.weekEnding)}</text>`;
    });
    return s + "</svg>";
  }

  /** Line/dot chart with an optional shaded "usual range" band. points: [{date, v, band?}] */
  function lineChart(points, { title, yMin, yMax, ticks, fmtY, band, dots, tipLabel }) {
    const W = 640, H = 200, pad = { t: 12, r: 12, b: 28, l: 52 };
    const iw = W - pad.l - pad.r, ih = H - pad.t - pad.b;
    const X = (i) => pad.l + (iw * i) / (points.length - 1);
    const Y = (v) => pad.t + ih * (1 - (v - yMin) / (yMax - yMin));
    let s = `<svg class="chart" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(title)}">`;
    s += axis(W, H, pad, yMax - yMin, ticks.map((t) => t - yMin), (t) => fmtY(t + yMin));
    if (band === "fixed") s += `<rect class="bandrect" x="${pad.l}" width="${iw}" y="${Y(1.3)}" height="${Y(0.8) - Y(1.3)}"/>`;
    if (band === "series") {
      const up = [], lo = [];
      points.forEach((p, i) => { if (p.band) { up.push(`${X(i)},${Y(p.band.high)}`); lo.unshift(`${X(i)},${Y(p.band.low)}`); } });
      if (up.length) s += `<polygon class="bandrect" points="${up.concat(lo).join(" ")}"/>`;
    }
    const valid = points.map((p, i) => [p, i]).filter(([p]) => p.v != null);
    if (dots) valid.forEach(([p, i]) => (s += `<circle class="pt" r="4" cx="${X(i)}" cy="${Y(Math.max(yMin, Math.min(yMax, p.v)))}"/>`));
    else s += `<polyline class="ln" points="${valid.map(([p, i]) => `${X(i)},${Y(p.v)}`).join(" ")}"/>`;
    points.forEach((p, i) => {
      const back = points.length - 1 - i;
      if (back % 14 === 0) s += `<text x="${X(i)}" y="${H - 8}" text-anchor="${back === 0 ? "end" : "middle"}">${dateLabel(p.date)}</text>`;
    });
    const hw = iw / (points.length - 1);
    points.forEach((p, i) => {
      const tip = `${dateLabel(p.date)}<br><b>${p.v == null ? "No data" : tipLabel(p.v)}</b>`;
      s += `<rect class="hit" x="${X(i) - hw / 2}" y="${pad.t}" width="${hw}" height="${ih}" data-tip="${esc(tip)}" data-x="${X(i)}"/>`;
    });
    return s + `<line class="cross" y1="${pad.t}" y2="${H - pad.b}" x1="-10" x2="-10"/></svg>`;
  }

  function wireCharts() {
    $main.querySelectorAll(".chart").forEach((svg) => {
      const cross = svg.querySelector(".cross");
      svg.addEventListener("mousemove", (e) => {
        const r = e.target.closest(".hit");
        if (!r) return hideTip();
        showTip(e, r.dataset.tip);
        if (cross && r.dataset.x) { cross.setAttribute("x1", r.dataset.x); cross.setAttribute("x2", r.dataset.x); }
      });
      svg.addEventListener("mouseleave", () => { hideTip(); if (cross) { cross.setAttribute("x1", -10); cross.setAttribute("x2", -10); } });
    });
  }

  // ---- Screens ---------------------------------------------------------
  function screenRoles() {
    return `<h1>Who is using the dashboard?</h1>
      <p class="sub">The redesign splits the original single page into two views, one per user goal.</p>
      <div class="roles">
        <a class="card role" href="#/today" data-role="athlete"><div class="emoji" aria-hidden="true">🏃</div>
          <h2>I'm an athlete</h2><p class="muted">See how today compares with your normal, log a session in under 30 seconds, and spot trends.</p></a>
        <a class="card role" href="#/coach" data-role="coach"><div class="emoji" aria-hidden="true">📋</div>
          <h2>I'm a coach</h2><p class="muted">See which athletes might need a check-in before the session, without opening every profile.</p></a>
      </div>`;
  }

  function todayView(a, coachView) {
    const s = TL.summarise(a.sessions, TODAY, 70, coachView ? "coach" : "athlete");
    const m = s.message;
    const pct = s.weekChangePct;
    const who = coachView ? a.name : "you";
    return `
      <h1>${coachView ? esc(a.name) : "Today"}</h1>
      <p class="sub">${new Date(TODAY).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long" })}${coachView ? " · coach view" : ""}</p>
      <section class="card hero tone-${m.tone}" aria-live="polite">
        <div class="icon" aria-hidden="true">${ICON[m.tone]}</div>
        <div><h2>${esc(m.headline)}</h2><p>${esc(m.detail)}</p>
        ${coachView ? "" : '<div class="row"><a class="btn" href="#/log">Log today\'s session</a><a class="btn secondary" href="#/trends">See trends</a></div>'}</div>
      </section>
      <div class="grid">
        <section class="card tile"><div class="label">This week's load</div>
          <div class="value">${fmt(s.thisWeek)} <span class="hint">AU</span></div>
          <div class="muted">${pct == null ? "" : `${pct >= 0 ? "+" : ""}${pct}% vs ${who === "you" ? "your" : "their"} usual week (${fmt(s.usualWeek)})`}</div>
          <details><summary>What is this?</summary><p>Session load = effort (RPE 0-10) × minutes, summed over the last 7 days. "Usual" is the average of the 4 weeks before.</p></details>
        </section>
        <section class="card tile"><div class="label">Load trend</div>
          <div class="value-s">${status(s.load)}</div>
          <details><summary>Why this?</summary><p>Compares the last ~7 days with the last ~28 days (EWMA acute:chronic ratio${s.lastAcwr ? ` = ${s.lastAcwr.toFixed(2)}` : ""}). It describes change; it is not an injury predictor.</p></details>
        </section>
        <section class="card tile"><div class="label">Morning HRV</div>
          <div class="value-s">${status(s.hrv)}</div>
          <details><summary>Why this?</summary><p>Today's ln(RMSSD) compared with ${who === "you" ? "your" : "their"} previous 28 days. A change of more than half a standard deviation counts as meaningful${s.lastZ != null ? ` (today: ${s.lastZ.toFixed(1)} SD)` : ""}.</p></details>
        </section>
      </div>
      ${coachView ? `<section class="card"><h2>Trends</h2>${trendsBody(s)}</section>
        <p class="row"><a class="btn secondary" href="#/coach">← Back to squad</a></p>` : ""}`;
  }

  function trendsBody(s) {
    const pts = s.daily.slice(-56);
    const off = s.daily.length - 56;
    const rm = s.daily.map((d) => d.rmssd);
    const acwrPts = pts.map((d, i) => ({ date: d.date, v: s.acwr[off + i] }));
    const hrvPts = pts.map((d, i) => ({ date: d.date, v: d.rmssd, band: TL.hrvBand(rm, off + i) }));
    const hrvVals = hrvPts.filter((p) => p.v).map((p) => p.v);
    const lo = Math.floor(Math.min(...hrvVals) / 10) * 10, hi = Math.ceil(Math.max(...hrvVals) / 10) * 10;
    const hrvTicks = []; for (let t = lo; t <= hi; t += 10) hrvTicks.push(t);
    return `
      <h3>Weekly load</h3>
      <p class="muted">Total session load per week (AU). Hover a bar for details.</p>
      ${barChart(s.weeks, "Weekly training load, last 8 weeks")}
      <h3>Morning HRV vs personal normal range</h3>
      <p class="muted">Dots are daily readings (RMSSD, ms). The grey band is the personal normal range (28-day baseline ± 0.5 SD).</p>
      ${lineChart(hrvPts, { title: "Morning HRV, last 8 weeks", yMin: lo, yMax: hi, ticks: hrvTicks, fmtY: (v) => v, band: "series", dots: true, tipLabel: (v) => v.toFixed(1) + " ms" })}
      <div class="expert">
        <label class="toggle"><input type="checkbox" id="expert" ${showExpert ? "checked" : ""}> Show expert metrics</label>
        ${showExpert ? `
          <h3>Acute:chronic workload ratio (EWMA)</h3>
          <p class="muted">Grey band = 0.8-1.3. Shown as a descriptive aid only; the injury-risk evidence for ACWR is contested (Impellizzeri et al., 2020).</p>
          ${lineChart(acwrPts, { title: "ACWR, last 8 weeks", yMin: 0, yMax: 2, ticks: [0, 0.5, 1, 1.5, 2], fmtY: (v) => v.toFixed(1), band: "fixed", tipLabel: (v) => "ACWR " + v.toFixed(2) })}
          <p>Monotony (last 7 days): <b>${s.monotony ? s.monotony.toFixed(2) : "n/a"}</b></p>
          <details><summary>Data table</summary>
            <table><thead><tr><th>Date</th><th class="num">Load (AU)</th><th class="num">ACWR</th><th class="num">RMSSD (ms)</th></tr></thead><tbody>
            ${pts.slice(-14).reverse().map((d, i) => `<tr><td>${dateLabel(d.date)}</td><td class="num">${fmt(d.load)}</td><td class="num">${s.acwr[s.daily.length - 1 - i]?.toFixed(2) ?? "-"}</td><td class="num">${d.rmssd ?? "-"}</td></tr>`).join("")}
            </tbody></table></details>` : ""}
      </div>`;
  }

  function screenTrends() {
    const s = TL.summarise(me.sessions, TODAY);
    return `<h1>Trends</h1><p class="sub">Last 8 weeks. One measure per chart, each on its own scale.</p>
      <section class="card">${trendsBody(s)}</section>`;
  }

  const RPE_WORDS = ["Rest", "Very easy", "Easy", "Moderate", "Somewhat hard", "Hard", "", "Very hard", "", "", "Max"];
  function screenLog() {
    return `<h1>Log a session</h1><p class="sub">Three answers, about 20 seconds. Morning HRV is optional.</p>
      <form class="card" id="logform" novalidate>
        <label for="date">Date</label><input type="date" id="date" value="${TODAY}" max="${TODAY}" required>
        <label for="dur">How long? <span class="hint">minutes</span></label><input type="number" id="dur" min="1" max="600" value="45" required>
        <fieldset style="border:0;padding:0;margin:0"><legend style="font-weight:600;margin:16px 0 6px">How hard was it overall? <span class="hint">0-10, about 30 minutes after</span></legend>
          <div class="rpe">${RPE_WORDS.map((w, i) => `<input type="radio" name="rpe" id="rpe${i}" value="${i}" ${i === 5 ? "checked" : ""}><label for="rpe${i}">${i}<small>${w}</small></label>`).join("")}</div>
        </fieldset>
        <label for="hrv">Morning HRV <span class="hint">RMSSD in ms, optional</span></label><input type="number" id="hrv" min="5" max="250" step="0.1" placeholder="e.g. 58">
        <p class="preview" id="preview"></p>
        <div class="row"><button class="btn" type="submit">Save session</button><a class="btn secondary" href="#/today">Cancel</a></div>
      </form>`;
  }

  function wireLog() {
    const f = document.getElementById("logform");
    const upd = () => {
      const dur = +f.dur.value, rpe = +f.querySelector("input[name=rpe]:checked").value;
      document.getElementById("preview").textContent = dur > 0 ? `Session load: ${rpe} × ${dur} min = ${fmt(TL.sessionLoad(rpe, dur))} AU` : "Enter a duration above 0 minutes.";
    };
    f.addEventListener("input", upd); upd();
    f.addEventListener("submit", (e) => {
      e.preventDefault();
      const dur = +f.dur.value, rpe = +f.querySelector("input[name=rpe]:checked").value;
      if (!(dur > 0)) { f.dur.focus(); return; }
      const hrv = f.hrv.value ? +f.hrv.value : null;
      me.sessions.push({ date: f.date.value, durationMin: dur, rpe, rmssd: hrv });
      location.hash = "#/today";
      toast(`Saved: ${dur} min at RPE ${rpe}.`);
    });
  }

  function screenCoach() {
    const rows = squad.map((a) => ({ a, s: TL.summarise(a.sessions, TODAY) }))
      .map((r) => ({ ...r, reasons: TL.checkInReasons(r.s) }))
      .sort((x, y) => y.reasons.length - x.reasons.length || x.a.name.localeCompare(y.a.name));
    const n = rows.filter((r) => r.reasons.length).length;
    return `<h1>Squad</h1><p class="sub">${n} of ${rows.length} athletes may need a check-in before today's session. Sorted so they come first.</p>
      <section class="card"><table>
        <thead><tr><th>Athlete</th><th>Check-in?</th><th>Load trend</th><th>Morning HRV</th><th class="num">This week (AU)</th></tr></thead>
        <tbody>${rows.map(({ a, s, reasons }) => `
          <tr class="clickable" data-href="#/coach/${a.id}" tabindex="0">
            <td><a href="#/coach/${a.id}">${esc(a.name)}</a></td>
            <td>${reasons.length ? reasons.map((r) => `<span class="chip">${esc(r)}</span>`).join("") : '<span class="muted">No flags</span>'}</td>
            <td>${status(s.load)}</td><td>${status(s.hrv)}</td>
            <td class="num">${fmt(s.thisWeek)}</td></tr>`).join("")}</tbody>
      </table></section>
      <p class="muted">Flags are prompts for a conversation, not a diagnosis. Rules: load trend ramping up, HRV below normal, or no log for 3+ days.</p>`;
  }

  // ---- Router ----------------------------------------------------------
  function render() {
    const route = location.hash || "#/";
    if (route.startsWith("#/coach")) role = "coach";
    else if (route !== "#/") role = "athlete";
    setNav(route);
    hideTip();
    let html;
    const coachId = route.match(/^#\/coach\/(\w+)/);
    if (coachId) { const a = squad.find((x) => x.id === coachId[1]); html = a ? todayView(a, true) : screenCoach(); }
    else if (route === "#/coach") html = screenCoach();
    else if (route === "#/today") html = todayView(me, false);
    else if (route === "#/log") html = screenLog();
    else if (route === "#/trends") html = screenTrends();
    else html = screenRoles();
    $main.innerHTML = html;
    if (route === "#/log") wireLog();
    $main.querySelectorAll("tr.clickable").forEach((tr) => {
      const go = () => (location.hash = tr.dataset.href);
      tr.addEventListener("click", go);
      tr.addEventListener("keydown", (e) => { if (e.key === "Enter") go(); });
    });
    const ex = document.getElementById("expert");
    if (ex) ex.addEventListener("change", () => { showExpert = ex.checked; render(); });
    wireCharts();
    document.title = ($main.querySelector("h1")?.textContent || "Prototype") + " - Training Load prototype";
  }
  window.addEventListener("hashchange", () => { render(); $main.focus(); });
  render();
})();
