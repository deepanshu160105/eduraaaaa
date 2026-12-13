/* ========= Edura Kids — new features =========
   Contests & leaderboards · Math Challenge · GK Quiz ·
   Art Studio (drawing) · 2-Player Battle · Fun Badges
   Loaded after app.js — shares its globals (state, showScreen, $ ...). */

/* ---------- state extensions (merged into the existing saved state) ---------- */
state.contests = Object.assign({ played: 0, bestScore: 0 }, state.contests || {});
state.battles = Object.assign({ played: 0 }, state.battles || {});
state.drawings = state.drawings || [];
state.gamePlays = state.gamePlays || 0;
state.simonBest = state.simonBest || 0;

/* ---------- shared helpers ---------- */
let featureTimers = [];
function addT(id) { featureTimers.push(id); return id; }
function clearFeatureTimers() {
  featureTimers.forEach((id) => { clearInterval(id); clearTimeout(id); });
  featureTimers = [];
}

function seededRng(seedStr) {
  let h = 2166136261;
  for (const c of seedStr) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return function () {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function isoWeekStr(d = new Date()) {
  const dt = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = dt.getUTCDay() || 7;
  dt.setUTCDate(dt.getUTCDate() + 4 - day);
  const y = dt.getUTCFullYear();
  const week = Math.ceil(((dt - Date.UTC(y, 0, 1)) / 86400000 + 1) / 7);
  return `${y}-W${String(week).padStart(2, "0")}`;
}
function shuffleOpts(q) {
  const idx = shuffle(q.opts.map((_, i) => i));
  return { q: q.q, opts: idx.map((i) => q.opts[i]), a: idx.indexOf(q.a) };
}

/* generated math question with 4 options (seedable for contests) */
function mathQuestion(diff, rng = Math.random) {
  const R = (min, max) => Math.floor(rng() * (max - min + 1)) + min;
  let a, b, c, ans, text;
  if (diff === "easy") {
    if (rng() < 0.5) { a = R(1, 10); b = R(1, 10); ans = a + b; text = `${a} + ${b} = ?`; }
    else { a = R(2, 12); b = R(1, a); ans = a - b; text = `${a} − ${b} = ?`; }
  } else if (diff === "medium") {
    const k = rng();
    if (k < 0.34) { a = R(5, 30); b = R(5, 30); ans = a + b; text = `${a} + ${b} = ?`; }
    else if (k < 0.67) { a = R(10, 40); b = R(1, a); ans = a - b; text = `${a} − ${b} = ?`; }
    else { a = R(2, 9); b = R(2, 9); ans = a * b; text = `${a} × ${b} = ?`; }
  } else {
    const k = rng();
    if (k < 0.34) { a = R(3, 12); b = R(3, 12); ans = a * b; text = `${a} × ${b} = ?`; }
    else if (k < 0.67) { b = R(2, 9); ans = R(2, 9); a = b * ans; text = `${a} ÷ ${b} = ?`; }
    else { a = R(5, 20); b = R(5, 20); c = R(1, a + b); ans = a + b - c; text = `${a} + ${b} − ${c} = ?`; }
  }
  const set = new Set([ans]);
  while (set.size < 4) set.add(Math.max(0, ans + R(-6, 6)));
  const opts = [...set];
  for (let i = opts.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [opts[i], opts[j]] = [opts[j], opts[i]];
  }
  return { q: text, opts: opts.map(String), a: opts.indexOf(ans) };
}

/* per-question countdown with a shrinking bar */
let qTimer = { interval: null, left: 0, total: 0 };
function startQTimer(fillId, secs, onTick, onEnd) {
  stopQTimer();
  qTimer.left = secs; qTimer.total = secs;
  const fill = $(fillId);
  fill.style.width = "100%";
  fill.classList.remove("low");
  if (onTick) onTick(qTimer.left);
  qTimer.interval = addT(setInterval(() => {
    qTimer.left--;
    if (onTick) onTick(qTimer.left);
    fill.style.width = Math.max(0, (qTimer.left / qTimer.total) * 100) + "%";
    if (qTimer.left <= Math.ceil(qTimer.total / 4)) fill.classList.add("low");
    if (qTimer.left <= 0) { stopQTimer(); if (onEnd) onEnd(); }
  }, 1000));
}
function stopQTimer() {
  if (qTimer.interval) { clearInterval(qTimer.interval); qTimer.interval = null; }
}

/* ---------- screen hook (called from app.js showScreen) ---------- */
function featureScreenHook(name) {
  clearFeatureTimers();
  stopQTimer();
  if (name === "contests") renderContests();
  if (name === "game-mathrush") initMathRush();
  if (name === "game-gk") initGkGame();
  if (name === "game-pattern") startPatternGame();
  if (name === "game-odd") startOddGame();
  if (name === "game-simon") initSimonGame();
  if (name === "game-catch") initCatchGame();
  if (name === "draw") initDraw();
  if (name === "battle-setup") renderBattleSetup();
  if (name === "achievements") renderFunBadges();
}

/* ========================================================
   CONTESTS — daily & weekly timed challenges + leaderboard
======================================================== */
const CONTEST_CFG = {
  daily: { label: "Daily Challenge", emoji: "🌞", count: 8, perQ: 15 },
  weekly: { label: "Weekly Championship", emoji: "🏆", count: 12, perQ: 12 },
};
function contestPeriod(kind) { return kind === "daily" ? todayStr() : isoWeekStr(); }

function buildContestQuestions(kind) {
  const rng = seededRng(kind + "-" + contestPeriod(kind));
  const pool = [];
  Object.values(QUIZZES).forEach((list) => list.forEach((q) => pool.push({ q: q.q, opts: q.opts, a: q.a })));
  GK_EXTRA.forEach((g) => pool.push({ q: g.q, opts: g.opts, a: g.a }));
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  const qs = pool.slice(0, CONTEST_CFG[kind].count - 2);
  qs.push(mathQuestion(kind === "weekly" ? "hard" : "medium", rng));
  qs.push(mathQuestion(kind === "weekly" ? "hard" : "medium", rng));
  return qs;
}

let contest = {};
function startContest(kind) {
  contest = {
    kind, idx: 0, correct: 0, points: 0,
    qs: buildContestQuestions(kind),
    perQ: CONTEST_CFG[kind].perQ,
    t0: Date.now(),
  };
  $("contest-title").textContent = `${CONTEST_CFG[kind].emoji} ${CONTEST_CFG[kind].label}`;
  showScreen("contest-play");
  $("contest-result").classList.add("hidden");
  $("contest-end").classList.add("hidden");
  $("contest-question").classList.remove("hidden");
  $("contest-options").classList.remove("hidden");
  $("contest-timerbar").classList.remove("hidden");
  nextContestQ();
}
function nextContestQ() {
  if (contest.idx >= contest.qs.length) return endContest();
  const q = contest.qs[contest.idx];
  $("contest-progress").textContent = `Q ${contest.idx + 1}/${contest.qs.length}`;
  $("contest-points").textContent = `⭐ ${contest.points}`;
  $("contest-question").textContent = q.q;
  const box = $("contest-options");
  box.innerHTML = "";
  q.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = opt;
    btn.onclick = () => answerContest(i);
    box.appendChild(btn);
  });
  startQTimer("contest-timer", contest.perQ, null, () => answerContest(-1));
}
function answerContest(i) {
  const left = qTimer.left;
  stopQTimer();
  const q = contest.qs[contest.idx];
  const box = $("contest-options");
  [...box.children].forEach((b) => (b.disabled = true));
  if (i === q.a) {
    box.children[i].classList.add("correct");
    contest.correct++;
    contest.points += 10 + Math.max(0, left); // speed bonus
  } else {
    if (i >= 0) box.children[i].classList.add("wrong");
    if (box.children[q.a]) box.children[q.a].classList.add("correct");
  }
  contest.idx++;
  addT(setTimeout(nextContestQ, 750));
}
async function endContest() {
  stopQTimer();
  const kind = contest.kind, total = contest.qs.length;
  const seconds = Math.round((Date.now() - contest.t0) / 1000);
  const coins = contest.correct * 5;
  state.gamePlays++;
  state.contests.played++;
  state.contests.bestScore = Math.max(state.contests.bestScore || 0, contest.points);
  const period = contestPeriod(kind);
  const slot = state.contests[kind] || {};
  if (slot.period !== period) { slot.period = period; slot.best = 0; }
  slot.best = Math.max(slot.best || 0, contest.points);
  state.contests[kind] = slot;
  addCoins(coins);
  logActivity(`🏁 ${CONTEST_CFG[kind].label} — ${contest.correct}/${total} right, ${contest.points} pts (+${coins} 🪙)`);

  $("contest-question").classList.add("hidden");
  $("contest-options").classList.add("hidden");
  $("contest-timerbar").classList.add("hidden");
  const r = $("contest-result");
  r.classList.remove("hidden");
  r.innerHTML = "⏳ Sending your score to the leaderboard...";
  $("contest-end").classList.remove("hidden");
  if (contest.correct >= total * 0.7) confetti();

  const res = await submitContestScore(kind, contest.points, contest.correct, total, seconds);
  const mood = contest.correct === total ? "👑 PERFECT ROUND!" : contest.correct >= total * 0.7 ? "🏆 Amazing!" : "💪 Good effort!";
  const rankTxt = res && res.rank
    ? `<br>🏅 You are <b>#${res.rank}</b> of ${res.participants} player${res.participants === 1 ? "" : "s"}${res.local ? " (local scores)" : ""}!`
    : "";
  r.innerHTML = `${mood}<br><b>${contest.points} points</b> · ${contest.correct}/${total} correct · ⏱️ ${seconds}s · +${coins} 🪙${rankTxt}`;
}

