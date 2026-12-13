/* ========= Edura Kids — Major Project Features =========
   1. Adaptive Difficulty Engine + Skill Mastery Matrix
   3. Interactive Phonics & Letter/Number Tracing Canvas
   5. Curriculum Mini-Games: Time Teller (SVG Clock) & Fraction Pizza
   7. Kido Socratic Homework Hint Mode
====================================================== */

/* ========================================================
   FEATURE 1: Adaptive Difficulty Engine & Mastery Matrix
======================================================== */
const LEVEL_ORDER = ["easy", "medium", "hard"];
const LEVEL_META = {
  easy: { label: "🌱 Easy", pct: 33 },
  medium: { label: "⭐ Medium", pct: 66 },
  hard: { label: "🔥 Hard", pct: 100 },
};
const SUBJECT_LESSON_MAP = {
  maths: "counting",
  science: "space",
  english: "animals",
  gk: "water",
};

function getSubjectAdaptive(key) {
  state.adaptive = state.adaptive || {};
  if (!state.adaptive[key]) state.adaptive[key] = { level: "easy", streak: 0, misses: 0 };
  return state.adaptive[key];
}

function updateAdaptivePill(level) {
  const pill = $("quiz-level-pill");
  if (pill) pill.textContent = (LEVEL_META[level] || LEVEL_META.easy).label;
}

function pickAdaptiveQuestion(subjectKey, level, usedSet) {
  const all = QUIZZES[subjectKey] || [];
  let candidates = all.filter((q, idx) => !usedSet.has(idx) && (q.d || "easy") === level);
  if (!candidates.length) {
    candidates = all.filter((_, idx) => !usedSet.has(idx));
  }
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];
  const origIdx = all.indexOf(chosen);
  usedSet.add(origIdx);
  return chosen;
}

function startAdaptiveQuiz(subject) {
  const ad = getSubjectAdaptive(subject.key);
  quiz = {
    subject,
    idx: 0,
    total: 5,
    score: 0,
    used: new Set(),
    adaptive: true,
    qs: [],
  };
  $("quiz-title").textContent = `${subject.emoji} ${subject.name} Adaptive Quiz`;
  $("quiz-result").classList.add("hidden");
  $("quiz-end-actions").classList.add("hidden");
  $("quiz-question").classList.remove("hidden");
  $("quiz-options").classList.remove("hidden");
  if ($("quiz-adapt-note")) $("quiz-adapt-note").textContent = "🧠 Questions adapt to how well you do!";
  updateAdaptivePill(ad.level);
  showScreen("quiz-play");
  renderAdaptiveQuestion();
}

function renderAdaptiveQuestion() {
  const ad = getSubjectAdaptive(quiz.subject.key);
  updateAdaptivePill(ad.level);
  const q = pickAdaptiveQuestion(quiz.subject.key, ad.level, quiz.used);
  quiz.currentQ = q;

  $("quiz-progress").textContent = `Q ${quiz.idx + 1}/${quiz.total}`;
  $("quiz-score").textContent = `✅ ${quiz.score}`;
  $("quiz-question").textContent = q.q;
  const box = $("quiz-options");
  box.innerHTML = "";
  q.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = opt;
    btn.onclick = () => {
      box.querySelectorAll("button").forEach((x) => (x.disabled = true));
      let note = "";
      if (i === q.a) {
        btn.classList.add("correct");
        quiz.score++;
        ad.streak++;
        ad.misses = 0;
        if (ad.streak >= 2) {
          const curIdx = LEVEL_ORDER.indexOf(ad.level);
          if (curIdx < LEVEL_ORDER.length - 1) {
            ad.level = LEVEL_ORDER[curIdx + 1];
            ad.streak = 0;
            note = `🚀 Level Up! Stepping up to ${LEVEL_META[ad.level].label}!`;
          }
        }
      } else {
        btn.classList.add("wrong");
        if (box.children[q.a]) box.children[q.a].classList.add("correct");
        ad.misses++;
        ad.streak = 0;
        if (ad.misses >= 2) {
          const curIdx = LEVEL_ORDER.indexOf(ad.level);
          if (curIdx > 0) {
            ad.level = LEVEL_ORDER[curIdx - 1];
            ad.misses = 0;
            note = `💡 Let's practice ${LEVEL_META[ad.level].label} questions!`;
          }
        }
      }
      saveState();
      updateAdaptivePill(ad.level);
      if ($("quiz-adapt-note") && note) $("quiz-adapt-note").textContent = note;
      setTimeout(() => {
        quiz.idx++;
        quiz.idx >= quiz.total ? endAdaptiveQuiz() : renderAdaptiveQuestion();
      }, 900);
    };
    box.appendChild(btn);
  });
}

