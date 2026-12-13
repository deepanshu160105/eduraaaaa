/* ========= Edura Kids — app logic ========= */

const $ = (id) => document.getElementById(id);

// When index.html is opened straight from disk, relative /api URLs can't reach the backend.
const API_BASE = location.protocol === "file:" ? "http://127.0.0.1:8080" : "";
const APP_VERSION = "kido-debug-3";
console.log(`[Edura] app.js loaded — version ${APP_VERSION}, page origin: ${location.origin}, API_BASE: "${API_BASE || "(same origin)"}"`);

/* ---------- State (localStorage, multi-kid aware) ---------- */
const DEFAULT_STATE = {
  name: "",
  avatar: "🦄",
  coins: 0,
  streak: { count: 0, lastDate: null, missed: false },
  quizzes: [], // {subject, score, total, date}
  log: [],     // {text, time}
  lessonsDone: [],
};

function normalizeState(raw) {
  const s = Object.assign({}, JSON.parse(JSON.stringify(DEFAULT_STATE)), raw || {});
  s.streak = Object.assign({ count: 0, lastDate: null, missed: false }, s.streak || {});
  s.contests = Object.assign({ played: 0, bestScore: 0 }, s.contests || {});
  s.battles = Object.assign({ played: 0 }, s.battles || {});
  s.drawings = s.drawings || [];
  s.gamePlays = s.gamePlays || 0;
  s.simonBest = s.simonBest || 0;
  s.sfx = s.sfx !== false;
  s.customQuizzes = s.customQuizzes || [];
  s.shop = Object.assign({ owned: ["default"], theme: "default", pet: null, petXp: 0, petHappy: 80, lastPlay: 0 }, s.shop || {});
  s.adaptive = Object.assign({
    english: { level: "easy", streak: 0, misses: 0 },
    maths: { level: "easy", streak: 0, misses: 0 },
    science: { level: "easy", streak: 0, misses: 0 },
    gk: { level: "easy", streak: 0, misses: 0 },
  }, s.adaptive || {});
  return s;
}

function activeProfileKey() {
  try {
    const acc = JSON.parse(localStorage.getItem("edura_accounts") || "null");
    if (acc && acc.activeKidId) return "edura_kid_" + acc.activeKidId;
  } catch (e) { /* ignore */ }
  return "edura_state";
}

let state = loadState();

function loadState(kidId) {
  const key = kidId ? "edura_kid_" + kidId : activeProfileKey();
  try {
    const raw = localStorage.getItem(key);
    if (raw) return normalizeState(JSON.parse(raw));
  } catch (e) { /* corrupted storage -> fresh start */ }
  return normalizeState({});
}

function saveState() {
  localStorage.setItem(activeProfileKey(), JSON.stringify(state));
  if (typeof syncActiveKidMeta === "function") syncActiveKidMeta();
  if (typeof onStateSaved === "function") onStateSaved();
}

function addCoins(n) {
  state.coins += n;
  saveState();
  updateHUD();
  if (n > 0 && typeof playSfx === "function") playSfx("coin");
}
function logActivity(text) {
  state.log.unshift({ text, time: Date.now() });
  state.log = state.log.slice(0, 20);
  saveState();
}

/* ---------- Streak ---------- */
function todayStr() { return new Date().toISOString().slice(0, 10); }
function touchStreak() {
  const today = todayStr();
  const last = state.streak.lastDate;
  state.streak.missed = false;
  if (last === today) return;
  if (last) {
    const diff = (new Date(today) - new Date(last)) / 86400000;
    if (diff === 1) state.streak.count += 1;
    else { state.streak.missed = state.streak.count > 1; state.streak.count = 1; }
  } else {
    state.streak.count = 1;
  }
  state.streak.lastDate = today;
  saveState();
}

/* ---------- Navigation ---------- */
let navStack = [];
let homeScreen = "home"; // "parent" when signed in as a parent
function showScreen(name, push = true) {
  if (name === "parent" && typeof canAccessParent === "function" && !canAccessParent()) {
    name = "welcome";
    push = false;
  }
  document.querySelectorAll(".screen").forEach((s) => s.classList.remove("active"));
  $("screen-" + name).classList.add("active");
  $("hud").classList.toggle("hidden", name === "welcome");
  $("hud-home").classList.toggle("on-home", name === homeScreen);
  if (push) navStack.push(name);
  window.scrollTo({ top: 0 });

  // per-screen refresh hooks
  if (name === "welcome" && typeof renderWelcomeAuth === "function") renderWelcomeAuth();
  if (name === "home") renderHome();
  if (name === "achievements") renderAchievements();
  if (name === "roadmap") renderAIRoadmap($("roadmap-steps"), true);
  if (name === "parent") renderParent();
  if (name === "game-math") startMathGame();
  if (name === "game-memory") startMemoryGame();
  if (name === "game-word") startWordGame();
  if (name === "quiz-pick") renderQuizSubjects();
  if (name === "lessons") renderLessons();
  if (name === "kido" && $("chat-log").children.length === 0) kidoSay(`Hi ${state.name || "friend"}! 👋 I'm Kido, your robot buddy! Ask me anything! 🤖✨`);
  if (typeof featureScreenHook === "function") featureScreenHook(name);
  if (typeof extrasScreenHook === "function") extrasScreenHook(name);
  if (typeof majorScreenHook === "function") majorScreenHook(name);
  if (typeof arcadeScreenHook === "function") arcadeScreenHook(name);
}
function goBack() {
  navStack.pop();
  const prev = navStack[navStack.length - 1] || homeScreen;
  showScreen(prev, false);
}
function goHome() {
  closeVideo();
  navStack = [];
  showScreen(homeScreen);
}

/* ---------- HUD ---------- */
function updateHUD() {
  $("hud-coins").textContent = state.coins;
  $("hud-streak").textContent = state.streak.count;
  $("hud-avatar").textContent = state.avatar;
  $("hud-name").textContent = state.name || "Explorer";
}

/* ---------- Confetti ---------- */
function confetti() {
  if (typeof playSfx === "function") playSfx("win");
  const layer = $("confetti-layer");
  const emojis = ["🎉", "⭐", "🪙", "🎈", "✨", "🏆"];
  for (let i = 0; i < 24; i++) {
    const el = document.createElement("span");
    el.className = "confetti";
    el.textContent = emojis[Math.floor(Math.random() * emojis.length)];
    el.style.left = Math.random() * 100 + "vw";
    el.style.animationDuration = 1.6 + Math.random() * 1.6 + "s";
    el.style.animationDelay = Math.random() * 0.4 + "s";
    layer.appendChild(el);
    setTimeout(() => el.remove(), 3600);
  }
}