/* --- leaderboard: backend first, localStorage fallback --- */
async function submitContestScore(kind, score, correct, total, seconds) {
  const entry = {
    player: state.name || "Explorer", avatar: state.avatar,
    contest: kind, period: contestPeriod(kind),
    score, correct, total, seconds,
  };
  try {
    const res = await fetch(API_BASE + "/api/contest/submit", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(entry),
    });
    if (!res.ok) throw new Error("backend " + res.status);
    return await res.json();
  } catch (e) {
    console.warn("[Contest] backend unavailable, using local leaderboard:", e.message);
    return localSubmit(entry);
  }
}
function loadLocalLb() {
  try { return JSON.parse(localStorage.getItem("edura_lb") || "{}"); } catch (e) { return {}; }
}
function localSubmit(entry) {
  const all = loadLocalLb();
  const key = `${entry.contest}|${entry.period}`;
  const rows = all[key] || [];
  const mine = rows.find((r) => r.player === entry.player);
  if (!mine) rows.push({ player: entry.player, avatar: entry.avatar, score: entry.score, correct: entry.correct, total: entry.total, seconds: entry.seconds });
  else if (entry.score > mine.score || (entry.score === mine.score && entry.seconds < mine.seconds)) Object.assign(mine, entry);
  rows.sort((a, b) => b.score - a.score || a.seconds - b.seconds);
  all[key] = rows.slice(0, 50);
  try { localStorage.setItem("edura_lb", JSON.stringify(all)); } catch (e) { /* full */ }
  const rank = rows.findIndex((r) => r.player === entry.player) + 1;
  return { rank, participants: rows.length, leaderboard: rows.slice(0, 20), local: true };
}
function localLeaderboard(kind, period) {
  const rows = loadLocalLb()[`${kind}|${period}`] || [];
  return { leaderboard: rows.slice(0, 20), participants: rows.length, local: true };
}

let lbKind = "daily";
function renderContests() {
  const dSlot = state.contests.daily || {};
  const wSlot = state.contests.weekly || {};
  $("daily-status").textContent =
    dSlot.period === contestPeriod("daily") && dSlot.best
      ? `✅ Played today — best: ${dSlot.best} pts. Beat it!`
      : "8 questions · 15s each · new every day!";
  $("weekly-status").textContent =
    wSlot.period === contestPeriod("weekly") && wSlot.best
      ? `✅ Played this week — best: ${wSlot.best} pts. Beat it!`
      : "12 questions · 12s each · new every week!";
  loadLeaderboard(lbKind);
}
async function loadLeaderboard(kind) {
  lbKind = kind;
  document.querySelectorAll(".lb-tab").forEach((t) => t.classList.toggle("active", t.dataset.lb === kind));
  const box = $("lb-box");
  box.innerHTML = `<p class="empty-note">⏳ Loading leaderboard...</p>`;
  const period = contestPeriod(kind);
  let data;
  try {
    const res = await fetch(`${API_BASE}/api/contest/leaderboard?contest=${kind}&period=${encodeURIComponent(period)}`);
    if (!res.ok) throw new Error("backend " + res.status);
    data = await res.json();
  } catch (e) {
    data = localLeaderboard(kind, period);
  }
  renderLbRows(box, data);
}
function renderLbRows(box, data) {
  const rows = data.leaderboard || [];
  if (!rows.length) {
    box.innerHTML = `<p class="empty-note">🌟 No players yet — be the first champion!</p>`;
    return;
  }
  const medals = ["🥇", "🥈", "🥉"];
  const n = data.participants || rows.length;
  box.innerHTML =
    `<div class="lb-champ">👑 Champion: <b>${rows[0].avatar || ""} ${escapeHtml(rows[0].player)}</b> — ${rows[0].score} pts</div>` +
    rows.map((r, i) => `
      <div class="lb-row ${r.player === state.name ? "me" : ""}">
        <span class="lb-rank">${medals[i] || "#" + (i + 1)}</span>
        <span class="lb-av">${r.avatar || "🙂"}</span>
        <b class="lb-name">${escapeHtml(r.player)}${r.player === state.name ? " (You)" : ""}</b>
        <span class="lb-pts">${r.score} pts</span>
        <span class="lb-time">⏱️ ${Math.round(r.seconds)}s</span>
      </div>`).join("") +
    `<p class="lb-foot">${n} participant${n === 1 ? "" : "s"}${data.local ? " · 📡 offline — start backend/server.py to compete with others on this computer" : ""}</p>`;
}