function endAdaptiveQuiz() {
  const total = quiz.total;
  const pct = Math.round((quiz.score / total) * 100);
  const ad = getSubjectAdaptive(quiz.subject.key);
  const bonus = ad.level === "hard" ? 10 : ad.level === "medium" ? 5 : 0;
  const coins = quiz.score * 10 + bonus;
  state.quizzes.push({ subject: quiz.subject.key, score: quiz.score, total, date: Date.now() });
  addCoins(coins);
  logActivity(`🧠 ${quiz.subject.name} adaptive quiz (${ad.level}) — ${quiz.score}/${total} (${pct}%) (+${coins} 🪙)`);

  $("quiz-question").classList.add("hidden");
  $("quiz-options").classList.add("hidden");
  if ($("quiz-adapt-note")) $("quiz-adapt-note").textContent = "";
  const r = $("quiz-result");
  r.classList.remove("hidden");
  const mood = pct >= 80 ? "🏆 Superstar!" : pct >= 50 ? "🌟 Well done!" : "💪 Keep practicing!";
  const recLessonId = pct < 60 ? SUBJECT_LESSON_MAP[quiz.subject.key] : null;
  const recLesson = recLessonId ? LESSONS.find((l) => l.id === recLessonId) : null;
  r.innerHTML = `${mood}<br>You scored <b>${quiz.score}/${total}</b> (${pct}%) · Current Level: <b>${LEVEL_META[ad.level].label}</b><br>
    and earned <b>${coins} 🪙</b>${bonus ? ` (includes +${bonus} level bonus!)` : ""}` +
    (recLesson ? `<br><button class="btn btn-sm btn-ghost" id="btn-rec-lesson" style="margin-top:10px">📺 Try "${recLesson.title}" Lesson</button>` : "");
  if (recLesson && $("btn-rec-lesson")) {
    $("btn-rec-lesson").onclick = () => openLesson(recLesson);
  }
  $("quiz-end-actions").classList.remove("hidden");
  if (pct >= 60) confetti();
}

function renderMasteryMatrix(target) {
  if (!target) return;
  const stats = subjectStats();
  target.innerHTML = `
    <b>🧠 Adaptive Skill Mastery Matrix</b>
    <div class="mastery-grid">
      ${stats.map((s) => {
        const ad = getSubjectAdaptive(s.key);
        const meta = LEVEL_META[ad.level] || LEVEL_META.easy;
        const mastery = s.avg === null ? 0 : Math.min(100, Math.round(s.avg * 0.7 + meta.pct * 0.3));
        return `<div class="mastery-item">
          <b>${s.emoji} ${s.name}</b>
          <span class="mastery-badge ${ad.level}">${meta.label}</span>
          <div class="quest-bar"><div style="width:${mastery}%"></div></div>
          <small>${s.taken ? `Mastery: ${mastery}% (${s.taken} quizzes)` : "Not started yet"}</small>
        </div>`;
      }).join("")}
    </div>`;
}

/* ========================================================
   FEATURE 3: Interactive Phonics & Tracing Canvas
======================================================== */
let trace = { idx: 0, drawing: false, built: false, mask: null };

function initTracing() {
  if (!trace.built) {
    const charsBox = $("trace-chars");
    charsBox.innerHTML = TRACE_CHARS.map((t, i) =>
      `<button class="chip trace-char-btn ${i === 0 ? "active" : ""}" data-tc="${i}">${t.ch}</button>`
    ).join("");
    charsBox.querySelectorAll("[data-tc]").forEach((b) => {
      b.onclick = () => selectTraceChar(+b.dataset.tc);
    });
    bindTraceCanvas();
    $("trace-clear").onclick = resetTraceCanvas;
    $("trace-check").onclick = gradeTracing;
    $("trace-speak").onclick = () => {
      const item = TRACE_CHARS[trace.idx];
      if (item && typeof speakText === "function") speakText(item.sound);
    };
    trace.built = true;
  }
  selectTraceChar(trace.idx);
}