/* ---------- Welcome ---------- */
function initWelcome() {
  if (typeof initLocalAuth === "function") {
    initLocalAuth();
  }
}

/* ---------- Home ---------- */
function renderHome() {
  $("home-greeting").textContent = `Hello, ${state.name}! ${state.avatar} Ready to play and learn?`;
  const note = $("streak-note");
  if (state.streak.missed) note.textContent = "😿 Oh no, you missed a day! Your streak restarted — let's build it back! 🔥";
  else if (state.streak.count >= 3) note.textContent = `🔥 Amazing! ${state.streak.count} days in a row! Keep it up!`;
  else note.textContent = `🔥 Day ${state.streak.count} of your learning streak!`;
  if (typeof renderDailyQuests === "function") renderDailyQuests();
}

/* ========================================================
   GAME 1: Math Pop
======================================================== */
let math = {};
function startMathGame() {
  math = { round: 0, score: 0, total: 10 };
  $("math-result").classList.add("hidden");
  $("math-restart").classList.add("hidden");
  $("math-options").classList.remove("hidden");
  $("math-question").classList.remove("hidden");
  nextMathQuestion();
}
function nextMathQuestion() {
  if (math.round >= math.total) return endMathGame();
  math.round++;
  const ops = ["+", "−", "×"];
  const op = ops[Math.floor(Math.random() * ops.length)];
  let a, b, ans;
  if (op === "+") { a = rnd(1, 20); b = rnd(1, 20); ans = a + b; }
  else if (op === "−") { a = rnd(5, 20); b = rnd(1, a); ans = a - b; }
  else { a = rnd(2, 9); b = rnd(2, 9); ans = a * b; }

  $("math-round").textContent = `Round ${math.round}/${math.total}`;
  $("math-score").textContent = `✅ ${math.score}`;
  $("math-question").textContent = `${a} ${op} ${b} = ?`;

  const opts = new Set([ans]);
  while (opts.size < 4) opts.add(Math.max(0, ans + rnd(-5, 5)));
  const arr = shuffle([...opts]);

  const box = $("math-options");
  box.innerHTML = "";
  arr.forEach((v) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = v;
    btn.onclick = () => {
      box.querySelectorAll("button").forEach((x) => (x.disabled = true));
      if (v === ans) { btn.classList.add("correct"); math.score++; }
      else {
        btn.classList.add("wrong");
        [...box.children].find((x) => +x.textContent === ans).classList.add("correct");
      }
      setTimeout(nextMathQuestion, 700);
    };
    box.appendChild(btn);
  });
}
function endMathGame() {
  const coins = math.score * 5;
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🧮 Played Math Pop — ${math.score}/${math.total} correct (+${coins} 🪙)`);
  $("math-options").classList.add("hidden");
  $("math-question").classList.add("hidden");
  const r = $("math-result");
  r.classList.remove("hidden");
  r.innerHTML = `${math.score >= 7 ? "🏆 Wow, Math Star!" : "💪 Great try!"}<br>You got <b>${math.score}/${math.total}</b> and earned <b>${coins} 🪙</b>!`;
  $("math-restart").classList.remove("hidden");
  if (math.score >= 7) confetti();
}

/* ========================================================
   GAME 2: Memory Match
======================================================== */
let mem = {};
let memPairs = 6; // difficulty: 6 easy, 8 medium, 10 hard
function startMemoryGame() {
  mem = { first: null, lock: false, moves: 0, pairs: 0, total: memPairs };
  $("memory-result").classList.add("hidden");
  $("memory-moves").textContent = "Moves: 0";
  $("memory-pairs").textContent = `Pairs: 0/${mem.total}`;
  const pool = (typeof MEMORY_POOL !== "undefined" ? MEMORY_POOL : MEMORY_EMOJIS).slice(0, memPairs);
  const cards = shuffle([...pool, ...pool]);
  const grid = $("memory-grid");
  grid.style.gridTemplateColumns = `repeat(${memPairs === 10 ? 5 : 4}, 1fr)`;
  grid.innerHTML = "";
  cards.forEach((emoji) => {
    const c = document.createElement("button");
    c.className = "mem-card";
    c.textContent = emoji;
    c.onclick = () => flipCard(c);
    grid.appendChild(c);
  });
}
function flipCard(c) {
  if (mem.lock || c.classList.contains("flipped") || c.classList.contains("matched")) return;
  c.classList.add("flipped");
  if (!mem.first) { mem.first = c; return; }
  mem.moves++;
  $("memory-moves").textContent = `Moves: ${mem.moves}`;
  const a = mem.first;
  mem.first = null;
  if (a.textContent === c.textContent) {
    a.classList.add("matched"); c.classList.add("matched");
    mem.pairs++;
    $("memory-pairs").textContent = `Pairs: ${mem.pairs}/${mem.total}`;
    if (mem.pairs === mem.total) endMemoryGame();
  } else {
    mem.lock = true;
    setTimeout(() => { a.classList.remove("flipped"); c.classList.remove("flipped"); mem.lock = false; }, 750);
  }
}
function endMemoryGame() {
  const coins = Math.max(10, mem.total * 7 - mem.moves);
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🃏 Finished Memory Match in ${mem.moves} moves (+${coins} 🪙)`);
  const r = $("memory-result");
  r.classList.remove("hidden");
  r.innerHTML = `🎉 You found all pairs in <b>${mem.moves} moves</b> and earned <b>${coins} 🪙</b>!`;
  confetti();
}