/* ========================================================
   GAME: Math Challenge — 60-second rush with difficulty
======================================================== */
const RUSH_COINS = { easy: 2, medium: 3, hard: 4 };
let rush = {};
function initMathRush() {
  $("rush-setup").classList.remove("hidden");
  $("rush-play").classList.add("hidden");
  $("rush-result").classList.add("hidden");
  $("rush-restart").classList.add("hidden");
}
function startMathRush(diff) {
  rush = { diff, score: 0, streak: 0, bestStreak: 0, left: 60, over: false };
  $("rush-setup").classList.add("hidden");
  $("rush-play").classList.remove("hidden");
  $("rush-result").classList.add("hidden");
  $("rush-restart").classList.add("hidden");
  updateRushHud();
  const fill = $("rush-timer");
  fill.style.width = "100%";
  fill.classList.remove("low");
  rush.interval = addT(setInterval(() => {
    rush.left--;
    updateRushHud();
    fill.style.width = Math.max(0, (rush.left / 60) * 100) + "%";
    if (rush.left <= 15) fill.classList.add("low");
    if (rush.left <= 0) endMathRush();
  }, 1000));
  nextRushQ();
}
function updateRushHud() {
  $("rush-time").textContent = `⏰ ${Math.max(0, rush.left)}s`;
  $("rush-score").textContent = `✅ ${rush.score}`;
  $("rush-combo").textContent = rush.streak >= 3 ? `🔥 Combo x${rush.streak}` : "";
}
function nextRushQ() {
  if (rush.over) return;
  const q = mathQuestion(rush.diff);
  $("rush-question").textContent = q.q;
  const box = $("rush-options");
  box.innerHTML = "";
  q.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = opt;
    btn.onclick = () => {
      if (rush.over) return;
      [...box.children].forEach((b) => (b.disabled = true));
      if (i === q.a) {
        btn.classList.add("correct");
        rush.score++;
        rush.streak++;
        rush.bestStreak = Math.max(rush.bestStreak, rush.streak);
      } else {
        btn.classList.add("wrong");
        if (box.children[q.a]) box.children[q.a].classList.add("correct");
        rush.streak = 0;
      }
      updateRushHud();
      addT(setTimeout(nextRushQ, 300));
    };
    box.appendChild(btn);
  });
}
function endMathRush() {
  rush.over = true;
  if (rush.interval) clearInterval(rush.interval);
  const coins = rush.score * RUSH_COINS[rush.diff];
  state.gamePlays++;
  addCoins(coins);
  logActivity(`⚡ Math Challenge (${rush.diff}) — ${rush.score} correct in 60s (+${coins} 🪙)`);
  $("rush-play").classList.add("hidden");
  const r = $("rush-result");
  r.classList.remove("hidden");
  r.innerHTML = `${rush.score >= 10 ? "🏆 Lightning Brain!" : "💪 Great hustle!"}<br>
    You solved <b>${rush.score}</b> problems on <b>${rush.diff}</b>!<br>
    🔥 Best combo: x${rush.bestStreak} · +<b>${coins} 🪙</b>`;
  $("rush-restart").classList.remove("hidden");
  if (rush.score >= 10) confetti();
}

/* ========================================================
   GAME: GK Quiz — difficulty levels + per-question timer
======================================================== */
const GK_COINS = { easy: 5, medium: 7, hard: 10 };
let gk = {};
function initGkGame() {
  $("gk-setup").classList.remove("hidden");
  $("gk-play").classList.add("hidden");
  $("gk-result").classList.add("hidden");
  $("gk-restart").classList.add("hidden");
}
function startGkGame(diff) {
  gk = { diff, idx: 0, score: 0, qs: shuffle(GK_EXTRA.filter((x) => x.d === diff)).map(shuffleOpts) };
  $("gk-setup").classList.add("hidden");
  $("gk-play").classList.remove("hidden");
  $("gk-result").classList.add("hidden");
  $("gk-restart").classList.add("hidden");
  nextGkQ();
}
function nextGkQ() {
  if (gk.idx >= gk.qs.length) return endGkGame();
  const q = gk.qs[gk.idx];
  $("gk-progress").textContent = `Q ${gk.idx + 1}/${gk.qs.length}`;
  $("gk-score").textContent = `✅ ${gk.score}`;
  $("gk-question").textContent = q.q;
  const box = $("gk-options");
  box.innerHTML = "";
  q.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = opt;
    btn.onclick = () => answerGk(i);
    box.appendChild(btn);
  });
  startQTimer("gk-timer", 12, null, () => answerGk(-1));
}
function answerGk(i) {
  stopQTimer();
  const q = gk.qs[gk.idx];
  const box = $("gk-options");
  [...box.children].forEach((b) => (b.disabled = true));
  if (i === q.a) { box.children[i].classList.add("correct"); gk.score++; }
  else {
    if (i >= 0) box.children[i].classList.add("wrong");
    if (box.children[q.a]) box.children[q.a].classList.add("correct");
  }
  gk.idx++;
  addT(setTimeout(nextGkQ, 800));
}
function endGkGame() {
  const total = gk.qs.length;
  const coins = gk.score * GK_COINS[gk.diff];
  state.gamePlays++;
  addCoins(coins);
  logActivity(`🌍 GK Quiz (${gk.diff}) — ${gk.score}/${total} (+${coins} 🪙)`);
  $("gk-play").classList.add("hidden");
  const r = $("gk-result");
  r.classList.remove("hidden");
  r.innerHTML = `${gk.score >= total * 0.75 ? "🏆 GK Genius!" : "💪 Nice knowledge!"}<br>
    You got <b>${gk.score}/${total}</b> on <b>${gk.diff}</b> and earned <b>${coins} 🪙</b>!`;
  $("gk-restart").classList.remove("hidden");
  if (gk.score >= total * 0.75) confetti();
}