function selectTraceChar(idx) {
  trace.idx = idx;
  const item = TRACE_CHARS[idx];
  document.querySelectorAll(".trace-char-btn").forEach((b) => b.classList.toggle("active", +b.dataset.tc === idx));
  $("trace-emoji").textContent = item.emoji;
  $("trace-label").textContent = `${item.ch} — ${item.label}`;
  $("trace-sound").textContent = item.sound;
  $("trace-feedback").textContent = "";
  resetTraceCanvas();
}

function resetTraceCanvas() {
  const c = $("trace-canvas");
  if (!c) return;
  const ctx = c.getContext("2d");
  const W = c.width, H = c.height;
  ctx.clearRect(0, 0, W, H);

  // Faint lined notebook guides
  ctx.strokeStyle = "#ece7ff";
  ctx.lineWidth = 2;
  ctx.setLineDash([8, 6]);
  [H * 0.25, H * 0.5, H * 0.78].forEach((y) => {
    ctx.beginPath(); ctx.moveTo(20, y); ctx.lineTo(W - 20, y); ctx.stroke();
  });
  ctx.setLineDash([]);

  // Guide character on visible canvas
  const ch = TRACE_CHARS[trace.idx].ch;
  ctx.font = "bold 220px Fredoka, Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "rgba(124, 108, 240, 0.14)";
  ctx.fillText(ch, W / 2, H / 2 + 8);
  ctx.strokeStyle = "rgba(124, 108, 240, 0.45)";
  ctx.lineWidth = 3;
  ctx.setLineDash([6, 6]);
  ctx.strokeText(ch, W / 2, H / 2 + 8);
  ctx.setLineDash([]);

  // Offscreen hit-mask for grading
  const m = document.createElement("canvas");
  m.width = W; m.height = H;
  const mctx = m.getContext("2d");
  mctx.font = "bold 220px Fredoka, Arial, sans-serif";
  mctx.textAlign = "center";
  mctx.textBaseline = "middle";
  mctx.lineWidth = 26;
  mctx.strokeStyle = "#000";
  mctx.fillStyle = "#000";
  mctx.fillText(ch, W / 2, H / 2 + 8);
  mctx.strokeText(ch, W / 2, H / 2 + 8);
  trace.mask = mctx.getImageData(0, 0, W, H).data;

  // Track user's strokes separately in an overlay mask
  trace.userCanvas = document.createElement("canvas");
  trace.userCanvas.width = W;
  trace.userCanvas.height = H;
}

function bindTraceCanvas() {
  const c = $("trace-canvas");
  const pos = (e) => {
    const r = c.getBoundingClientRect();
    return { x: ((e.clientX - r.left) / r.width) * c.width, y: ((e.clientY - r.top) / r.height) * c.height };
  };
  const drawSeg = (from, to) => {
    [c.getContext("2d"), trace.userCanvas.getContext("2d")].forEach((ctx, isUser) => {
      ctx.strokeStyle = isUser ? "#000" : "#ff6fa5";
      ctx.lineWidth = 18;
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      ctx.beginPath();
      ctx.moveTo(from.x, from.y);
      ctx.lineTo(to.x, to.y);
      ctx.stroke();
    });
  };
  c.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    trace.drawing = true;
    c.setPointerCapture(e.pointerId);
    trace.last = pos(e);
    drawSeg(trace.last, { x: trace.last.x + 0.1, y: trace.last.y + 0.1 });
  });
  c.addEventListener("pointermove", (e) => {
    if (!trace.drawing) return;
    const p = pos(e);
    drawSeg(trace.last, p);
    trace.last = p;
  });
  const stop = () => (trace.drawing = false);
  c.addEventListener("pointerup", stop);
  c.addEventListener("pointercancel", stop);
}

function gradeTracing() {
  const uData = trace.userCanvas.getContext("2d").getImageData(0, 0, trace.userCanvas.width, trace.userCanvas.height).data;
  const tData = trace.mask;
  let targetPx = 0, hitPx = 0, strayPx = 0, drawnPx = 0;
  for (let i = 3; i < tData.length; i += 4) {
    const isTarget = tData[i] > 40;
    const isDrawn = uData[i] > 40;
    if (isTarget) targetPx++;
    if (isDrawn) drawnPx++;
    if (isTarget && isDrawn) hitPx++;
    if (!isTarget && isDrawn) strayPx++;
  }
  if (drawnPx < 80) {
    if (typeof playSfx === "function") playSfx("wrong");
    $("trace-feedback").textContent = "✏️ Trace over the dotted letter with your mouse or finger first!";
    return;
  }
  const coverage = targetPx ? hitPx / targetPx : 0;
  const precision = drawnPx ? hitPx / drawnPx : 0;
  const score = Math.min(100, Math.round((coverage * 0.65 + precision * 0.35) * 100));
  const item = TRACE_CHARS[trace.idx];
  if (coverage >= 0.36 && precision >= 0.35) {
    addCoins(10);
    logActivity(`✍️ Traced "${item.ch}" (${score}%) (+10 🪙)`);
    confetti();
    $("trace-feedback").textContent = `🌟 ${score}% Awesome tracing of "${item.ch}"! +10 🪙`;
  } else {
    if (typeof playSfx === "function") playSfx("wrong");
    $("trace-feedback").textContent = `💪 ${score}% — Try covering the whole dotted "${item.ch}" smoothly!`;
  }
}