/* ========================================================
   GAME 3: Word Builder
======================================================== */
let word = {};
function startWordGame() {
  word = { idx: 0, score: 0, list: shuffle([...WORDS]) };
  $("word-result").classList.add("hidden");
  $("word-restart").classList.add("hidden");
  ["word-hint", "word-scramble", "word-input"].forEach((id) => $(id).classList.remove("hidden"));
  document.querySelector(".word-actions").classList.remove("hidden");
  $("word-feedback").textContent = "";
  $("word-input").value = "";
  showWord();
}
function showWord() {
  const w = word.list[word.idx];
  $("word-round").textContent = `Word ${word.idx + 1}/${word.list.length}`;
  $("word-score").textContent = `✅ ${word.score}`;
  $("word-hint").textContent = w.hint;
  let scr = w.word;
  while (scr === w.word) scr = shuffle(w.word.split("")).join("");
  $("word-scramble").textContent = scr;
  $("word-input").value = "";
  $("word-feedback").textContent = "";
  $("word-input").focus();
}
function checkWord() {
  const w = word.list[word.idx];
  const guess = $("word-input").value.trim().toUpperCase();
  if (!guess) return;
  if (guess === w.word) {
    word.score++;
    $("word-feedback").textContent = "🎉 Correct! " + w.hint + " = " + w.word;
    setTimeout(nextWord, 800);
  } else {
    $("word-feedback").textContent = "❌ Not quite — try again!";
  }
}
function nextWord() {
  word.idx++;
  if (word.idx >= word.list.length) return endWordGame();
  showWord();
}
function endWordGame() {
  const coins = word.score * 6;
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🔤 Played Word Builder — ${word.score}/${word.list.length} words (+${coins} 🪙)`);
  ["word-hint", "word-scramble", "word-input"].forEach((id) => $(id).classList.add("hidden"));
  document.querySelector(".word-actions").classList.add("hidden");
  $("word-feedback").textContent = "";
  const r = $("word-result");
  r.classList.remove("hidden");
  r.innerHTML = `${word.score >= 4 ? "🏆 Word Wizard!" : "💪 Nice try!"}<br>You built <b>${word.score}/${word.list.length}</b> words and earned <b>${coins} 🪙</b>!`;
  $("word-restart").classList.remove("hidden");
  if (word.score >= 4) confetti();
}

/* ========================================================
   LESSONS
======================================================== */
let lesson = {};
function renderLessons() {
  const grid = $("lesson-grid");
  grid.innerHTML = "";
  LESSONS.forEach((l) => {
    const done = state.lessonsDone.includes(l.id);
    const b = document.createElement("button");
    b.className = `menu-card ${l.color}`;
    b.innerHTML = `<span class="menu-emoji">${l.emoji}</span><b>${l.title}</b><small>${done ? "✅ Completed!" : "Tap to learn!"}</small>`;
    b.onclick = () => openLesson(l);
    grid.appendChild(b);
  });
}
function openLesson(l) {
  lesson = { data: l, slide: 0 };
  $("lesson-title").textContent = `${l.emoji} ${l.title}`;
  $("lesson-slide").classList.remove("hidden");
  $("lesson-nav").classList.remove("hidden");
  $("lesson-speak").classList.remove("hidden");
  $("lesson-quiz-wrap").classList.add("hidden");
  showScreen("lesson-view");
  renderSlide();
}
function renderSlide() {
  const l = lesson.data;
  $("lesson-slide").innerHTML = l.slides[lesson.slide];
  $("lesson-progress").textContent = `${lesson.slide + 1}/${l.slides.length}`;
  $("lesson-prev").style.visibility = lesson.slide === 0 ? "hidden" : "visible";
  $("lesson-next").textContent = lesson.slide === l.slides.length - 1 ? (l.quiz && l.quiz.length ? "Story Check 🧠" : "Finish 🎉") : "Next ➡️";
}
function lessonNext() {
  const l = lesson.data;
  if (lesson.slide < l.slides.length - 1) { lesson.slide++; renderSlide(); return; }
  if (l.quiz && l.quiz.length && typeof startLessonQuiz === "function") {
    startLessonQuiz(l);
    return;
  }
  // finish
  if (!state.lessonsDone.includes(l.id)) {
    state.lessonsDone.push(l.id);
    addCoins(15);
    logActivity(`📺 Completed lesson "${l.title}" (+15 🪙)`);
    confetti();
  }
  saveState();
  showScreen("lessons");
}

/* ========================================================
   QUIZZES
======================================================== */
let quiz = {};
function renderQuizSubjects() {
  const grid = $("quiz-subject-grid");
  grid.innerHTML = "";
  const list = [...SUBJECTS];
  if (state.customQuizzes && state.customQuizzes.length) {
    list.push({ key: "custom", name: "Parent's Quiz", emoji: "👨‍👩‍👧", color: "#d946ef" });
  }
  list.forEach((s, i) => {
    const taken = state.quizzes.filter((q) => q.subject === s.key).length;
    const b = document.createElement("button");
    b.className = `menu-card c${i + 1}`;
    b.innerHTML = `<span class="menu-emoji">${s.emoji}</span><b>${s.name}</b><small>${taken ? `Taken ${taken}× · Best: ${bestScore(s.key)}%` : "New! Start now!"}</small>`;
    b.onclick = () => startQuiz(s);
    grid.appendChild(b);
  });
}
function bestScore(key) {
  const scores = state.quizzes.filter((q) => q.subject === key).map((q) => Math.round((q.score / q.total) * 100));
  return scores.length ? Math.max(...scores) : 0;
}
function startQuiz(subject) {
  if (subject.key !== "custom" && typeof startAdaptiveQuiz === "function") {
    startAdaptiveQuiz(subject);
    return;
  }
  const bank = subject.key === "custom" ? (state.customQuizzes || []) : QUIZZES[subject.key];
  quiz = { subject, idx: 0, score: 0, qs: shuffle([...bank]) };
  if ($("quiz-level-pill")) $("quiz-level-pill").textContent = "👨‍👩‍👧 Custom";
  if ($("quiz-adapt-note")) $("quiz-adapt-note").textContent = "";
  $("quiz-title").textContent = `${subject.emoji} ${subject.name} Quiz`;
  $("quiz-result").classList.add("hidden");
  $("quiz-end-actions").classList.add("hidden");
  $("quiz-question").classList.remove("hidden");
  $("quiz-options").classList.remove("hidden");
  showScreen("quiz-play");
  renderQuizQuestion();
}
function renderQuizQuestion() {
  const q = quiz.qs[quiz.idx];
  $("quiz-progress").textContent = `Q ${quiz.idx + 1}/${quiz.qs.length}`;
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
      if (i === q.a) { btn.classList.add("correct"); quiz.score++; }
      else { btn.classList.add("wrong"); box.children[q.a].classList.add("correct"); }
      setTimeout(() => {
        quiz.idx++;
        quiz.idx >= quiz.qs.length ? endQuiz() : renderQuizQuestion();
      }, 800);
    };
    box.appendChild(btn);
  });
}
function endQuiz() {
  const total = quiz.qs.length;
  const pct = Math.round((quiz.score / total) * 100);
  const coins = quiz.score * 10;
  state.quizzes.push({ subject: quiz.subject.key, score: quiz.score, total, date: Date.now() });
  addCoins(coins);
  logActivity(`📝 ${quiz.subject.name} quiz — ${quiz.score}/${total} (${pct}%) (+${coins} 🪙)`);

  $("quiz-question").classList.add("hidden");
  $("quiz-options").classList.add("hidden");
  const r = $("quiz-result");
  r.classList.remove("hidden");
  const mood = pct >= 80 ? "🏆 Superstar!" : pct >= 50 ? "🌟 Well done!" : "💪 Keep practicing!";
  r.innerHTML = `${mood}<br>You scored <b>${quiz.score}/${total}</b> (${pct}%)<br>and earned <b>${coins} 🪙</b>!`;
  $("quiz-end-actions").classList.remove("hidden");
  if (pct >= 60) confetti();
}

/* ========================================================
   ACHIEVEMENTS
======================================================== */
function subjectStats() {
  return SUBJECTS.map((s) => {
    const qs = state.quizzes.filter((q) => q.subject === s.key);
    const avg = qs.length ? Math.round(qs.reduce((t, q) => t + (q.score / q.total) * 100, 0) / qs.length) : null;
    return { ...s, taken: qs.length, avg };
  });
}
function overallStats() {
  const qs = state.quizzes;
  const avg = qs.length ? Math.round(qs.reduce((t, q) => t + (q.score / q.total) * 100, 0) / qs.length) : null;
  return { total: qs.length, avg };
}
function rankOf(avg, total) {
  if (total === 0) return { emoji: "🐣", title: "New Explorer" };
  if (avg >= 80 && total >= 6) return { emoji: "🦸", title: "Super Genius" };
  if (avg >= 70) return { emoji: "⭐", title: "Smart Achiever" };
  if (avg >= 50) return { emoji: "🚀", title: "Rising Star" };
  return { emoji: "🌱", title: "Brave Beginner" };
}
function renderAchievements() {
  const o = overallStats();
  const rank = rankOf(o.avg ?? 0, o.total);
  $("rank-card").innerHTML = `
    <span class="rank-emoji">${rank.emoji}</span>
    <b>${rank.title}</b> — ${state.name} ${state.avatar}<br>
    📝 ${o.total} quizzes · 📊 ${o.avg === null ? "–" : o.avg + "%"} average · 🪙 ${state.coins} coins · 🔥 ${state.streak.count}-day streak`;

  const grid = $("badge-grid");
  grid.innerHTML = "";
  subjectStats().forEach((s) => {
    const unlocked = s.taken > 0;
    const level = !unlocked ? "Locked" : s.avg >= 75 ? `${s.name} Achiever 🥇` : s.avg >= 50 ? `${s.name} Explorer 🥈` : `${s.name} Beginner 🥉`;
    const d = document.createElement("div");
    d.className = "badge-card" + (unlocked ? "" : " locked");
    d.innerHTML = `<span class="badge-emoji">${unlocked ? s.emoji : "🔒"}</span><b>${level}</b>
      <small>${unlocked ? `${s.taken} quizzes · avg ${s.avg}%` : `Take a ${s.name} quiz to unlock!`}</small>`;
    grid.appendChild(d);
  });
}

/* ========================================================
   ROADMAP (rule-based "AI")
======================================================== */
function renderRoadmap(container, kidVoice) {
  container.innerHTML = "";
  const stats = subjectStats().filter((s) => s.avg !== null);
  if (stats.length === 0) {
    container.innerHTML = `<div class="road-step"><span class="step-emoji">🤖</span>
      <div><b>Step 1: Take your first quiz!</b>
      <small>${kidVoice ? "I need to see your superpowers first! Take any quiz and I'll build your path! 🚀" : "Once your child takes quizzes, an adaptive learning path appears here."}</small></div></div>`;
    return;
  }
  stats.sort((a, b) => a.avg - b.avg);
  stats.forEach((s, i) => {
    const cls = s.avg >= 75 ? "good" : s.avg >= 50 ? "ok" : "weak";
    const advice =
      s.avg >= 75 ? (kidVoice ? `You're a ${s.name} star! ⭐ Try to keep your streak and help friends!` : `Strong subject (${s.avg}%). Maintain with weekly practice.`)
      : s.avg >= 50 ? (kidVoice ? `Good job! 🌟 A few more ${s.name} quizzes and you'll be a champion!` : `On track (${s.avg}%). Encourage 2–3 quizzes per week.`)
      : (kidVoice ? `Let's power up ${s.name}! 💪 Watch a lesson first, then retry the quiz!` : `Needs practice (${s.avg}%). Recommend lessons before re-attempting quizzes.`);
    const step = document.createElement("div");
    step.className = `road-step ${cls}`;
    step.innerHTML = `<span class="step-emoji">${s.emoji}</span>
      <div><b>Step ${i + 1}: ${s.name} — ${s.avg}%</b><small>${advice}</small></div>`;
    container.appendChild(step);
  });
  const untried = subjectStats().filter((s) => s.avg === null);
  untried.forEach((s, i) => {
    const step = document.createElement("div");
    step.className = "road-step";
    step.innerHTML = `<span class="step-emoji">${s.emoji}</span>
      <div><b>Bonus: Try ${s.name}!</b><small>${kidVoice ? "A brand new adventure awaits! 🗺️" : "Not attempted yet — suggest a first quiz."}</small></div>`;
    container.appendChild(step);
  });
}