/* ========================================================
   GAME: Pattern Detective — complete visual & number patterns
======================================================== */
let pat = {};
function startPatternGame() {
  const list = shuffle(PATTERNS).slice(0, 8).map((p) => ({
    seq: p.seq,
    hint: p.hint,
    ...shuffleOpts({ q: "", opts: p.opts, a: p.a }),
  }));
  pat = { list, idx: 0, score: 0 };
  $("pat-result").classList.add("hidden");
  $("pat-restart").classList.add("hidden");
  $("pat-seq").classList.remove("hidden");
  $("pat-options").classList.remove("hidden");
  $("pat-feedback").textContent = "";
  nextPatternQ();
}
function nextPatternQ() {
  if (pat.idx >= pat.list.length) return endPatternGame();
  const q = pat.list[pat.idx];
  $("pat-round").textContent = `Round ${pat.idx + 1}/${pat.list.length}`;
  $("pat-score").textContent = `✅ ${pat.score}`;
  $("pat-feedback").textContent = "";
  const seqBox = $("pat-seq");
  seqBox.innerHTML =
    q.seq.map((t) => `<span class="pat-tile">${escapeHtml(t)}</span>`).join("") +
    `<span class="pat-tile blank">?</span>`;
  const box = $("pat-options");
  box.innerHTML = "";
  q.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = opt;
    btn.onclick = () => answerPattern(i);
    box.appendChild(btn);
  });
}
function answerPattern(i) {
  const q = pat.list[pat.idx];
  const box = $("pat-options");
  [...box.children].forEach((b) => (b.disabled = true));
  const ok = i === q.a;
  if (ok) {
    box.children[i].classList.add("correct");
    pat.score++;
  } else {
    box.children[i].classList.add("wrong");
    if (box.children[q.a]) box.children[q.a].classList.add("correct");
  }
  $("pat-score").textContent = `✅ ${pat.score}`;
  $("pat-feedback").textContent = (ok ? "🎉 " : "💡 ") + q.hint;
  pat.idx++;
  addT(setTimeout(nextPatternQ, 1000));
}
function endPatternGame() {
  const total = pat.list.length;
  const coins = pat.score * 5;
  state.gamePlays++;
  addCoins(coins);
  logActivity(`🧩 Played Pattern Detective — ${pat.score}/${total} (+${coins} 🪙)`);
  $("pat-seq").classList.add("hidden");
  $("pat-options").classList.add("hidden");
  $("pat-feedback").textContent = "";
  const r = $("pat-result");
  r.classList.remove("hidden");
  r.innerHTML = `${pat.score >= 6 ? "🏆 Super Detective!" : "👍 Good spotting!"}<br>
    You solved <b>${pat.score}/${total}</b> patterns and earned <b>${coins} 🪙</b>!`;
  $("pat-restart").classList.remove("hidden");
  if (pat.score >= 6) confetti();
}

/* ========================================================
   GAME: Odd One Out — spot the item that doesn't belong
======================================================== */
let odd = {};
function startOddGame() {
  const list = shuffle(ODD_ONE_OUT).slice(0, 8).map((p) => {
    const items = shuffle(p.items.map((it, i) => ({ ...it, isOdd: i === p.odd })));
    return { items, oddIdx: items.findIndex((x) => x.isOdd), reason: p.reason };
  });
  odd = { list, idx: 0, score: 0 };
  $("odd-result").classList.add("hidden");
  $("odd-restart").classList.add("hidden");
  $("odd-options").classList.remove("hidden");
  $("odd-feedback").textContent = "";
  nextOddQ();
}
function nextOddQ() {
  if (odd.idx >= odd.list.length) return endOddGame();
  const q = odd.list[odd.idx];
  $("odd-round").textContent = `Round ${odd.idx + 1}/${odd.list.length}`;
  $("odd-score").textContent = `✅ ${odd.score}`;
  $("odd-feedback").textContent = "";
  const box = $("odd-options");
  box.innerHTML = "";
  q.items.forEach((it, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn odd-card";
    btn.innerHTML = `<span class="odd-emoji">${it.e}</span><b>${escapeHtml(it.label)}</b>`;
    btn.onclick = () => answerOdd(i);
    box.appendChild(btn);
  });
}
function answerOdd(i) {
  const q = odd.list[odd.idx];
  const box = $("odd-options");
  [...box.children].forEach((b) => (b.disabled = true));
  const ok = i === q.oddIdx;
  if (ok) {
    box.children[i].classList.add("correct");
    odd.score++;
  } else {
    box.children[i].classList.add("wrong");
    if (box.children[q.oddIdx]) box.children[q.oddIdx].classList.add("correct");
  }
  $("odd-score").textContent = `✅ ${odd.score}`;
  $("odd-feedback").textContent = (ok ? "🎉 " : "💡 ") + q.reason;
  odd.idx++;
  addT(setTimeout(nextOddQ, 1100));
}
function endOddGame() {
  const total = odd.list.length;
  const coins = odd.score * 5;
  state.gamePlays++;
  addCoins(coins);
  logActivity(`🔍 Played Odd One Out — ${odd.score}/${total} (+${coins} 🪙)`);
  $("odd-options").classList.add("hidden");
  $("odd-feedback").textContent = "";
  const r = $("odd-result");
  r.classList.remove("hidden");
  r.innerHTML = `${odd.score >= 6 ? "🏆 Eagle Eyes!" : "👏 Nice sorting!"}<br>
    You spotted <b>${odd.score}/${total}</b> and earned <b>${coins} 🪙</b>!`;
  $("odd-restart").classList.remove("hidden");
  if (odd.score >= 6) confetti();
}