/* ========================================================
   FEATURE 5A: Time Teller (Analog SVG Clock Game)
======================================================== */
let clockGame = {};
function fmtClock(h, m) {
  return `${h}:${String(m).padStart(2, "0")}`;
}
function clockSvg(h, m) {
  const minDeg = m * 6;
  const hrDeg = ((h % 12) + m / 60) * 30;
  let ticks = "";
  for (let i = 1; i <= 12; i++) {
    const ang = (i * 30 - 90) * (Math.PI / 180);
    const tx = 100 + Math.cos(ang) * 73;
    const ty = 100 + Math.sin(ang) * 73;
    ticks += `<text x="${tx}" y="${ty + 5}" text-anchor="middle" font-size="15" font-weight="700" fill="#3d3a5c">${i}</text>`;
  }
  return `<svg viewBox="0 0 200 200" class="clock-svg" role="img" aria-label="Analog clock showing ${fmtClock(h, m)}">
    <circle cx="100" cy="100" r="92" fill="#fffdf7" stroke="#7c6cf0" stroke-width="8"/>
    <circle cx="100" cy="100" r="84" fill="none" stroke="#efeaff" stroke-width="2"/>
    ${ticks}
    <line x1="100" y1="100" x2="100" y2="52" stroke="#ff6fa5" stroke-width="7" stroke-linecap="round" transform="rotate(${hrDeg} 100 100)"/>
    <line x1="100" y1="100" x2="100" y2="34" stroke="#3b82f6" stroke-width="4.5" stroke-linecap="round" transform="rotate(${minDeg} 100 100)"/>
    <circle cx="100" cy="100" r="7" fill="#5846d6"/>
  </svg>`;
}