/* ========================================================
   ROADMAP CHARTS (hand-built SVG, works offline)
======================================================== */
const CHART_INK = { primary: "#3d3a5c", muted: "#8a86ab", grid: "#ece9f8", axis: "#c9c4e6" };

function subjectSeries() {
  return SUBJECTS.map((s) => {
    const scores = state.quizzes.filter((q) => q.subject === s.key).map((q) => Math.round((q.score / q.total) * 100));
    const avg = scores.length ? Math.round(scores.reduce((a, b) => a + b, 0) / scores.length) : null;
    return { ...s, scores, avg, best: scores.length ? Math.max(...scores) : null, last: scores.length ? scores[scores.length - 1] : null };
  });
}
function trendOf(scores) {
  if (scores.length < 2) return { icon: "➖", label: "Need 2+ quizzes" };
  const diff = scores[scores.length - 1] - scores[0];
  if (diff >= 10) return { icon: "📈", label: `Improving (+${diff})` };
  if (diff <= -10) return { icon: "📉", label: `Dropping (${diff})` };
  return { icon: "➡️", label: "Steady" };
}

function chartTooltip(card) {
  const tip = document.createElement("div");
  tip.className = "chart-tip hidden";
  card.appendChild(tip);
  return {
    show(html, evt) {
      tip.innerHTML = html;
      tip.classList.remove("hidden");
      const box = card.getBoundingClientRect();
      const r = evt.target.getBoundingClientRect();
      const x = (evt.clientX ?? r.left + r.width / 2) - box.left;
      const y = (evt.clientY ?? r.top) - box.top;
      tip.style.left = Math.min(Math.max(x + 12, 8), box.width - tip.offsetWidth - 8) + "px";
      tip.style.top = Math.max(y - tip.offsetHeight - 12, 8) + "px";
    },
    hide() { tip.classList.add("hidden"); },
  };
}