/* ========================================================
   GAME: Color Flash (Simon) — repeat the light sequence
======================================================== */
const SIMON_TONES = [261.63, 329.63, 392.0, 523.25];
let simonCtx = null;
let simon = {};
function playSimonTone(pad) {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!simonCtx) simonCtx = new AudioCtx();
    if (simonCtx.state === "suspended") simonCtx.resume();
    const osc = simonCtx.createOscillator();
    const gain = simonCtx.createGain();
    osc.type = "triangle";
    osc.frequency.value = SIMON_TONES[pad] || 330;
    gain.gain.setValueAtTime(0.12, simonCtx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, simonCtx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(simonCtx.destination);
    osc.start();
    osc.stop(simonCtx.currentTime + 0.26);
  } catch (e) { /* audio optional */ }
}
function setSimonPadsEnabled(enabled) {
  document.querySelectorAll("[data-sp]").forEach((b) => {
    b.disabled = !enabled;
    if (!enabled) b.classList.remove("lit");
  });
}
function flashSimonPad(pad, ms = 380) {
  const el = document.querySelector(`[data-sp="${pad}"]`);
  if (!el) return;
  el.classList.add("lit");
  playSimonTone(pad);
  addT(setTimeout(() => el.classList.remove("lit"), ms));
}
function initSimonGame() {
  simon = { seq: [], step: 0, level: 0, locked: true, over: true };
  setSimonPadsEnabled(false);
  $("simon-level").textContent = "Level 1";
  $("simon-best").textContent = `🏆 Best: ${state.simonBest || 0}`;
  $("simon-status").textContent = "Press Start and watch the colors!";
  $("simon-result").classList.add("hidden");
  $("simon-start").textContent = "▶️ Start Game";
  $("simon-start").classList.remove("hidden");
}
function startSimonGame() {
  clearFeatureTimers();
  simon = { seq: [], step: 0, level: 0, locked: true, over: false };
  $("simon-result").classList.add("hidden");
  $("simon-start").classList.add("hidden");
  nextSimonRound();
}
function nextSimonRound() {
  if (simon.over) return;
  simon.seq.push(Math.floor(Math.random() * 4));
  simon.level = simon.seq.length;
  simon.step = 0;
  simon.locked = true;
  setSimonPadsEnabled(false);
  $("simon-level").textContent = `Level ${simon.level}`;
  $("simon-status").textContent = "👀 Watch carefully...";
  simon.seq.forEach((pad, idx) => {
    addT(setTimeout(() => flashSimonPad(pad, 380), 450 + idx * 600));
  });
  addT(setTimeout(() => {
    if (simon.over) return;
    simon.locked = false;
    setSimonPadsEnabled(true);
    $("simon-status").textContent = "👆 Your turn! Tap in order!";
  }, 450 + simon.seq.length * 600));
}
function handleSimonTap(pad) {
  if (simon.locked || simon.over) return;
  flashSimonPad(pad, 240);
  if (pad === simon.seq[simon.step]) {
    simon.step++;
    if (simon.step >= simon.seq.length) {
      simon.locked = true;
      setSimonPadsEnabled(false);
      if (simon.level > (state.simonBest || 0)) {
        state.simonBest = simon.level;
        saveState();
        $("simon-best").textContent = `🏆 Best: ${state.simonBest}`;
      }
      $("simon-status").textContent = "🎉 Awesome! Get ready for the next level...";
      addT(setTimeout(nextSimonRound, 750));
    }
  } else {
    endSimonGame();
  }
}
function endSimonGame() {
  simon.over = true;
  simon.locked = true;
  setSimonPadsEnabled(false);
  const cleared = Math.max(0, simon.level - 1);
  const coins = cleared > 0 ? Math.max(5, cleared * 4) : 2;
  state.gamePlays++;
  addCoins(coins);
  logActivity(`🔔 Played Color Flash — reached Level ${simon.level} (+${coins} 🪙)`);
  $("simon-status").textContent = "💥 Oops, wrong color!";
  const r = $("simon-result");
  r.classList.remove("hidden");
  r.innerHTML = `${cleared >= 4 ? "🏆 Amazing Memory!" : "💪 Great try!"}<br>
    You completed <b>${cleared}</b> level${cleared === 1 ? "" : "s"} and earned <b>${coins} 🪙</b>!`;
  $("simon-start").textContent = "🔁 Play Again";
  $("simon-start").classList.remove("hidden");
  if (cleared >= 4) confetti();
}

/* ========================================================
   GAME: Star Catcher — 30-second tap arcade
======================================================== */
const CATCH_CFG = {
  easy: { tick: 900, life: 1300 },
  medium: { tick: 680, life: 1000 },
  hard: { tick: 500, life: 780 },
};
let catchGame = {};
function initCatchGame() {
  clearFeatureTimers();
  $("catch-setup").classList.remove("hidden");
  $("catch-play").classList.add("hidden");
  $("catch-result").classList.add("hidden");
  $("catch-restart").classList.add("hidden");
}
function startCatchGame(diff) {
  clearFeatureTimers();
  catchGame = { diff, score: 0, left: 30, over: false, holes: Array(9).fill(null) };
  $("catch-setup").classList.add("hidden");
  $("catch-play").classList.remove("hidden");
  $("catch-result").classList.add("hidden");
  $("catch-restart").classList.add("hidden");

  const grid = $("catch-grid");
  grid.innerHTML = "";
  for (let i = 0; i < 9; i++) {
    const hole = document.createElement("button");
    hole.className = "catch-hole";
    hole.onclick = () => tapCatchHole(i, hole);
    grid.appendChild(hole);
  }
  updateCatchHud();
  const fill = $("catch-timer");
  fill.style.width = "100%";
  fill.classList.remove("low");

  addT(setInterval(() => {
    if (catchGame.over) return;
    catchGame.left--;
    updateCatchHud();
    fill.style.width = Math.max(0, (catchGame.left / 30) * 100) + "%";
    if (catchGame.left <= 8) fill.classList.add("low");
    if (catchGame.left <= 0) endCatchGame();
  }, 1000));

  const cfg = CATCH_CFG[diff] || CATCH_CFG.medium;
  spawnCatchItem(cfg.life);
  addT(setInterval(() => spawnCatchItem(cfg.life), cfg.tick));
}
function updateCatchHud() {
  $("catch-time").textContent = `⏰ ${Math.max(0, catchGame.left)}s`;
  $("catch-score").textContent = `⭐ ${catchGame.score}`;
}
function spawnCatchItem(life) {
  if (catchGame.over) return;
  const empty = catchGame.holes.map((v, i) => (v === null ? i : -1)).filter((i) => i >= 0);
  if (!empty.length) return;
  const idx = empty[Math.floor(Math.random() * empty.length)];
  const r = Math.random();
  const item =
    r < 0.12 ? { e: "💣", pts: -2, bomb: true }
    : r < 0.24 ? { e: "🌟", pts: 3, bomb: false }
    : r < 0.46 ? { e: "🪙", pts: 2, bomb: false }
    : { e: "⭐", pts: 1, bomb: false };
  catchGame.holes[idx] = item;
  const el = $("catch-grid").children[idx];
  if (!el) return;
  el.textContent = item.e;
  el.className = "catch-hole active pop" + (item.bomb ? " bomb" : "");
  addT(setTimeout(() => {
    if (catchGame.over || catchGame.holes[idx] !== item) return;
    catchGame.holes[idx] = null;
    el.textContent = "";
    el.className = "catch-hole";
  }, life));
}
function tapCatchHole(idx, el) {
  if (catchGame.over) return;
  const item = catchGame.holes[idx];
  if (!item) return;
  catchGame.holes[idx] = null;
  catchGame.score = Math.max(0, catchGame.score + item.pts);
  updateCatchHud();
  el.className = "catch-hole";
  el.textContent = item.pts > 0 ? `+${item.pts}` : "💥";
  addT(setTimeout(() => {
    if (!catchGame.holes[idx]) el.textContent = "";
  }, 220));
}
function endCatchGame() {
  catchGame.over = true;
  clearFeatureTimers();
  const coins = catchGame.score > 0 ? Math.max(4, catchGame.score * 2) : 2;
  state.gamePlays++;
  addCoins(coins);
  logActivity(`⭐ Played Star Catcher (${catchGame.diff}) — ${catchGame.score} pts (+${coins} 🪙)`);
  $("catch-play").classList.add("hidden");
  const r = $("catch-result");
  r.classList.remove("hidden");
  r.innerHTML = `${catchGame.score >= 15 ? "🏆 Star Master!" : "🌟 Speedy fingers!"}<br>
    You scored <b>${catchGame.score}</b> points on <b>${catchGame.diff}</b> and earned <b>${coins} 🪙</b>!`;
  $("catch-restart").classList.remove("hidden");
  if (catchGame.score >= 15) confetti();
}

