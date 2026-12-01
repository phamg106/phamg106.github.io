/* Small SVG chart helpers. All numbers come from Giang's papers, posters and slides.
   Usage: <div data-chart="leadCamera"></div> then charts render on load. */
(function () {
  var C = { blue: "#2f5fbf", gray: "#b8bcc6", ink: "#222", muted: "#6f6f6f", line: "#e6e6e6", green: "#1d7a52", orange: "#d9822b", soft: "#f5f5f3" };
  var F = 'font-family="Inter,system-ui,sans-serif"';

  function svg(w, h, body, label) {
    return '<svg viewBox="0 0 ' + w + ' ' + h + '" width="100%" role="img" aria-label="' + label + '" xmlns="http://www.w3.org/2000/svg" ' + F + '>' + body + "</svg>";
  }
  function t(x, y, s, o) {
    o = o || {};
    return '<text x="' + x + '" y="' + y + '" font-size="' + (o.size || 13) + '" fill="' + (o.fill || C.ink) + '" text-anchor="' + (o.anchor || "start") + '" font-weight="' + (o.weight || 400) + '">' + s + "</text>";
  }

  /* Horizontal bars: rows = [{label, value, sig}] */
  function hbars(rows, o) {
    var w = 560, rowH = 26, top = 8, left = 210, right = 50, h = top + rows.length * rowH + 30;
    var max = o.max || 1, scale = function (v) { return left + (v / max) * (w - left - right); };
    var b = "";
    (o.ticks || [0, 0.25, 0.5, 0.75, 1]).forEach(function (g) {
      if (g > max) return;
      var x = scale(g);
      b += '<line x1="' + x + '" x2="' + x + '" y1="' + top + '" y2="' + (h - 24) + '" stroke="' + C.line + '"/>' + t(x, h - 8, o.ticks ? String(g) : g.toFixed(2).replace("0.", "."), { size: 11, fill: C.muted, anchor: "middle" });
    });
    rows.forEach(function (r, i) {
      var y = top + i * rowH;
      var col = r.sig ? (r.color || C.blue) : C.gray;
      b += t(left - 10, y + 17, r.label, { anchor: "end", size: 12.5, fill: r.sig ? C.ink : C.muted });
      b += '<rect x="' + left + '" y="' + (y + 5) + '" width="' + (scale(r.value) - left) + '" height="15" rx="3" fill="' + col + '"/>';
      b += t(scale(r.value) + 6, y + 17, (r.text || ("r = " + r.value.toFixed(2).replace("0.", "."))) + (r.sig || r.text ? "" : " n.s."), { size: 11.5, fill: C.muted });
    });
    return svg(w, h, b, o.label);
  }

  /* Two-condition dot plot with a truncated, labelled axis */
  function dotPair(o) {
    var w = 560, h = 190, left = 120, right = 40, lo = o.lo, hi = o.hi;
    var x = function (v) { return left + (v - lo) / (hi - lo) * (w - left - right); };
    var b = "";
    for (var g = lo; g <= hi + 1e-9; g += o.step) {
      b += '<line x1="' + x(g) + '" x2="' + x(g) + '" y1="20" y2="140" stroke="' + C.line + '"/>' + t(x(g), 160, g.toFixed(2), { size: 11, fill: C.muted, anchor: "middle" });
    }
    o.rows.forEach(function (r, i) {
      var y = 55 + i * 55;
      b += t(left - 14, y + 5, r.label, { anchor: "end", size: 13 });
      b += '<circle cx="' + x(r.value) + '" cy="' + y + '" r="9" fill="' + (i ? C.blue : C.gray) + '"/>';
      b += t(x(r.value), y - 16, "M = " + r.value.toFixed(2), { anchor: "middle", size: 12, weight: 600 });
    });
    b += t(left, 182, o.axis, { size: 11, fill: C.muted });
    return svg(w, h, b, o.label);
  }

  /* Grouped bars, values in % */
  function groupBars(o) {
    var w = 560, h = 230, left = 50, bottom = 40, top = 20, max = o.max;
    var gw = (w - left - 20) / o.groups.length;
    var y = function (v) { return h - bottom - (v / max) * (h - bottom - top); };
    var b = "";
    for (var g = 0; g <= max; g += o.step) {
      b += '<line x1="' + left + '" x2="' + (w - 10) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="' + C.line + '"/>' + t(left - 8, y(g) + 4, g + "%", { size: 11, fill: C.muted, anchor: "end" });
    }
    o.groups.forEach(function (gr, i) {
      var gx = left + i * gw + gw * 0.18, bw = gw * 0.3;
      gr.values.forEach(function (v, j) {
        var bx = gx + j * (bw + 6);
        b += '<rect x="' + bx + '" y="' + y(v) + '" width="' + bw + '" height="' + (h - bottom - y(v)) + '" rx="3" fill="' + o.colors[j] + '"/>';
        b += t(bx + bw / 2, y(v) - 6, (gr.approx ? "≈" : "") + v + "%", { size: 12, anchor: "middle", weight: 600 });
      });
      b += t(left + i * gw + gw / 2, h - bottom + 20, gr.label, { size: 12.5, anchor: "middle" });
    });
    var lx = left;
    o.series.forEach(function (s, j) {
      b += '<rect x="' + lx + '" y="2" width="11" height="11" rx="2" fill="' + o.colors[j] + '"/>' + t(lx + 16, 12, s, { size: 12 });
      lx += 30 + s.length * 7;
    });
    return svg(w, h, b, o.label);
  }

  /* 2x2 confusion matrix */
  function confusion(o) {
    var w = 420, h = 300, x0 = 150, y0 = 60, cs = 110, b = "";
    var cells = [[o.tn, o.fp], [o.fn, o.tp]], names = [["Correctly cleared", "False alarm"], ["Missed", "Correctly flagged"]];
    b += t(x0 + cs, 22, "Actual diagnosis", { anchor: "middle", size: 12, fill: C.muted });
    b += t(x0 + cs / 2, 48, "No", { anchor: "middle", size: 12.5, weight: 600 }) + t(x0 + cs * 1.5, 48, "Yes", { anchor: "middle", size: 12.5, weight: 600 });
    b += t(x0 - 20, y0 + cs / 2 + 4, "Predicted no", { anchor: "end", size: 12.5, weight: 600 }) + t(x0 - 20, y0 + cs * 1.5 + 4, "Predicted yes", { anchor: "end", size: 12.5, weight: 600 });
    /* rows of the R output: Prediction No -> [272, 10]; Prediction Yes -> [5, 142] */
    var grid = [[o.tn, o.fn], [o.fp, o.tp]], lab = [["Correctly cleared", "Missed"], ["False alarm", "Correctly flagged"]];
    for (var r = 0; r < 2; r++) for (var c = 0; c < 2; c++) {
      var good = r === c;
      b += '<rect x="' + (x0 + c * cs) + '" y="' + (y0 + r * cs) + '" width="' + (cs - 4) + '" height="' + (cs - 4) + '" rx="6" fill="' + (good ? C.blue : "#f2d6c2") + '" opacity="' + (good ? 0.9 : 1) + '"/>';
      b += t(x0 + c * cs + cs / 2 - 2, y0 + r * cs + 52, grid[r][c], { anchor: "middle", size: 26, weight: 600, fill: good ? "#fff" : C.ink });
      b += t(x0 + c * cs + cs / 2 - 2, y0 + r * cs + 76, lab[r][c], { anchor: "middle", size: 11, fill: good ? "#fff" : C.ink });
    }
    b += t(x0 - 130, h - 8, o.note, { size: 11, fill: C.muted });
    return svg(w, h, b, o.label);
  }

  /* Left-to-right flow of boxes */
  function flow(o) {
    var n = o.steps.length, w = 760, h = o.h || 130, gap = 26, bw = (w - gap * (n - 1)) / n, b = "";
    b += '<defs><marker id="ah" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" fill="' + C.muted + '"/></marker></defs>';
    o.steps.forEach(function (s, i) {
      var x = i * (bw + gap), hi = s.hi;
      b += '<rect x="' + x + '" y="10" width="' + bw + '" height="' + (h - 20) + '" rx="10" fill="' + (hi ? C.blue : "#fff") + '" stroke="' + (hi ? C.blue : "#d5d5d5") + '"/>';
      var lines = s.title.split("|");
      lines.forEach(function (ln, k) { b += t(x + bw / 2, 38 + k * 17, ln, { anchor: "middle", size: 14, weight: 600, fill: hi ? "#fff" : C.ink }); });
      (s.sub || "").split("|").forEach(function (ln, k) { b += t(x + bw / 2, 42 + lines.length * 17 + k * 15, ln, { anchor: "middle", size: 11.5, fill: hi ? "#e8eefc" : C.muted }); });
      if (i < n - 1) b += '<line x1="' + (x + bw + 3) + '" x2="' + (x + bw + gap - 3) + '" y1="' + h / 2 + '" y2="' + h / 2 + '" stroke="' + C.muted + '" stroke-width="1.6" marker-end="url(#ah)"/>';
    });
    return svg(w, h, b, o.label);
  }

  /* 2x2 design grid */
  function design(o) {
    var w = 460, h = 250, x0 = 150, y0 = 50, cw = 145, ch = 85, b = "";
    b += t(x0 + cw, 18, o.colTitle, { anchor: "middle", size: 12, fill: C.muted });
    o.cols.forEach(function (c, i) { b += t(x0 + cw * i + cw / 2, 40, c, { anchor: "middle", size: 12.5, weight: 600 }); });
    o.rows.forEach(function (r, j) {
      b += t(x0 - 12, y0 + ch * j + ch / 2 + 4, r, { anchor: "end", size: 12.5, weight: 600 });
      o.cols.forEach(function (c, i) {
        b += '<rect x="' + (x0 + cw * i) + '" y="' + (y0 + ch * j) + '" width="' + (cw - 6) + '" height="' + (ch - 6) + '" rx="8" fill="' + (i ? "#e9effb" : C.soft) + '" stroke="#dcdcdc"/>';
        b += t(x0 + cw * i + cw / 2 - 3, y0 + ch * j + ch / 2 + 2, o.cell || "", { anchor: "middle", size: 11.5, fill: C.muted });
      });
    });
    b += t(10, h - 8, o.note, { size: 11, fill: C.muted });
    return svg(w, h, b, o.label);
  }

  var CHARTS = {
    leadCamera: function () {
      return dotPair({ lo: 2.5, hi: 3.0, step: 0.1, rows: [{ label: "Camera off", value: 2.71 }, { label: "Camera on", value: 2.88 }],
        axis: "Observed leadership (1–5 scale; axis zoomed to 2.5–3.0) · F = 4.39, p = .048", label: "Observed leadership was higher with the camera on" });
    },
    leadCorr: function () {
      return hbars([
        { label: "Success in leadership roles", value: 0.73, sig: 1 },
        { label: "Enjoys leadership", value: 0.69, sig: 1 },
        { label: "Everyday leadership skill", value: 0.64, sig: 1 },
        { label: "General self-efficacy", value: 0.62, sig: 1 },
        { label: "Satisfied with own leadership", value: 0.50, sig: 1 },
        { label: "Comfort during task", value: 0.48, sig: 1 },
        { label: "Perceived task success", value: 0.48, sig: 1 },
        { label: "Open to partner feedback", value: 0.46, sig: 1 },
        { label: "Past leadership experience", value: 0.32, sig: 0 },
        { label: "Observed leadership (coded)", value: 0, sig: 0, text: "no relation · F = 0.13, p = .72" }
      ], { max: 0.8, label: "Correlations with self-perceived leadership" });
    },
    leadDesign: function () {
      return design({ colTitle: "Social pressure (within subjects)", cols: ["Camera off", "Camera on"], rows: ["High self-view", "Low self-view"], cell: "Tangram task · 4 min",
        note: "Between: self-perception (median split). Order of camera and puzzle counterbalanced.", label: "2 by 2 mixed design" });
    },
    asrPipeline: function () {
      return flow({ h: 140, label: "Annotation and audit pipeline", steps: [
        { title: "Raw audio", sub: "200+ daylong home|recordings · ADOS videos" },
        { title: "Diarization", sub: "Whisper + Pyannote|adult vs. child speech", hi: 1 },
        { title: "Human check", sub: "Praat annotation|= ground truth" },
        { title: "Compare", sub: "LENA labels vs. human|by diagnosis group", hi: 1 },
        { title: "Analyze", sub: "Language level,|intelligibility (R)" }] });
    },
    asrUnconv: function () {
      return groupBars({ max: 25, step: 5, groups: [{ label: "Unconventional utterances", values: [20, 20], approx: 1 }, { label: "Repeating conversational devices", values: [6.7, 13.8] }],
        series: ["Fragile X syndrome", "Autism"], colors: [C.gray, C.blue], label: "Unconventional language by group" });
    },
    datConfusion: function () {
      return confusion({ tn: 272, fn: 10, fp: 5, tp: 142, note: "Held-out test set, n = 429 · accuracy 96.5% (95% CI 94.3–98.0) · κ = .92", label: "Random forest confusion matrix" });
    },
    datMetrics: function () {
      return hbars([
        { label: "Accuracy", value: 0.965, sig: 1, text: "96.5%" },
        { label: "Recall (142 of 152)", value: 0.934, sig: 1, text: "93.4%" },
        { label: "Precision (142 of 147)", value: 0.966, sig: 1, text: "96.6%" },
        { label: "Cohen's κ", value: 0.923, sig: 1, text: "κ = .92" },
        { label: "Baseline: always \"no\"", value: 0.646, sig: 0, text: "64.6%", color: C.gray }
      ], { max: 1, label: "Model performance on the test set" }).replace(/ n\.s\./g, "");
    },
    slFlow: function () {
      return flow({ h: 130, label: "Why free care does not become care received", steps: [
        { title: "Policy:|care is \"free\"", sub: "Free Health Care|Initiative" },
        { title: "Clinic reality", sub: "No drugs, unpaid staff,|unreliable power", hi: 1 },
        { title: "Hidden costs", sub: "Medicine purchases,|long trips to clinics", hi: 1 },
        { title: "Broken follow-|through", sub: "Treatment started|but not finished" },
        { title: "Delay & distrust", sub: "People put off|seeking care" }] });
    },
    slSample: function () {
      return hbars([
        { label: "Community members & patients", value: 20, sig: 1, text: "20" },
        { label: "Teachers (school first aid)", value: 5, sig: 1, text: "5" },
        { label: "Ministry of Health researchers", value: 4, sig: 1, text: "4" }
      ], { max: 20, ticks: [0, 5, 10, 15, 20], label: "Who I interviewed" });
    },
    screenFlow: function () {
      return flow({ h: 130, label: "Screening to support pipeline", steps: [
        { title: "Screen", sub: "School survey,|7,000+ teens" },
        { title: "Score & flag", sub: "Refine predictive|features", hi: 1 },
        { title: "Triage", sub: "Prioritize who|counselors see first", hi: 1 },
        { title: "Waitlist support", sub: "Mindfulness app|pilot (15 teens)" },
        { title: "Report back", sub: "Recommendations to|partner schools" }] });
    },
    volDesign: function () {
      return flow({ h: 130, label: "Volunteerism study procedure", steps: [
        { title: "Baseline", sub: "Demographics,|inclusion attitudes" },
        { title: "Random", sub: "Self-oriented ·|other-oriented · control", hi: 1 },
        { title: "CSR scenario", sub: "Validated fictitious|NGO partnership" },
        { title: "Outcomes", sub: "Attitudes (post) +|5 behavior scenarios", hi: 1 },
        { title: "Bias check", sub: "Social desirability|covariate · manip. check" }] });
    }
  };

  function render() {
    document.querySelectorAll("[data-chart]").forEach(function (el) {
      var f = CHARTS[el.getAttribute("data-chart")];
      if (f && !el.firstChild) el.innerHTML = f();
    });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", render); else render();
})();