function barChartCard(series) {
  const card = document.createElement("div");
  card.className = "chart-card";
  card.innerHTML = `<h4>📊 Average score by subject</h4><p class="chart-sub">Lines mark 50% (needs work below) and 70% (strong above)</p>`;
  const W = 600, rowH = 44, top = 24, left = 120, right = 60, plotW = W - left - right;
  const H = top + series.length * rowH + 28;
  const x = (v) => left + (v / 100) * plotW;
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Average score by subject">`;
  [0, 25, 50, 75, 100].forEach((t) => {
    const isRef = t === 50;
    svg += `<line x1="${x(t)}" x2="${x(t)}" y1="${top - 6}" y2="${H - 26}" stroke="${isRef ? CHART_INK.axis : CHART_INK.grid}" stroke-width="1"/>
      <text x="${x(t)}" y="${H - 8}" text-anchor="middle" class="tick">${t}%</text>`;
  });
  svg += `<line x1="${x(70)}" x2="${x(70)}" y1="${top - 6}" y2="${H - 26}" stroke="${CHART_INK.axis}" stroke-width="1"/>
    <text x="${x(50)}" y="${top - 10}" text-anchor="middle" class="tick">50</text>
    <text x="${x(70)}" y="${top - 10}" text-anchor="middle" class="tick">70</text>`;
  series.forEach((s, i) => {
    const cy = top + i * rowH + rowH / 2;
    svg += `<text x="${left - 12}" y="${cy + 5}" text-anchor="end" class="row-label">${s.emoji} ${s.name}</text>`;
    if (s.avg === null) {
      svg += `<text x="${left + 6}" y="${cy + 5}" class="tick">🆕 Not tried yet</text>`;
    } else {
      const w = Math.max(x(s.avg) - left, 4), h = 20, y0 = cy - h / 2, r = 4;
      svg += `<path d="M${left},${y0} h${w - r} a${r},${r} 0 0 1 ${r},${r} v${h - 2 * r} a${r},${r} 0 0 1 -${r},${r} h-${w - r} z" fill="${s.color}"/>
        <text x="${left + w + 8}" y="${cy + 5}" class="value">${s.avg}%</text>`;
    }
    svg += `<rect class="hit" data-i="${i}" x="0" y="${cy - rowH / 2}" width="${W}" height="${rowH}" fill="transparent" tabindex="0"/>`;
  });
  svg += `</svg>`;
  card.insertAdjacentHTML("beforeend", svg);

  const tip = chartTooltip(card);
  card.querySelectorAll(".hit").forEach((el) => {
    const s = series[+el.dataset.i];
    const html = s.avg === null
      ? `<b>${s.emoji} ${s.name}</b><br>Not tried yet`
      : `<b>${s.emoji} ${s.name}</b><br>Average: ${s.avg}%<br>Best: ${s.best}%<br>Quizzes: ${s.scores.length}<br>${trendOf(s.scores).icon} ${trendOf(s.scores).label}`;
    el.addEventListener("mousemove", (e) => tip.show(html, e));
    el.addEventListener("focus", (e) => tip.show(html, e));
    el.addEventListener("mouseleave", tip.hide);
    el.addEventListener("blur", tip.hide);
  });
  return card;
}

function trendChartCard(series) {
  const card = document.createElement("div");
  card.className = "chart-card";
  card.innerHTML = `<h4>📈 Scores quiz by quiz</h4><p class="chart-sub">Each line is one subject — is it going up?</p>`;
  const tried = series.filter((s) => s.scores.length);
  const maxN = Math.max(0, ...tried.map((s) => s.scores.length));
  if (maxN < 2) {
    card.insertAdjacentHTML("beforeend", `<p class="empty-note">📝 Take the same subject's quiz 2+ times to see your progress line!</p>`);
    return card;
  }

  card.insertAdjacentHTML("beforeend", `<div class="chart-legend">${tried
    .map((s) => `<span><i style="background:${s.color}"></i>${s.emoji} ${s.name}</span>`).join("")}</div>`);

  const W = 600, H = 260, L = 44, R = 96, T = 14, B = 36;
  const pw = W - L - R, ph = H - T - B;
  const x = (i) => L + (i / (maxN - 1)) * pw;
  const y = (v) => T + (1 - v / 100) * ph;
  let svg = `<svg viewBox="0 0 ${W} ${H}" class="chart-svg" role="img" aria-label="Quiz scores over attempts per subject">`;
  [0, 25, 50, 75, 100].forEach((t) => {
    svg += `<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="${t === 0 ? CHART_INK.axis : CHART_INK.grid}" stroke-width="1"/>
      <text x="${L - 8}" y="${y(t) + 4}" text-anchor="end" class="tick">${t}%</text>`;
  });
  for (let i = 0; i < maxN; i++) {
    svg += `<text x="${x(i)}" y="${H - 12}" text-anchor="middle" class="tick">#${i + 1}</text>`;
  }
  svg += `<line class="crosshair hidden" x1="0" x2="0" y1="${T}" y2="${T + ph}" stroke="${CHART_INK.axis}" stroke-width="1"/>`;

  tried.forEach((s) => {
    const pts = s.scores.map((v, i) => `${x(i)},${y(v)}`).join(" ");
    if (s.scores.length > 1) {
      svg += `<polyline points="${pts}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>`;
    }
    const li = s.scores.length - 1;
    svg += `<circle cx="${x(li)}" cy="${y(s.scores[li])}" r="5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`;
  });

  // end labels only for series reaching the last attempt, skipping ones that would collide
  let lastY = -Infinity;
  tried
    .filter((s) => s.scores.length === maxN)
    .map((s) => ({ s, yy: y(s.scores[maxN - 1]) }))
    .sort((a, b) => a.yy - b.yy)
    .forEach(({ s, yy }) => {
      if (yy - lastY < 16) return;
      lastY = yy;
      svg += `<text x="${W - R + 10}" y="${yy + 4}" class="value">${s.name} ${s.scores[maxN - 1]}%</text>`;
    });

  const colW = pw / (maxN - 1);
  for (let i = 0; i < maxN; i++) {
    svg += `<rect class="hit" data-i="${i}" x="${x(i) - colW / 2}" y="${T}" width="${colW}" height="${ph}" fill="transparent" tabindex="0"/>`;
  }
  svg += `</svg>`;
  card.insertAdjacentHTML("beforeend", svg);

  const tip = chartTooltip(card);
  const cross = card.querySelector(".crosshair");
  card.querySelectorAll(".hit").forEach((el) => {
    const i = +el.dataset.i;
    const rows = tried
      .filter((s) => s.scores[i] !== undefined)
      .map((s) => `<span class="tip-row"><i style="background:${s.color}"></i>${s.name}: <b>${s.scores[i]}%</b></span>`)
      .join("");
    const html = `<b>Quiz attempt #${i + 1}</b>${rows}`;
    const on = (e) => {
      cross.setAttribute("x1", x(i)); cross.setAttribute("x2", x(i));
      cross.classList.remove("hidden");
      tip.show(html, e);
    };
    const off = () => { cross.classList.add("hidden"); tip.hide(); };
    el.addEventListener("mousemove", on);
    el.addEventListener("focus", on);
    el.addEventListener("mouseleave", off);
    el.addEventListener("blur", off);
  });
  return card;
}