/* ========================================================
   ART STUDIO — drawing canvas with gallery
======================================================== */
const DRAW_COLORS = ["#3d3a5c", "#e74c3c", "#e67e22", "#f1c40f", "#2ecc71", "#1abc9c", "#3498db", "#5a4bd4", "#9b59b6", "#e84393", "#8d5524", "#ffffff"];
const DRAW_SIZES = [4, 8, 14, 24];
let draw = { color: "#5a4bd4", size: 8, eraser: false, drawing: false, undo: [], built: false };

function initDraw() {
  if (!draw.built) { buildDrawToolbar(); bindCanvas(); draw.built = true; }
  sizeCanvas(true);
  renderGallery();
  if (typeof initDrawStickers === "function") initDrawStickers();
}
function buildDrawToolbar() {
  const sw = $("swatches");
  DRAW_COLORS.forEach((c) => {
    const b = document.createElement("button");
    b.className = "swatch" + (c === draw.color ? " active" : "");
    b.style.background = c;
    b.title = c;
    b.onclick = () => {
      draw.color = c;
      draw.eraser = false;
      draw.sticker = null;
      $("tool-eraser").classList.remove("active");
      document.querySelectorAll(".sticker-btn").forEach((x) => x.classList.remove("active"));
      sw.querySelectorAll(".swatch").forEach((x) => x.classList.toggle("active", x === b));
    };
    sw.appendChild(b);
  });
  const sz = $("sizes");
  DRAW_SIZES.forEach((s) => {
    const b = document.createElement("button");
    b.className = "size-dot" + (s === draw.size ? " active" : "");
    b.innerHTML = `<i style="width:${Math.min(s, 20)}px;height:${Math.min(s, 20)}px"></i>`;
    b.title = `Brush ${s}px`;
    b.onclick = () => {
      draw.size = s;
      sz.querySelectorAll(".size-dot").forEach((x) => x.classList.toggle("active", x === b));
    };
    sz.appendChild(b);
  });
  $("tool-eraser").onclick = () => {
    draw.eraser = !draw.eraser;
    draw.sticker = null;
    document.querySelectorAll(".sticker-btn").forEach((x) => x.classList.remove("active"));
    $("tool-eraser").classList.toggle("active", draw.eraser);
  };
  $("tool-undo").onclick = undoDraw;
  $("tool-clear").onclick = () => {
    pushUndo();
    draw.ctx.fillStyle = "#fff";
    draw.ctx.fillRect(0, 0, draw.w, draw.h);
    drawNote("🗑️ Cleared! (↩️ undo brings it back)");
  };
  $("tool-save").onclick = saveDrawing;
  $("tool-download").onclick = () => {
    const a = document.createElement("a");
    a.href = $("draw-canvas").toDataURL("image/png");
    a.download = "my-edura-drawing.png";
    a.click();
    drawNote("⬇️ Downloaded your masterpiece!");
  };
  let rsz;
  window.addEventListener("resize", () => {
    if (!$("screen-draw").classList.contains("active")) return;
    clearTimeout(rsz);
    rsz = setTimeout(() => sizeCanvas(true), 200);
  });
}
function sizeCanvas(preserve) {
  const canvas = $("draw-canvas");
  const wrap = canvas.parentElement;
  const w = Math.max(280, wrap.clientWidth);
  const h = Math.max(300, Math.min(520, Math.round(window.innerHeight * 0.55)));
  const dpr = window.devicePixelRatio || 1;
  const snapshot = preserve && canvas.width ? canvas.toDataURL() : null;
  canvas.width = Math.round(w * dpr);
  canvas.height = Math.round(h * dpr);
  canvas.style.height = h + "px";
  const ctx = canvas.getContext("2d");
  ctx.scale(dpr, dpr);
  ctx.lineCap = "round";
  ctx.lineJoin = "round";
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, w, h);
  draw.ctx = ctx; draw.w = w; draw.h = h;
  if (snapshot) {
    const img = new Image();
    img.onload = () => ctx.drawImage(img, 0, 0, w, h);
    img.src = snapshot;
  }
}
function canvasPos(e) {
  const rect = $("draw-canvas").getBoundingClientRect();
  return { x: e.clientX - rect.left, y: e.clientY - rect.top };
}
function pushUndo() {
  const canvas = $("draw-canvas");
  try {
    draw.undo.push(draw.ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (draw.undo.length > 15) draw.undo.shift();
  } catch (e) { /* ignore */ }
}
function undoDraw() {
  const snap = draw.undo.pop();
  if (!snap) { drawNote("🤷 Nothing to undo yet!"); return; }
  const ctx = draw.ctx;
  ctx.save();
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.putImageData(snap, 0, 0);
  ctx.restore();
}
function strokeStyle() {
  return { color: draw.eraser ? "#ffffff" : draw.color, size: draw.eraser ? draw.size * 2.5 : draw.size };
}
function bindCanvas() {
  const canvas = $("draw-canvas");
  canvas.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    const p = canvasPos(e);
    pushUndo();
    if (draw.sticker) {
      draw.ctx.font = `${Math.max(30, draw.size * 3.5)}px "Apple Color Emoji", "Segoe UI Emoji", sans-serif`;
      draw.ctx.textAlign = "center";
      draw.ctx.textBaseline = "middle";
      draw.ctx.fillText(draw.sticker, p.x, p.y);
      return;
    }
    draw.drawing = true;
    canvas.setPointerCapture(e.pointerId);
    draw.last = p;
    const s = strokeStyle();
    draw.ctx.fillStyle = s.color;
    draw.ctx.beginPath();
    draw.ctx.arc(p.x, p.y, s.size / 2, 0, Math.PI * 2);
    draw.ctx.fill();
  });
  canvas.addEventListener("pointermove", (e) => {
    if (!draw.drawing) return;
    const p = canvasPos(e);
    const s = strokeStyle();
    draw.ctx.strokeStyle = s.color;
    draw.ctx.lineWidth = s.size;
    draw.ctx.beginPath();
    draw.ctx.moveTo(draw.last.x, draw.last.y);
    draw.ctx.lineTo(p.x, p.y);
    draw.ctx.stroke();
    draw.last = p;
  });
  const stop = () => (draw.drawing = false);
  canvas.addEventListener("pointerup", stop);
  canvas.addEventListener("pointercancel", stop);
}
let drawNoteTimer;
function drawNote(text) {
  $("draw-note").textContent = text;
  clearTimeout(drawNoteTimer);
  drawNoteTimer = setTimeout(() => ($("draw-note").textContent = ""), 2500);
}
function saveDrawing() {
  const data = $("draw-canvas").toDataURL("image/jpeg", 0.6);
  state.drawings.unshift({ img: data, time: Date.now() });
  state.drawings = state.drawings.slice(0, 8);
  try {
    addCoins(5);
    saveState();
    logActivity("🎨 Saved a drawing in Art Studio (+5 🪙)");
    drawNote("💾 Saved to your gallery! +5 🪙");
    renderGallery();
  } catch (e) {
    state.drawings.shift();
    drawNote("😅 Gallery is full — delete an old drawing first!");
  }
}
function renderGallery() {
  const grid = $("gallery-grid");
  grid.innerHTML = "";
  if (!state.drawings.length) {
    grid.innerHTML = `<p class="empty-note">🖌️ Your saved drawings will appear here. Draw something and tap 💾!</p>`;
    return;
  }
  state.drawings.forEach((d, i) => {
    const card = document.createElement("div");
    card.className = "gallery-card";
    const img = document.createElement("img");
    img.src = d.img;
    img.alt = "My drawing";
    img.title = "Tap to put it back on the canvas";
    img.onclick = () => {
      pushUndo();
      const pic = new Image();
      pic.onload = () => draw.ctx.drawImage(pic, 0, 0, draw.w, draw.h);
      pic.src = d.img;
      window.scrollTo({ top: 0, behavior: "smooth" });
      drawNote("↩️ Drawing loaded — keep creating!");
    };
    const del = document.createElement("button");
    del.className = "gallery-del";
    del.textContent = "❌";
    del.title = "Delete";
    del.onclick = () => {
      state.drawings.splice(i, 1);
      saveState();
      renderGallery();
    };
    card.appendChild(img);
    card.appendChild(del);
    grid.appendChild(card);
  });
}