function startClockGame() {
  const mins = [0, 15, 30, 45];
  const rounds = [];
  for (let i = 0; i < 8; i++) {
    const h = rnd(1, 12);
    const m = i < 3 ? 0 : mins[rnd(0, mins.length - 1)];
    const ans = fmtClock(h, m);
    const set = new Set([ans]);
    while (set.size < 4) set.add(fmtClock(rnd(1, 12), mins[rnd(0, mins.length - 1)]));
    const opts = shuffle([...set]);
    rounds.push({ h, m, opts, a: opts.indexOf(ans) });
  }
  clockGame = { rounds, idx: 0, score: 0 };
  $("clock-result").classList.add("hidden");
  $("clock-restart").classList.add("hidden");
  $("clock-wrap").classList.remove("hidden");
  $("clock-options").classList.remove("hidden");
  nextClockQ();
}
function nextClockQ() {
  if (clockGame.idx >= clockGame.rounds.length) return endClockGame();
  const r = clockGame.rounds[clockGame.idx];
  $("clock-round").textContent = `Round ${clockGame.idx + 1}/${clockGame.rounds.length}`;
  $("clock-score").textContent = `✅ ${clockGame.score}`;
  $("clock-wrap").innerHTML = clockSvg(r.h, r.m);
  const box = $("clock-options");
  box.innerHTML = "";
  r.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = "🕐 " + opt;
    btn.onclick = () => {
      [...box.children].forEach((b) => (b.disabled = true));
      if (i === r.a) { btn.classList.add("correct"); clockGame.score++; }
      else { btn.classList.add("wrong"); if (box.children[r.a]) box.children[r.a].classList.add("correct"); }
      clockGame.idx++;
      addT(setTimeout(nextClockQ, 800));
    };
    box.appendChild(btn);
  });
}
function endClockGame() {
  const total = clockGame.rounds.length;
  const coins = clockGame.score * 5;
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🕐 Played Time Teller — ${clockGame.score}/${total} (+${coins} 🪙)`);
  $("clock-wrap").classList.add("hidden");
  $("clock-options").classList.add("hidden");
  const r = $("clock-result");
  r.classList.remove("hidden");
  r.innerHTML = `${clockGame.score >= 6 ? "🏆 Clock Master!" : "⏰ Nice time-telling!"}<br>
    You read <b>${clockGame.score}/${total}</b> clocks and earned <b>${coins} 🪙</b>!`;
  $("clock-restart").classList.remove("hidden");
  if (clockGame.score >= 6) confetti();
}

/* ========================================================
   FEATURE 5B: Fraction Pizza (Interactive SVG Slices)
======================================================== */
const FRAC_PUZZLES = [
  { num: 1, den: 2, slices: 2, hint: "half" },
  { num: 1, den: 4, slices: 4, hint: "one quarter" },
  { num: 3, den: 4, slices: 4, hint: "three quarters" },
  { num: 1, den: 3, slices: 3, hint: "one third" },
  { num: 2, den: 3, slices: 3, hint: "two thirds" },
  { num: 1, den: 2, slices: 4, hint: "half (equivalent!)" },
  { num: 3, den: 6, slices: 6, hint: "three sixths" },
  { num: 5, den: 8, slices: 8, hint: "five eighths" },
  { num: 2, den: 6, slices: 6, hint: "two sixths" },
];
let fracGame = {};

function renderPizzaSvg(slices, selected) {
  const cx = 125, cy = 125, r = 104;
  let paths = "";
  for (let i = 0; i < slices; i++) {
    const a1 = (i / slices) * Math.PI * 2 - Math.PI / 2;
    const a2 = ((i + 1) / slices) * Math.PI * 2 - Math.PI / 2;
    const x1 = cx + r * Math.cos(a1), y1 = cy + r * Math.sin(a1);
    const x2 = cx + r * Math.cos(a2), y2 = cy + r * Math.sin(a2);
    const large = (1 / slices) > 0.5 ? 1 : 0;
    const on = selected.has(i);
    const mx = cx + r * 0.55 * Math.cos((a1 + a2) / 2);
    const my = cy + r * 0.55 * Math.sin((a1 + a2) / 2);
    paths += `<g class="pizza-slice" data-slice="${i}">
      <path d="M${cx},${cy} L${x1},${y1} A${r},${r} 0 ${large} 1 ${x2},${y2} Z"
        fill="${on ? "#ffd166" : "#fff5db"}" stroke="#d97706" stroke-width="3.5"/>
      ${on ? `<circle cx="${mx}" cy="${my}" r="10" fill="#ef4444"/><circle cx="${mx - 12}" cy="${my + 10}" r="5" fill="#22c55e"/>` : ""}
    </g>`;
  }
  return `<svg viewBox="0 0 250 250" class="pizza-svg">
    <circle cx="${cx}" cy="${cy}" r="${r + 10}" fill="#f59e0b" stroke="#b45309" stroke-width="4"/>
    ${paths}
  </svg>`;
}

function startFractionGame() {
  fracGame = { rounds: shuffle([...FRAC_PUZZLES]).slice(0, 8), idx: 0, score: 0, picked: new Set(), locked: false };
  $("frac-result").classList.add("hidden");
  $("frac-restart").classList.add("hidden");
  $("frac-prompt").classList.remove("hidden");
  $("frac-picked").classList.remove("hidden");
  $("pizza-wrap").classList.remove("hidden");
  $("frac-serve").classList.remove("hidden");
  nextFractionQ();
}
function nextFractionQ() {
  if (fracGame.idx >= fracGame.rounds.length) return endFractionGame();
  fracGame.picked = new Set();
  fracGame.locked = false;
  const r = fracGame.rounds[fracGame.idx];
  $("frac-round").textContent = `Round ${fracGame.idx + 1}/${fracGame.rounds.length}`;
  $("frac-score").textContent = `✅ ${fracGame.score}`;
  $("frac-prompt").textContent = `🍕 Serve ${r.num}/${r.den} (${r.hint}) of the pizza!`;
  $("frac-feedback").textContent = "";
  drawPizza();
}
function drawPizza() {
  const r = fracGame.rounds[fracGame.idx];
  $("frac-picked").textContent = `Selected: ${fracGame.picked.size}/${r.slices} slices`;
  $("pizza-wrap").innerHTML = renderPizzaSvg(r.slices, fracGame.picked);
  $("pizza-wrap").querySelectorAll("[data-slice]").forEach((el) => {
    el.onclick = () => {
      if (fracGame.locked) return;
      const s = +el.dataset.slice;
      if (fracGame.picked.has(s)) fracGame.picked.delete(s);
      else fracGame.picked.add(s);
      if (typeof playSfx === "function") playSfx("click");
      drawPizza();
    };
  });
}
function servePizza() {
  if (fracGame.locked) return;
  fracGame.locked = true;
  const r = fracGame.rounds[fracGame.idx];
  const got = fracGame.picked.size / r.slices;
  const target = r.num / r.den;
  const ok = Math.abs(got - target) < 0.001;
  if (ok) {
    fracGame.score++;
    if (typeof playSfx === "function") playSfx("correct");
    $("frac-feedback").textContent = `🎉 Yummy! ${fracGame.picked.size}/${r.slices} is spot on!`;
  } else {
    if (typeof playSfx === "function") playSfx("wrong");
    const need = Math.round((r.num / r.den) * r.slices);
    $("frac-feedback").textContent = `💡 Needed ${need} of ${r.slices} slices for ${r.num}/${r.den}!`;
  }
  fracGame.idx++;
  addT(setTimeout(nextFractionQ, 1000));
}
function endFractionGame() {
  const total = fracGame.rounds.length;
  const coins = fracGame.score * 6;
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🍕 Played Fraction Pizza — ${fracGame.score}/${total} (+${coins} 🪙)`);
  $("frac-prompt").classList.add("hidden");
  $("frac-picked").classList.add("hidden");
  $("pizza-wrap").classList.add("hidden");
  $("frac-serve").classList.add("hidden");
  $("frac-feedback").textContent = "";
  const r = $("frac-result");
  r.classList.remove("hidden");
  r.innerHTML = `${fracGame.score >= 6 ? "🏆 Master Pizza Chef!" : "🍕 Tasty math!"}<br>
    You served <b>${fracGame.score}/${total}</b> pizzas and earned <b>${coins} 🪙</b>!`;
  $("frac-restart").classList.remove("hidden");
  if (fracGame.score >= 6) confetti();
}