function scoreTable(series) {
  const d = document.createElement("details");
  d.className = "chart-table";
  d.innerHTML = `<summary>📋 See all scores as a table</summary>
    <table>
      <thead><tr><th>Subject</th><th>Quizzes</th><th>Average</th><th>Best</th><th>Latest</th><th>Trend</th><th>All scores</th></tr></thead>
      <tbody>${series.map((s) => `<tr>
        <td>${s.emoji} ${s.name}</td><td>${s.scores.length}</td>
        <td>${s.avg ?? "–"}${s.avg === null ? "" : "%"}</td>
        <td>${s.best ?? "–"}${s.best === null ? "" : "%"}</td>
        <td>${s.last ?? "–"}${s.last === null ? "" : "%"}</td>
        <td>${trendOf(s.scores).icon} ${trendOf(s.scores).label}</td>
        <td>${s.scores.length ? s.scores.map((v) => v + "%").join(" → ") : "–"}</td></tr>`).join("")}
      </tbody>
    </table>`;
  return d;
}

function buildRoadmapCharts() {
  const series = subjectSeries();
  const wrap = document.createElement("div");
  wrap.className = "roadmap-charts";
  const o = overallStats();
  const tried = series.filter((s) => s.avg !== null);
  const best = [...tried].sort((a, b) => b.avg - a.avg)[0];
  wrap.innerHTML = `<div class="stat-row mini">
      <div class="stat-card s1"><small>Overall average</small><b>${o.avg}%</b></div>
      <div class="stat-card s2"><small>Quizzes taken</small><b>${o.total}</b></div>
      <div class="stat-card s3"><small>Best subject</small><b>${best.emoji} ${best.name}</b></div>
      <div class="stat-card s4"><small>Subjects tried</small><b>${tried.length} / ${series.length}</b></div>
    </div>`;
  wrap.appendChild(barChartCard(series));
  wrap.appendChild(trendChartCard(series));
  wrap.appendChild(scoreTable(series));
  return wrap;
}

/* ========================================================
   AI ROADMAP (Groq analyzes all quiz scores)
======================================================== */
let roadmapCache = null; // { key, plan }

function roadmapKey() {
  return state.quizzes.map((q) => `${q.subject}:${q.score}/${q.total}`).join(",");
}
function subjectByName(name) {
  const n = String(name || "").toLowerCase();
  return SUBJECTS.find((s) => s.name.toLowerCase() === n || s.key === n) || { emoji: "📘", name };
}