/* ========================================================
   2-PLAYER BATTLE — same screen, alternating turns
======================================================== */
const battleCfg = { mode: "quiz", av1: "🦖", av2: "🐯" };
let battle = {};
function renderBattleSetup() {
  [["bp1-avatars", "av1"], ["bp2-avatars", "av2"]].forEach(([gridId, key]) => {
    const grid = $(gridId);
    if (grid.children.length) return; // build once
    AVATARS.forEach((a) => {
      const b = document.createElement("button");
      b.className = "avatar-opt" + (a === battleCfg[key] ? " selected" : "");
      b.textContent = a;
      b.onclick = () => {
        battleCfg[key] = a;
        grid.querySelectorAll(".avatar-opt").forEach((x) => x.classList.remove("selected"));
        b.classList.add("selected");
      };
      grid.appendChild(b);
    });
  });
}
function buildBattleQuestions() {
  if (battleCfg.mode === "math") return Array.from({ length: 10 }, () => mathQuestion("medium"));
  const pool = [];
  Object.values(QUIZZES).forEach((list) => list.forEach((q) => pool.push(q)));
  GK_EXTRA.filter((g) => g.d !== "hard").forEach((g) => pool.push(g));
  return shuffle([...pool]).slice(0, 10).map(shuffleOpts);
}
function startBattle() {
  battle = {
    p: [
      { name: $("bp1-name").value.trim() || "Player 1", av: battleCfg.av1, score: 0 },
      { name: $("bp2-name").value.trim() || "Player 2", av: battleCfg.av2, score: 0 },
    ],
    idx: 0,
    questions: buildBattleQuestions(),
  };
  showScreen("battle-play");
  $("battle-result").classList.add("hidden");
  $("battle-end").classList.add("hidden");
  $("battle-question").classList.remove("hidden");
  $("battle-options").classList.remove("hidden");
  $("battle-timerbar").classList.remove("hidden");
  $("turn-banner").classList.remove("hidden");
  renderBattleHead();
  nextBattleQ();
}
function turnPlayer() { return battle.idx % 2; }
function renderBattleHead() {
  battle.p.forEach((p, i) => {
    const head = $("bhead-" + (i + 1));
    head.querySelector(".b-av").textContent = p.av;
    head.querySelector(".b-name").textContent = p.name;
    head.querySelector(".b-score").textContent = p.score;
    head.classList.toggle("turn", battle.idx < battle.questions.length && turnPlayer() === i);
  });
  const [s1, s2] = [battle.p[0].score, battle.p[1].score];
  const tot = s1 + s2;
  $("bar-1").style.width = (tot ? Math.max(8, (s1 / tot) * 100) : 50) + "%";
  $("bar-2").style.width = (tot ? Math.max(8, (s2 / tot) * 100) : 50) + "%";
}
function nextBattleQ() {
  if (battle.idx >= battle.questions.length) return endBattle();
  const t = turnPlayer();
  const q = battle.questions[battle.idx];
  renderBattleHead();
  const banner = $("turn-banner");
  banner.textContent = `${battle.p[t].av} ${battle.p[t].name}'s turn!`;
  banner.className = "turn-banner t" + (t + 1);
  $("battle-progress").textContent = `Question ${battle.idx + 1}/${battle.questions.length}`;
  $("battle-question").textContent = q.q;
  const box = $("battle-options");
  box.innerHTML = "";
  q.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = opt;
    btn.onclick = () => answerBattle(i);
    box.appendChild(btn);
  });
  startQTimer("battle-timer", 10, (l) => ($("battle-time").textContent = `⏰ ${Math.max(0, l)}s`), () => answerBattle(-1));
}
function answerBattle(i) {
  const left = qTimer.left;
  stopQTimer();
  const t = turnPlayer();
  const q = battle.questions[battle.idx];
  const box = $("battle-options");
  [...box.children].forEach((b) => (b.disabled = true));
  if (i === q.a) {
    box.children[i].classList.add("correct");
    battle.p[t].score += 10 + Math.max(0, left); // speed bonus
  } else {
    if (i >= 0) box.children[i].classList.add("wrong");
    if (box.children[q.a]) box.children[q.a].classList.add("correct");
  }
  battle.idx++;
  renderBattleHead();
  addT(setTimeout(nextBattleQ, 900));
}
function endBattle() {
  stopQTimer();
  const [p1, p2] = battle.p;
  state.gamePlays++;
  state.battles.played++;
  addCoins(15);
  const verdict =
    p1.score > p2.score ? `🏆 ${p1.av} <b>${escapeHtml(p1.name)}</b> WINS!`
    : p2.score > p1.score ? `🏆 ${p2.av} <b>${escapeHtml(p2.name)}</b> WINS!`
    : "🤝 It's a TIE! You're both champions!";
  logActivity(`⚔️ Battle: ${p1.name} ${p1.score} vs ${p2.score} ${p2.name} (+15 🪙)`);
  $("battle-question").classList.add("hidden");
  $("battle-options").classList.add("hidden");
  $("battle-timerbar").classList.add("hidden");
  $("turn-banner").classList.add("hidden");
  renderBattleHead();
  const r = $("battle-result");
  r.classList.remove("hidden");
  r.innerHTML = `${verdict}<br>
    ${p1.av} ${escapeHtml(p1.name)}: <b>${p1.score}</b> pts · ${p2.av} ${escapeHtml(p2.name)}: <b>${p2.score}</b> pts<br>
    +15 🪙 for an epic battle!`;
  $("battle-end").classList.remove("hidden");
  confetti();
}