/* ========================================================
   FEATURE 7: Kido Socratic Homework Hint Mode
======================================================== */
let kidoMode = "chat";

function kidoHintReply(msg) {
  const m = msg.match(/(\d+)\s*([+\-*/x×÷])\s*(\d+)/i);
  if (m) {
    const a = +m[1], op = m[2].toLowerCase(), b = +m[3];
    if (op === "+") return `🎓 Hint! Start at <b>${Math.max(a, b)}</b> and count up <b>${Math.min(a, b)}</b> steps on your fingers! What number do you land on? 🤔`;
    if (op === "-") return `🎓 Hint! Start at <b>${a}</b> and count backwards <b>${b}</b> steps! What do you get? 🖐️`;
    if (op === "*" || op === "x" || op === "×") return `🎓 Hint! Think of <b>${a} × ${b}</b> as adding <b>${a}</b> together <b>${b}</b> times! Try adding them step by step! ✨`;
    if (op === "/" || op === "÷") return `🎓 Hint! Ask yourself: <b>${b}</b> times WHAT number equals <b>${a}</b>? 🤔`;
  }
  return "🎓 Hint Mode is on! Tell me the math problem or question you're stuck on, and I'll give you a clue instead of spoiling the answer! 🌟";
}

/* ---------- Screen Hook & Event Wiring ---------- */
function majorScreenHook(name) {
  if (name === "roadmap") renderMasteryMatrix($("roadmap-mastery"));
  if (name === "parent") renderMasteryMatrix($("parent-mastery"));
  if (name === "game-clock") startClockGame();
  if (name === "game-fraction") startFractionGame();
}

document.addEventListener("DOMContentLoaded", () => {
  $("clock-restart").onclick = startClockGame;
  $("frac-serve").onclick = servePizza;
  $("frac-restart").onclick = startFractionGame;

  document.querySelectorAll("[data-kmode]").forEach((b) => {
    b.onclick = () => {
      kidoMode = b.dataset.kmode;
      document.querySelectorAll("[data-kmode]").forEach((x) => x.classList.toggle("active", x === b));
      $("kido-mode-desc").textContent =
        kidoMode === "hint"
          ? "🎓 Homework Hint Mode: Kido gives step-by-step clues without spoiling the answer!"
          : "Ask anything — Kido answers with fun facts & videos!";
      if (typeof playSfx === "function") playSfx("click");
    };
  });
});