async function fetchAIRoadmap(force) {
  const key = roadmapKey();
  if (!force && roadmapCache && roadmapCache.key === key) {
    console.log("[Roadmap] using cached AI plan");
    return roadmapCache.plan;
  }
  const payload = {
    name: state.name,
    subjects: SUBJECTS.map((s) => ({
      name: s.name,
      scores: state.quizzes.filter((q) => q.subject === s.key).map((q) => Math.round((q.score / q.total) * 100)),
    })),
  };
  console.groupCollapsed("[Roadmap] 🗺️ requesting AI analysis");
  console.log("POST", API_BASE + "/api/roadmap", payload);
  try {
    const res = await fetch(API_BASE + "/api/roadmap", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    const raw = await res.text();
    console.log(`HTTP ${res.status}`, raw);
    const data = JSON.parse(raw);
    if (!res.ok || !data.roadmap) throw new Error(data.error || "no roadmap in response");
    roadmapCache = { key, plan: data.roadmap };
    return data.roadmap;
  } finally {
    console.groupEnd();
  }
}

async function renderAIRoadmap(target, kidVoice, force = false) {
  if (state.quizzes.length === 0) return renderRoadmap(target, kidVoice);

  target.innerHTML = "";
  target.appendChild(buildRoadmapCharts());
  const container = document.createElement("div");
  container.className = "roadmap-plan";
  target.appendChild(container);

  container.innerHTML = `<div class="road-step"><span class="step-emoji">🤖</span>
    <div><b>Kido is studying ${kidVoice ? "your" : "the"} quiz scores...</b><small>💭 Building a personal learning path</small></div></div>`;

  let plan;
  try {
    plan = await fetchAIRoadmap(force);
  } catch (e) {
    console.error("❌ [Roadmap] AI failed → showing basic roadmap. reason:", e.message);
    renderRoadmap(container, kidVoice);
    const note = document.createElement("p");
    note.className = "empty-note";
    note.textContent = `📡 Basic road map shown (AI unavailable: ${e.message})`;
    container.appendChild(note);
    return;
  }

  const chipList = (arr) => (arr && arr.length ? arr.map((n) => `${subjectByName(n).emoji} ${escapeHtml(n)}`).join(", ") : "–");
  const focus = subjectByName(plan.focus_subject);
  container.innerHTML = `
    <div class="road-summary">
      <p>🤖 ${escapeHtml(kidVoice ? plan.summary || "" : plan.parent_tip || plan.summary || "")}</p>
      <div class="road-tags">
        <span class="road-tag good">💪 Strong: ${chipList(plan.strong_subjects)}</span>
        <span class="road-tag weak">🎯 Needs work: ${chipList(plan.weak_subjects)}</span>
      </div>
      <div class="road-focus">🔥 <b>Work hardest on: ${focus.emoji} ${escapeHtml(plan.focus_subject || "–")}</b><br><small>${escapeHtml(plan.focus_reason || "")}</small></div>
    </div>`;

  const levelClass = { strong: "good", average: "ok", weak: "weak", not_started: "" };
  const levelLabel = { strong: "⭐ Strong", average: "🌟 Average", weak: "💪 Needs practice", not_started: "🆕 Not started" };
  (plan.steps || []).forEach((st, i) => {
    const s = subjectByName(st.subject);
    const div = document.createElement("div");
    div.className = `road-step ${levelClass[st.level] ?? ""}`;
    div.innerHTML = `<span class="step-emoji">${s.emoji}</span>
      <div><b>Step ${i + 1}: ${escapeHtml(st.subject || "")} · ${levelLabel[st.level] || escapeHtml(st.level || "")}</b>
      <small>${escapeHtml(st.advice || "")}</small>
      <small class="road-action">👉 ${escapeHtml(st.action || "")}</small></div>`;
    container.appendChild(div);
  });

  const again = document.createElement("button");
  again.className = "btn btn-ghost road-refresh";
  again.textContent = "🔄 Ask Kido to re-analyze";
  again.onclick = () => renderAIRoadmap(target, kidVoice, true);
  container.appendChild(again);
}

/* ========================================================
   KIDO CHATBOT
======================================================== */
function kidoSay(html) {
  const log = $("chat-log");
  const m = document.createElement("div");
  m.className = "msg bot";
  m.innerHTML = "🤖 " + html;
  const sp = document.createElement("button");
  sp.className = "msg-speak";
  sp.type = "button";
  sp.title = "Read aloud";
  sp.textContent = "🔊";
  sp.onclick = () => { if (typeof speakText === "function") speakText(m.textContent.replace("🔊", "")); };
  m.appendChild(sp);
  log.appendChild(m);
  log.scrollTop = log.scrollHeight;
}
function userSay(text) {
  const log = $("chat-log");
  const m = document.createElement("div");
  m.className = "msg me";
  m.textContent = text;
  log.appendChild(m);
  log.scrollTop = log.scrollHeight;
}
function scoresReply() {
  const o = overallStats();
  if (o.total === 0) return "You haven't taken any quizzes yet! 📝 Take one and I'll track your scores! 🚀";
  const best = subjectStats().filter((s) => s.avg !== null).sort((a, b) => b.avg - a.avg)[0];
  return `📊 You've taken <b>${o.total} quizzes</b> with an average of <b>${o.avg}%</b>! Your superpower subject is <b>${best.name} ${best.emoji}</b> (${best.avg}%)! Keep going! 🏆`;
}
function kidoReply(text) {
  const t = text.toLowerCase();
  for (const rule of KIDO_REPLIES) {
    if (rule.keys.some((k) => t.includes(k))) {
      let reply = rule.replies[Math.floor(Math.random() * rule.replies.length)];
      if (reply === "__SCORES__") reply = scoresReply();
      return reply;
    }
  }
  return KIDO_FALLBACKS[Math.floor(Math.random() * KIDO_FALLBACKS.length)];
}
function scoreContext() {
  const o = overallStats();
  const parts = subjectStats()
    .filter((s) => s.avg !== null)
    .map((s) => `${s.name}: ${s.avg}% avg over ${s.taken} quizzes`);
  return `Name: ${state.name || "unknown"}. Coins: ${state.coins}. Streak: ${state.streak.count} days. ` +
    (o.total ? `Total quizzes: ${o.total}, overall average ${o.avg}%. ${parts.join("; ")}.` : "No quizzes taken yet.");
}
function escapeHtml(s) {
  const d = document.createElement("div");
  d.textContent = s;
  return d.innerHTML;
}
function showTyping() {
  const log = $("chat-log");
  const m = document.createElement("div");
  m.className = "msg bot";
  m.innerHTML = "🤖 💭 Kido is thinking...";
  log.appendChild(m);
  log.scrollTop = log.scrollHeight;
  return m;
}

/* ---------- Videos (played in-site via embed, never redirect) ---------- */
function videoGrid(videos) {
  const grid = document.createElement("div");
  grid.className = "video-grid";
  videos.forEach((v) => {
    const card = document.createElement("button");
    card.className = "video-card";
    card.innerHTML = `<div class="thumb"><img alt="" loading="lazy"><span class="play">▶️</span></div>
      <div class="vinfo"><b></b><small></small></div>`;
    card.querySelector("img").src = v.thumb;
    card.querySelector("b").innerHTML = v.title; // YouTube titles come HTML-escaped
    card.querySelector("small").textContent = "📺 " + v.channel;
    card.onclick = () => playVideo(v);
    grid.appendChild(card);
  });
  return grid;
}
function playVideo(v) {
  const t = document.createElement("div");
  t.innerHTML = v.title;
  $("video-modal-title").textContent = "🎬 " + t.textContent;
  $("video-frame").src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(v.id)}?autoplay=1&rel=0&modestbranding=1`;
  $("video-modal").classList.remove("hidden");
  logActivity(`🎬 Watched video "${t.textContent}"`);
}
function closeVideo() {
  $("video-frame").src = "";
  $("video-modal").classList.add("hidden");
}
async function searchVideos(q) {
  q = q.trim();
  if (!q) return;
  const grid = $("video-grid");
  grid.innerHTML = `<p class="empty-note">🔍 Finding fun videos about "${escapeHtml(q)}"...</p>`;
  try {
    const res = await fetch(`${API_BASE}/api/videos?q=${encodeURIComponent(q)}`);
    if (!res.ok) throw new Error("backend " + res.status);
    const { videos } = await res.json();
    grid.innerHTML = "";
    if (!videos.length) { grid.innerHTML = `<p class="empty-note">😕 No videos found — try another topic!</p>`; return; }
    grid.replaceWith(Object.assign(videoGrid(videos), { id: "video-grid" }));
  } catch (e) {
    grid.innerHTML = `<p class="empty-note">📡 Videos need the backend running (python3 backend/server.py).</p>`;
  }
}

let chatHistory = [];
async function sendChat(text) {
  const msg = (text ?? $("chat-input").value).trim();
  if (!msg) return;
  userSay(msg);
  $("chat-input").value = "";
  const typing = showTyping();
  const url = API_BASE + "/api/chat";
  const payload = {
    message: msg,
    context: scoreContext(),
    history: chatHistory,
    mode: typeof kidoMode === "string" ? kidoMode : "chat",
  };
  console.groupCollapsed(`[Kido] 💬 "${msg}"`);
  console.log("1. POST", url);
  console.log("   payload:", payload);
  const t0 = performance.now();
  try {
    let res;
    try {
      res = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
    } catch (netErr) {
      throw new Error(`NETWORK: could not reach ${url} — is backend/server.py running? (${netErr.message})`);
    }
    console.log(`2. HTTP ${res.status} ${res.statusText} in ${Math.round(performance.now() - t0)} ms`);

    const raw = await res.text();
    console.log("3. raw body:", raw);

    let data;
    try { data = JSON.parse(raw); }
    catch (parseErr) { throw new Error(`BAD JSON from backend: ${parseErr.message}`); }
    console.log("4. parsed:", data);

    if (!res.ok) throw new Error(`BACKEND ERROR ${res.status}: ${data.error || raw}`);
    if (!data.reply) throw new Error(`EMPTY REPLY from model. debug: ${JSON.stringify(data.debug || {})}`);

    typing.remove();
    kidoSay(escapeHtml(data.reply));
    console.log(`5. ✅ shown reply (${data.videos?.length || 0} videos)`);
    if (data.videos && data.videos.length) {
      const log = $("chat-log");
      const m = document.createElement("div");
      m.className = "msg bot has-videos";
      m.textContent = "🎬 Tap a video to watch it right here!";
      m.appendChild(videoGrid(data.videos));
      log.appendChild(m);
      log.scrollTop = log.scrollHeight;
    }
    chatHistory.push({ role: "user", content: msg }, { role: "assistant", content: data.reply });
    chatHistory = chatHistory.slice(-8);
  } catch (e) {
    console.error("❌ [Kido] AI failed → using offline fallback.\n   reason:", e.message, "\n   stack:", e.stack);
    typing.remove();
    const offlineText = (typeof kidoMode === "string" && kidoMode === "hint" && typeof kidoHintReply === "function")
      ? kidoHintReply(msg)
      : kidoReply(msg);
    kidoSay(offlineText + `<br><small>📡 Offline mode — ${escapeHtml(e.message)}</small>`);
  } finally {
    console.groupEnd();
  }
}

/* ========================================================
   PARENT DASHBOARD
======================================================== */
function renderParent() {
  $("parent-sub").textContent = `${state.name || "Your child"}'s learning progress ${state.avatar}`;
  const o = overallStats();
  const stats = subjectStats().filter((s) => s.avg !== null);
  const strongest = stats.length ? [...stats].sort((a, b) => b.avg - a.avg)[0] : null;
  const weakest = stats.length ? [...stats].sort((a, b) => a.avg - b.avg)[0] : null;

  $("parent-stats").innerHTML = `
    <div class="stat-card s1"><span class="stat-emoji">📈</span><b>${o.avg === null ? "–" : o.avg + "%"}</b><small>Overall Average</small></div>
    <div class="stat-card s2"><span class="stat-emoji">📝</span><b>${o.total}</b><small>Total Quizzes</small></div>
    <div class="stat-card s3"><span class="stat-emoji">💪</span><b>${strongest ? strongest.emoji + " " + strongest.name : "–"}</b><small>Strongest Subject</small></div>
    <div class="stat-card s4"><span class="stat-emoji">🎯</span><b>${weakest ? weakest.emoji + " " + weakest.name : "–"}</b><small>Needs Practice</small></div>`;

  const rings = $("ring-grid");
  rings.innerHTML = "";
  subjectStats().forEach((s) => {
    const pct = s.avg ?? 0;
    const d = document.createElement("div");
    d.className = "ring-card";
    d.innerHTML = `
      <div>${s.emoji} <b>${s.name}</b></div>
      <div class="ring" style="background: conic-gradient(${s.color} ${pct}%, #ece9f8 0)">
        <div class="ring-inner">${s.avg === null ? "–" : pct + "%"}</div>
      </div>
      <small>${s.taken} quiz${s.taken === 1 ? "" : "zes"} taken</small>`;
    rings.appendChild(d);
  });

  renderAIRoadmap($("parent-roadmap"), false);

  const list = $("activity-list");
  list.innerHTML = "";
  if (state.log.length === 0) {
    list.innerHTML = `<li><span class="empty-note">No activity yet — hand the device to your child! 🧒</span></li>`;
  } else {
    state.log.forEach((item) => {
      const li = document.createElement("li");
      const d = new Date(item.time);
      li.innerHTML = `<span>${item.text}</span><time>${d.toLocaleDateString()} ${d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</time>`;
      list.appendChild(li);
    });
  }
  if (typeof renderParentExtras === "function") renderParentExtras();
}