/* ========================================================
   FUN BADGES — extra achievements
======================================================== */
const FUN_BADGES = [
  { emoji: "🎨", name: "Little Artist", hint: "Save a drawing in Art Studio", test: (s) => s.drawings.length > 0 },
  { emoji: "🏁", name: "Contest Runner", hint: "Play a daily or weekly contest", test: (s) => s.contests.played > 0 },
  { emoji: "👑", name: "Contest Star", hint: "Score 100+ points in a contest", test: (s) => (s.contests.bestScore || 0) >= 100 },
  { emoji: "⚔️", name: "Battle Hero", hint: "Play a 2-player battle", test: (s) => s.battles.played > 0 },
  { emoji: "🔥", name: "On Fire", hint: "Reach a 3-day streak", test: (s) => s.streak.count >= 3 },
  { emoji: "🌋", name: "Unstoppable", hint: "Reach a 7-day streak", test: (s) => s.streak.count >= 7 },
  { emoji: "🪙", name: "Coin Collector", hint: "Collect 200 coins", test: (s) => s.coins >= 200 },
  { emoji: "💎", name: "Treasure Hunter", hint: "Collect 500 coins", test: (s) => s.coins >= 500 },
  { emoji: "🎮", name: "Super Gamer", hint: "Finish 10 games", test: (s) => s.gamePlays >= 10 },
  { emoji: "🧠", name: "Quiz Master", hint: "Finish 10 quizzes", test: (s) => s.quizzes.length >= 10 },
];
function renderFunBadges() {
  const grid = $("fun-badge-grid");
  if (!grid) return;
  grid.innerHTML = "";
  FUN_BADGES.forEach((b) => {
    const ok = b.test(state);
    const d = document.createElement("div");
    d.className = "badge-card" + (ok ? "" : " locked");
    d.innerHTML = `<span class="badge-emoji">${ok ? b.emoji : "🔒"}</span><b>${b.name}</b>
      <small>${ok ? "Unlocked! 🎉" : b.hint}</small>`;
    grid.appendChild(d);
  });
}

/* ---------- wire up new UI ---------- */
document.addEventListener("DOMContentLoaded", () => {
  // contests
  $("btn-daily").onclick = () => startContest("daily");
  $("btn-weekly").onclick = () => startContest("weekly");
  $("contest-again").onclick = () => startContest(contest.kind || "daily");
  document.querySelectorAll(".lb-tab").forEach((t) => (t.onclick = () => loadLeaderboard(t.dataset.lb)));

  // math challenge
  document.querySelectorAll("[data-rd]").forEach((b) => (b.onclick = () => startMathRush(b.dataset.rd)));
  $("rush-restart").onclick = initMathRush;

  // gk quiz
  document.querySelectorAll("[data-gd]").forEach((b) => (b.onclick = () => startGkGame(b.dataset.gd)));
  $("gk-restart").onclick = initGkGame;

  // pattern detective
  $("pat-restart").onclick = startPatternGame;

  // odd one out
  $("odd-restart").onclick = startOddGame;

  // color flash (simon)
  $("simon-start").onclick = startSimonGame;
  document.querySelectorAll("[data-sp]").forEach((b) => (b.onclick = () => handleSimonTap(+b.dataset.sp)));

  // star catcher
  document.querySelectorAll("[data-cd]").forEach((b) => (b.onclick = () => startCatchGame(b.dataset.cd)));
  $("catch-restart").onclick = initCatchGame;

  // memory difficulty
  document.querySelectorAll("[data-md]").forEach((b) => (b.onclick = () => {
    document.querySelectorAll("[data-md]").forEach((x) => x.classList.toggle("active", x === b));
    memPairs = +b.dataset.md;
    startMemoryGame();
  }));

  // battle
  document.querySelectorAll("[data-bm]").forEach((b) => (b.onclick = () => {
    document.querySelectorAll("[data-bm]").forEach((x) => x.classList.toggle("active", x === b));
    battleCfg.mode = b.dataset.bm;
  }));
  $("battle-start").onclick = startBattle;
  $("battle-again").onclick = startBattle;
});