/* ---------- utils ---------- */
function rnd(min, max) { return Math.floor(Math.random() * (max - min + 1)) + min; }
function shuffle(arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/* ---------- wire up ---------- */
document.addEventListener("DOMContentLoaded", () => {
  initWelcome();
  updateHUD();

  // generic navigation buttons
  document.querySelectorAll("[data-go]").forEach((b) => b.addEventListener("click", () => showScreen(b.dataset.go)));
  $("hud-back").onclick = goBack;
  $("hud-home").onclick = goHome;
  $("hud-logout").onclick = () => {
    if (typeof logoutLocalSession === "function") logoutLocalSession();
    navStack = [];
    $("chat-log").innerHTML = "";
    roadmapCache = null;
    showScreen("welcome", false);
  };

  // games
  $("math-restart").onclick = startMathGame;
  $("memory-restart").onclick = startMemoryGame;
  $("word-restart").onclick = startWordGame;
  $("word-check").onclick = checkWord;
  $("word-skip").onclick = nextWord;
  $("word-input").addEventListener("keydown", (e) => { if (e.key === "Enter") checkWord(); });

  // lesson nav
  $("lesson-next").onclick = lessonNext;
  $("lesson-prev").onclick = () => { if (lesson.slide > 0) { lesson.slide--; renderSlide(); } };

  // quiz
  $("quiz-again").onclick = () => startQuiz(quiz.subject);

  // chat
  $("chat-send").onclick = () => sendChat();
  $("chat-input").addEventListener("keydown", (e) => { if (e.key === "Enter") sendChat(); });
  document.querySelectorAll("[data-chat]").forEach((c) => c.addEventListener("click", () => sendChat(c.dataset.chat)));

  // videos
  $("video-search-btn").onclick = () => searchVideos($("video-search").value);
  $("video-search").addEventListener("keydown", (e) => { if (e.key === "Enter") searchVideos($("video-search").value); });
  document.querySelectorAll("[data-vq]").forEach((c) => c.addEventListener("click", () => searchVideos(c.dataset.vq)));
  $("video-close").onclick = closeVideo;
  $("video-modal").addEventListener("click", (e) => { if (e.target.id === "video-modal") closeVideo(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeVideo(); });
});
