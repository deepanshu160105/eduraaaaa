/* ========= Edura Kids — Shop & Pet, Sound & Voice, Quests, Lab, Custom Quiz & Certificates ========= */

/* ---------- state defaults ---------- */
state.sfx = state.sfx !== false;
state.customQuizzes = state.customQuizzes || [];
state.shop = Object.assign(
  { owned: ["default"], theme: "default", pet: null, petXp: 0, petHappy: 80, lastPlay: 0 },
  state.shop || {}
);

function ensureTodayQuests() {
  const today = todayStr();
  if (!state.quests || state.quests.date !== today) {
    state.quests = {
      date: today,
      baseGames: state.gamePlays || 0,
      baseQuizzes: (state.quizzes || []).length,
      baseCreative: (state.lessonsDone || []).length + (state.drawings || []).length,
      claimed: [],
    };
    localStorage.setItem("edura_state", JSON.stringify(state));
  }
  return state.quests;
}
function onStateSaved() {
  ensureTodayQuests();
}

/* ========================================================
   FEATURE 3: Sound Effects (Web Audio) & Read-Aloud Voice
======================================================== */
let sfxCtx = null;
function playSfx(type) {
  if (!state.sfx) return;
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    if (!sfxCtx) sfxCtx = new AudioCtx();
    if (sfxCtx.state === "suspended") sfxCtx.resume();
    const now = sfxCtx.currentTime;
    const tone = (freq, dur, delay = 0, wave = "triangle", vol = 0.1) => {
      const osc = sfxCtx.createOscillator();
      const gain = sfxCtx.createGain();
      osc.type = wave;
      osc.frequency.setValueAtTime(freq, now + delay);
      gain.gain.setValueAtTime(vol, now + delay);
      gain.gain.exponentialRampToValueAtTime(0.001, now + delay + dur);
      osc.connect(gain);
      gain.connect(sfxCtx.destination);
      osc.start(now + delay);
      osc.stop(now + delay + dur + 0.02);
    };
    if (type === "click") tone(520, 0.06, 0, "sine", 0.05);
    else if (type === "coin") { tone(987.77, 0.08, 0, "sine", 0.09); tone(1318.5, 0.16, 0.07, "sine", 0.09); }
    else if (type === "correct") { tone(523.25, 0.1, 0); tone(659.25, 0.14, 0.08); }
    else if (type === "wrong") { tone(240, 0.14, 0, "sawtooth", 0.06); tone(185, 0.18, 0.1, "sawtooth", 0.06); }
    else if (type === "win") { tone(523.25, 0.11, 0); tone(659.25, 0.11, 0.09); tone(783.99, 0.12, 0.18); tone(1046.5, 0.25, 0.27); }
  } catch (e) { /* audio optional */ }
}

function speakText(text) {
  try {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const clean = String(text || "").replace(/[^\w\s.,!?'"-]/g, " ").replace(/\s+/g, " ").trim();
    if (!clean) return;
    const u = new SpeechSynthesisUtterance(clean);
    u.rate = 0.94;
    u.pitch = 1.08;
    window.speechSynthesis.speak(u);
  } catch (e) { /* speech optional */ }
}
function stopSpeech() {
  try {
    if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  } catch (e) { /* ignore */ }
}

function updateSfxBtn() {
  const b = $("hud-sfx");
  if (!b) return;
  b.textContent = state.sfx ? "🔊" : "🔇";
  b.title = state.sfx ? "Sound On (tap to mute)" : "Sound Off (tap to enable)";
}

/* ========================================================
   FEATURE 4: Daily Quests / Missions
======================================================== */
const QUEST_DEFS = [
  { id: "games", title: "🎮 Play 2 Games", goal: 2, reward: 20, count: (q) => Math.max(0, (state.gamePlays || 0) - q.baseGames) },
  { id: "quiz", title: "📝 Finish 1 Quiz", goal: 1, reward: 20, count: (q) => Math.max(0, state.quizzes.length - q.baseQuizzes) },
  { id: "creative", title: "🎨 Lesson or Drawing", goal: 1, reward: 25, count: (q) => Math.max(0, (state.lessonsDone.length + (state.drawings || []).length) - q.baseCreative) },
];

function renderDailyQuests() {
  const box = $("daily-quests");
  if (!box) return;
  const q = ensureTodayQuests();
  const doneCount = QUEST_DEFS.filter((d) => q.claimed.includes(d.id)).length;
  box.innerHTML = `
    <div class="quests-head">
      <b>📅 Today's Quests</b>
      <small>${doneCount}/${QUEST_DEFS.length} claimed today</small>
    </div>
    <div class="quests-grid">
      ${QUEST_DEFS.map((d) => {
        const cur = Math.min(d.goal, d.count(q));
        const pct = Math.round((cur / d.goal) * 100);
        const ready = cur >= d.goal;
        const claimed = q.claimed.includes(d.id);
        return `<div class="quest-item ${ready ? "done" : ""}">
          <div class="quest-top"><span>${d.title}</span><span>${cur}/${d.goal}</span></div>
          <div class="quest-bar"><div style="width:${pct}%"></div></div>
          <div class="quest-foot">
            <span>Reward: <b>+${d.reward} 🪙</b></span>
            ${claimed ? `<span>✅ Claimed</span>` : ready ? `<button class="btn btn-sm" data-claim="${d.id}">🎁 Claim</button>` : `<span>Keep going!</span>`}
          </div>
        </div>`;
      }).join("")}
    </div>`;
  box.querySelectorAll("[data-claim]").forEach((b) => {
    b.onclick = () => claimQuest(b.dataset.claim);
  });
}

function claimQuest(id) {
  const q = ensureTodayQuests();
  const def = QUEST_DEFS.find((d) => d.id === id);
  if (!def || q.claimed.includes(id) || def.count(q) < def.goal) return;
  q.claimed.push(id);
  addCoins(def.reward);
  logActivity(`🎁 Completed Daily Quest "${def.title}" (+${def.reward} 🪙)`);
  confetti();
  renderDailyQuests();
}

/* ========================================================
   FEATURE 1: Coin Shop, Themes, Sticker Stamps & Virtual Pet
======================================================== */
function applyTheme(themeId) {
  const id = themeId || "default";
  if (id === "default") document.body.removeAttribute("data-theme");
  else document.body.setAttribute("data-theme", id);
}

function petStageInfo() {
  const pet = SHOP_PETS.find((p) => p.id === state.shop.pet);
  if (!pet) return null;
  const xp = state.shop.petXp || 0;
  const stageIdx = xp >= 120 ? 3 : xp >= 60 ? 2 : xp >= 20 ? 1 : 0;
  const level = Math.floor(xp / 20) + 1;
  return { pet, emoji: pet.stages[stageIdx], level, stageIdx };
}

function renderShop() {
  renderPetStage();

  // Rare Avatars
  const avBox = $("shop-avatars");
  avBox.innerHTML = "";
  SHOP_AVATARS.forEach((a) => {
    const owned = state.shop.owned.includes(a.id);
    const equipped = state.avatar === a.emoji;
    const card = document.createElement("div");
    card.className = "shop-card" + (equipped ? " equipped" : "");
    card.innerHTML = `
      <span class="shop-emoji">${a.emoji}</span>
      <b>${a.name}</b>
      <small>${owned ? (equipped ? "✅ Equipped" : "Owned") : `🪙 ${a.price} coins`}</small>
      <button class="btn btn-sm ${equipped ? "btn-ghost" : ""}">${equipped ? "Equipped" : owned ? "Equip" : "Buy"}</button>`;
    card.querySelector("button").onclick = () => {
      if (equipped) return;
      if (owned) {
        state.avatar = a.emoji;
        saveState();
        updateHUD();
        renderShop();
        playSfx("click");
      } else if (state.coins >= a.price) {
        state.coins -= a.price;
        state.shop.owned.push(a.id);
        state.avatar = a.emoji;
        saveState();
        updateHUD();
        logActivity(`🛍️ Bought ${a.emoji} ${a.name} avatar (-${a.price} 🪙)`);
        confetti();
        renderShop();
      } else {
        playSfx("wrong");
        card.querySelector("small").textContent = `Need ${a.price - state.coins} more 🪙!`;
      }
    };
    avBox.appendChild(card);
  });

  // App Color Themes
  const thBox = $("shop-themes");
  thBox.innerHTML = "";
  SHOP_THEMES.forEach((t) => {
    const owned = t.price === 0 || state.shop.owned.includes(t.id);
    const active = (state.shop.theme || "default") === t.id;
    const card = document.createElement("div");
    card.className = "shop-card" + (active ? " equipped" : "");
    card.innerHTML = `
      <span class="shop-emoji">${t.emoji}</span>
      <b>${t.name}</b>
      <small>${active ? "✅ Active" : owned ? "Unlocked" : `🪙 ${t.price} coins`}</small>
      <button class="btn btn-sm ${active ? "btn-ghost" : ""}">${active ? "Active" : owned ? "Apply" : "Buy"}</button>`;
    card.querySelector("button").onclick = () => {
      if (active) return;
      if (owned) {
        state.shop.theme = t.id;
        applyTheme(t.id);
        saveState();
        renderShop();
        playSfx("click");
      } else if (state.coins >= t.price) {
        state.coins -= t.price;
        state.shop.owned.push(t.id);
        state.shop.theme = t.id;
        applyTheme(t.id);
        saveState();
        updateHUD();
        logActivity(`🎨 Unlocked ${t.name} theme (-${t.price} 🪙)`);
        confetti();
        renderShop();
      } else {
        playSfx("wrong");
        card.querySelector("small").textContent = `Need ${t.price - state.coins} more 🪙!`;
      }
    };
    thBox.appendChild(card);
  });

  // Art Studio Sticker Pack
  const exBox = $("shop-extras");
  const hasStickers = state.shop.owned.includes("stickers");
  exBox.innerHTML = `
    <div class="shop-card ${hasStickers ? "equipped" : ""}">
      <span class="shop-emoji">🌈</span>
      <b>Art Sticker Stamps</b>
      <small>${hasStickers ? "✅ Unlocked in Art Studio!" : "8 fun stamps · 🪙 35 coins"}</small>
      <button class="btn btn-sm ${hasStickers ? "btn-ghost" : ""}" id="buy-stickers" ${hasStickers ? "disabled" : ""}>${hasStickers ? "Unlocked" : "Buy (35 🪙)"}</button>
    </div>`;
  const btn = $("buy-stickers");
  if (btn && !hasStickers) {
    btn.onclick = () => {
      if (state.coins < 35) { playSfx("wrong"); btn.previousElementSibling.textContent = `Need ${35 - state.coins} more 🪙!`; return; }
      state.coins -= 35;
      state.shop.owned.push("stickers");
      saveState();
      updateHUD();
      logActivity("✨ Unlocked Art Studio Sticker Stamps (-35 🪙)");
      confetti();
      renderShop();
    };
  }
}

function renderPetStage() {
  const stage = $("pet-stage");
  if (!stage) return;
  const info = petStageInfo();
  if (!info) {
    stage.innerHTML = `
      <b>Choose Your First Pet Buddy for FREE! 🎁</b>
      <p class="screen-sub">Feed and play with your pet using coins to help it evolve!</p>
      <div class="pet-pick-grid">
        ${SHOP_PETS.map((p) => `
          <button class="pet-pick-card" data-adopt="${p.id}">
            <span>${p.stages[1]}</span>
            <b>${p.name}</b>
            <small>${p.desc}</small>
          </button>`).join("")}
      </div>`;
    stage.querySelectorAll("[data-adopt]").forEach((b) => {
      b.onclick = () => {
        state.shop.pet = b.dataset.adopt;
        state.shop.petXp = 20;
        state.shop.petHappy = 85;
        saveState();
        confetti();
        logActivity(`🐾 Adopted a pet buddy!`);
        renderPetStage();
      };
    });
    return;
  }
  const xpPct = ((state.shop.petXp || 0) % 20) * 5;
  const happy = Math.min(100, state.shop.petHappy || 80);
  stage.innerHTML = `
    <div class="pet-avatar">${info.emoji}</div>
    <h3>${info.pet.name} · Level ${info.level}</h3>
    <p class="screen-sub">${info.stageIdx === 3 ? "🌟 Fully Evolved Champion!" : "Feed your pet to help it grow & evolve!"}</p>
    <div class="pet-bars">
      <div class="pet-bar-row"><span>✨ Growth</span><div class="quest-bar"><div style="width:${xpPct}%"></div></div><span>${state.shop.petXp} XP</span></div>
      <div class="pet-bar-row"><span>💖 Happy</span><div class="quest-bar"><div style="width:${happy}%"></div></div><span>${happy}%</span></div>
    </div>
    <div class="pet-actions">
      <button class="btn" id="pet-feed">🍎 Feed (+20 XP · 15 🪙)</button>
      <button class="btn btn-kid" id="pet-treat">🍰 Super Treat (+45 XP · 30 🪙)</button>
      <button class="btn btn-ghost" id="pet-play">⚽ Play (Free)</button>
    </div>
    <p class="draw-note" id="pet-msg"></p>`;

  $("pet-feed").onclick = () => carePet(15, 20, 15, "🍎 Yum! Your pet loved the snack!");
  $("pet-treat").onclick = () => carePet(30, 45, 30, "🍰 Woohoo! Super treat power-up!");
  $("pet-play").onclick = () => {
    const now = Date.now();
    if (now - (state.shop.lastPlay || 0) < 15000) {
      $("pet-msg").textContent = "😊 Your pet is resting — try again in a few seconds!";
      return;
    }
    state.shop.lastPlay = now;
    state.shop.petHappy = Math.min(100, (state.shop.petHappy || 70) + 10);
    state.shop.petXp = (state.shop.petXp || 0) + 5;
    saveState();
    playSfx("correct");
    renderPetStage();
    $("pet-msg").textContent = "⚽ Wheee! +10% Happiness & +5 XP!";
  };
}

function carePet(cost, xpGain, happyGain, msg) {
  if (state.coins < cost) {
    playSfx("wrong");
    $("pet-msg").textContent = `Need ${cost - state.coins} more 🪙 coins!`;
    return;
  }
  const prevStage = petStageInfo().stageIdx;
  state.coins -= cost;
  state.shop.petXp = (state.shop.petXp || 0) + xpGain;
  state.shop.petHappy = Math.min(100, (state.shop.petHappy || 70) + happyGain);
  saveState();
  updateHUD();
  const nextStage = petStageInfo().stageIdx;
  if (nextStage > prevStage) {
    confetti();
    logActivity(`🌟 Pet evolved to stage ${nextStage + 1}!`);
  } else {
    playSfx("correct");
  }
  renderPetStage();
  $("pet-msg").textContent = nextStage > prevStage ? "🎉 AMAZING! Your pet EVOLVED!" : msg;
}

function initDrawStickers() {
  const bar = $("sticker-bar");
  if (!bar) return;
  if (!state.shop.owned.includes("stickers")) {
    bar.classList.remove("hidden");
    bar.innerHTML = `<small>✨ Unlock 8 Sticker Stamps in the <b>Coin Shop</b> for 35 🪙!</small>`;
    return;
  }
  bar.classList.remove("hidden");
  bar.innerHTML = `<span><b>✨ Stamps:</b></span>` + SHOP_STICKERS.map((s) => `<button class="tool-btn sticker-btn" data-st="${s}">${s}</button>`).join("");
  bar.querySelectorAll(".sticker-btn").forEach((b) => {
    b.onclick = () => {
      const same = draw.sticker === b.dataset.st;
      draw.sticker = same ? null : b.dataset.st;
      draw.eraser = false;
      $("tool-eraser").classList.remove("active");
      bar.querySelectorAll(".sticker-btn").forEach((x) => x.classList.toggle("active", !same && x === b));
      drawNote(draw.sticker ? `✨ Tap anywhere on the canvas to stamp ${draw.sticker}!` : "✏️ Back to brush mode!");
    };
  });
}

/* ========================================================
   FEATURE 5: Lesson Story Check, Learning Lab & Custom Quiz Maker
======================================================== */
let lQuiz = {};
function startLessonQuiz(l) {
  lQuiz = { lesson: l, idx: 0, score: 0, qs: l.quiz };
  $("lesson-slide").classList.add("hidden");
  $("lesson-nav").classList.add("hidden");
  $("lesson-speak").classList.add("hidden");
  $("lesson-quiz-wrap").classList.remove("hidden");
  $("lquiz-result").classList.add("hidden");
  $("lquiz-done").classList.add("hidden");
  $("lquiz-question").classList.remove("hidden");
  $("lquiz-options").classList.remove("hidden");
  nextLessonQuizQ();
}
function nextLessonQuizQ() {
  if (lQuiz.idx >= lQuiz.qs.length) return endLessonQuiz();
  const q = lQuiz.qs[lQuiz.idx];
  $("lquiz-progress").textContent = `Story Check ${lQuiz.idx + 1}/${lQuiz.qs.length}`;
  $("lquiz-score").textContent = `✅ ${lQuiz.score}`;
  $("lquiz-question").textContent = q.q;
  const box = $("lquiz-options");
  box.innerHTML = "";
  q.opts.forEach((opt, i) => {
    const btn = document.createElement("button");
    btn.className = "opt-btn";
    btn.textContent = opt;
    btn.onclick = () => {
      [...box.children].forEach((x) => (x.disabled = true));
      if (i === q.a) { btn.classList.add("correct"); lQuiz.score++; }
      else { btn.classList.add("wrong"); if (box.children[q.a]) box.children[q.a].classList.add("correct"); }
      lQuiz.idx++;
      addT(setTimeout(nextLessonQuizQ, 800));
    };
    box.appendChild(btn);
  });
}
function endLessonQuiz() {
  const l = lQuiz.lesson;
  const firstTime = !state.lessonsDone.includes(l.id);
  if (firstTime) state.lessonsDone.push(l.id);
  const coins = (firstTime ? 15 : 0) + lQuiz.score * 5;
  if (coins > 0) addCoins(coins);
  saveState();
  logActivity(`📺 Completed "${l.title}" Story Check (${lQuiz.score}/${lQuiz.qs.length}, +${coins} 🪙)`);
  $("lquiz-question").classList.add("hidden");
  $("lquiz-options").classList.add("hidden");
  const r = $("lquiz-result");
  r.classList.remove("hidden");
  r.innerHTML = `🎉 Story Complete!<br>You got <b>${lQuiz.score}/${lQuiz.qs.length}</b> on the Story Check and earned <b>+${coins} 🪙</b>!`;
  $("lquiz-done").classList.remove("hidden");
  confetti();
}

/* ---------- Learning Lab: Flashcards + Spelling Bee ---------- */
let fcState = { cat: "All", idx: 0, list: [] };
let spell = { list: [], idx: 0, score: 0, picked: [], tiles: [] };

function initLab() {
  switchLabTab("cards");
  renderFlashcardCats();
  loadFlashcards("All");
}
function switchLabTab(tab) {
  document.querySelectorAll(".lab-tab").forEach((t) => t.classList.toggle("active", t.dataset.lab === tab));
  $("lab-cards-pane").classList.toggle("hidden", tab !== "cards");
  $("lab-spell-pane").classList.toggle("hidden", tab !== "spell");
  if ($("lab-trace-pane")) $("lab-trace-pane").classList.toggle("hidden", tab !== "trace");
  if (tab === "spell") startSpellingBee();
  if (tab === "trace" && typeof initTracing === "function") initTracing();
}
function renderFlashcardCats() {
  const cats = ["All", ...new Set(FLASHCARDS.map((f) => f.cat))];
  const box = $("fc-cats");
  box.innerHTML = cats.map((c) => `<button class="chip ${c === fcState.cat ? "active" : ""}" data-fc="${c}">${c}</button>`).join("");
  box.querySelectorAll("[data-fc]").forEach((b) => {
    b.onclick = () => loadFlashcards(b.dataset.fc);
  });
}
function loadFlashcards(cat) {
  fcState.cat = cat;
  fcState.list = cat === "All" ? [...FLASHCARDS] : FLASHCARDS.filter((f) => f.cat === cat);
  fcState.idx = 0;
  renderFlashcardCats();
  renderFlashcard();
}
function renderFlashcard() {
  const card = fcState.list[fcState.idx];
  if (!card) return;
  $("flashcard").classList.remove("flipped");
  $("fc-cat").textContent = card.cat;
  $("fc-emoji").textContent = card.front;
  $("fc-word").textContent = card.word;
  $("fc-word-back").textContent = card.word;
  $("fc-fact").textContent = card.fact;
  $("fc-progress").textContent = `${fcState.idx + 1}/${fcState.list.length}`;
}

function startSpellingBee() {
  spell = { list: shuffle([...SPELL_WORDS]).slice(0, 6), idx: 0, score: 0, picked: [], tiles: [] };
  $("spell-result").classList.add("hidden");
  $("spell-restart").classList.add("hidden");
  $("spell-emoji").classList.remove("hidden");
  $("spell-clue").classList.remove("hidden");
  $("spell-answer").classList.remove("hidden");
  $("spell-tiles").classList.remove("hidden");
  document.querySelector(".spell-hear-row").classList.remove("hidden");
  document.querySelector("#lab-spell-pane .word-actions").classList.remove("hidden");
  nextSpellWord();
}
function nextSpellWord() {
  if (spell.idx >= spell.list.length) return endSpellingBee();
  const w = spell.list[spell.idx];
  $("spell-round").textContent = `Word ${spell.idx + 1}/${spell.list.length}`;
  $("spell-score").textContent = `✅ ${spell.score}`;
  $("spell-emoji").textContent = w.emoji;
  $("spell-clue").textContent = w.clue;
  $("spell-feedback").textContent = "";
  const extra = "ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter((c) => !w.word.includes(c));
  const letters = shuffle([...w.word.split(""), ...shuffle(extra).slice(0, 2)]);
  spell.tiles = letters;
  spell.picked = [];
  renderSpellInput();
  speakText(w.word);
}
function renderSpellInput() {
  const ansBox = $("spell-answer");
  ansBox.innerHTML = spell.picked.length
    ? spell.picked.map((idx) => `<span class="spell-slot">${spell.tiles[idx]}</span>`).join("")
    : `<small style="color:var(--muted);align-self:center">Tap letters below to spell the word...</small>`;
  const tilesBox = $("spell-tiles");
  tilesBox.innerHTML = "";
  spell.tiles.forEach((ch, idx) => {
    const b = document.createElement("button");
    b.className = "spell-tile";
    b.textContent = ch;
    b.disabled = spell.picked.includes(idx);
    b.onclick = () => {
      spell.picked.push(idx);
      playSfx("click");
      renderSpellInput();
    };
    tilesBox.appendChild(b);
  });
}
function checkSpellWord() {
  const w = spell.list[spell.idx];
  const guess = spell.picked.map((i) => spell.tiles[i]).join("");
  if (!guess) return;
  if (guess === w.word) {
    spell.score++;
    playSfx("correct");
    $("spell-feedback").textContent = `🎉 Correct! ${w.word}!`;
    spell.idx++;
    addT(setTimeout(nextSpellWord, 850));
  } else {
    playSfx("wrong");
    $("spell-feedback").textContent = "💭 Not quite! Try again or tap Hear Word!";
    spell.picked = [];
    renderSpellInput();
  }
}
function endSpellingBee() {
  const coins = spell.score * 8;
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🐝 Played Spelling Bee — ${spell.score}/${spell.list.length} (+${coins} 🪙)`);
  $("spell-emoji").classList.add("hidden");
  $("spell-clue").classList.add("hidden");
  $("spell-answer").classList.add("hidden");
  $("spell-tiles").classList.add("hidden");
  document.querySelector(".spell-hear-row").classList.add("hidden");
  document.querySelector("#lab-spell-pane .word-actions").classList.add("hidden");
  $("spell-feedback").textContent = "";
  const r = $("spell-result");
  r.classList.remove("hidden");
  r.innerHTML = `${spell.score >= 4 ? "🏆 Spelling Champion!" : "🐝 Great buzzing!"}<br>
    You spelled <b>${spell.score}/${spell.list.length}</b> words and earned <b>${coins} 🪙</b>!`;
  $("spell-restart").classList.remove("hidden");
  if (spell.score >= 4) confetti();
}

/* ---------- Parent Custom Quiz Maker ---------- */
function renderCustomQuizMaker() {
  const ul = $("cq-list");
  if (!ul) return;
  const list = state.customQuizzes || [];
  if (!list.length) {
    ul.innerHTML = `<li class="empty-note">No custom questions yet — add one above!</li>`;
    return;
  }
  ul.innerHTML = list.map((q, i) => `
    <li>
      <span><b>Q${i + 1}:</b> ${escapeHtml(q.q)} <small>(Ans: ${escapeHtml(q.opts[q.a])})</small></span>
      <button class="hud-btn" data-del-cq="${i}" title="Delete">🗑️</button>
    </li>`).join("");
  ul.querySelectorAll("[data-del-cq]").forEach((b) => {
    b.onclick = () => {
      state.customQuizzes.splice(+b.dataset.delCq, 1);
      saveState();
      renderCustomQuizMaker();
    };
  });
}

/* ========================================================
   FEATURE 6: Weekly Summary Card & Achievement Certificates
======================================================== */
function renderWeeklySummary() {
  const box = $("weekly-summary");
  if (!box) return;
  const now = Date.now();
  const weekMs = 7 * 86400000;
  const thisW = state.quizzes.filter((q) => now - (q.date || 0) <= weekMs);
  const lastW = state.quizzes.filter((q) => now - (q.date || 0) > weekMs && now - (q.date || 0) <= 2 * weekMs);
  const avgOf = (arr) => (arr.length ? Math.round(arr.reduce((t, q) => t + (q.score / q.total) * 100, 0) / arr.length) : null);
  const a1 = avgOf(thisW), a2 = avgOf(lastW);
  const delta = a1 !== null && a2 !== null ? a1 - a2 : null;
  const trendTxt = delta === null ? "Keep practicing!" : delta >= 0 ? `📈 +${delta}% vs last week` : `📉 ${delta}% vs last week`;

  box.innerHTML = `
    <div class="wk-item"><small>This Week's Quizzes</small><b>${thisW.length}</b><small>Last week: ${lastW.length}</small></div>
    <div class="wk-item"><small>This Week's Average</small><b>${a1 === null ? "–" : a1 + "%"}</b><small>${trendTxt}</small></div>
    <div class="wk-item"><small>Games &amp; Lessons</small><b>${state.gamePlays || 0} 🎮 · ${state.lessonsDone.length} 📺</b><small>Drawings saved: ${(state.drawings || []).length} 🎨</small></div>
    <div class="wk-item"><small>Coins &amp; Streak</small><b>${state.coins} 🪙</b><small>🔥 ${state.streak.count}-day streak</small></div>`;
}

function renderParentExtras() {
  if (typeof renderParentFamilyBar === "function") renderParentFamilyBar();
  renderWeeklySummary();
  renderCustomQuizMaker();
}

function openCertificate() {
  const modal = $("cert-modal");
  const c = $("cert-canvas");
  if (!modal || !c) return;
  const ctx = c.getContext("2d");
  const W = c.width, H = c.height;

  // Background gradient & ornate border
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, "#fffdf5");
  bg.addColorStop(0.5, "#fff5fb");
  bg.addColorStop(1, "#f2f6ff");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.strokeStyle = "#f5b700";
  ctx.lineWidth = 14;
  ctx.strokeRect(20, 20, W - 40, H - 40);
  ctx.strokeStyle = "#7c6cf0";
  ctx.lineWidth = 4;
  ctx.strokeRect(36, 36, W - 72, H - 72);

  // Header
  ctx.textAlign = "center";
  ctx.fillStyle = "#5846d6";
  ctx.font = "bold 24px Fredoka, sans-serif";
  ctx.fillText("🎒 EDURA KIDS LEARNING ACADEMY", W / 2, 95);

  ctx.fillStyle = "#ff6fa5";
  ctx.font = "bold 46px Fredoka, sans-serif";
  ctx.fillText("Certificate of Achievement", W / 2, 155);

  ctx.fillStyle = "#726d96";
  ctx.font = "22px Fredoka, sans-serif";
  ctx.fillText("This proud award is presented to", W / 2, 205);

  // Child name & avatar
  ctx.fillStyle = "#2f2b4e";
  ctx.font = "bold 52px Fredoka, sans-serif";
  ctx.fillText(`${state.avatar} ${state.name || "Super Explorer"}`, W / 2, 275);

  // Rank & stats
  const o = overallStats();
  const rank = rankOf(o.avg ?? 0, o.total);
  ctx.fillStyle = "#5846d6";
  ctx.font = "bold 28px Fredoka, sans-serif";
  ctx.fillText(`Rank: ${rank.emoji} ${rank.title}`, W / 2, 340);

  ctx.fillStyle = "#3d3a5c";
  ctx.font = "22px Fredoka, sans-serif";
  ctx.fillText(
    `Quizzes: ${o.total}   •   Average: ${o.avg === null ? "–" : o.avg + "%"}   •   Coins: ${state.coins}   •   Streak: ${state.streak.count} days`,
    W / 2, 400
  );

  // Seal & Footer
  ctx.fillStyle = "#ffd147";
  ctx.beginPath();
  ctx.arc(W / 2, 485, 42, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "40px sans-serif";
  ctx.fillText("🏆", W / 2, 498);

  ctx.fillStyle = "#726d96";
  ctx.font = "18px Fredoka, sans-serif";
  ctx.fillText(`Awarded on ${new Date().toLocaleDateString()}   •   Keep Learning & Shining! ✨`, W / 2, 560);

  modal.classList.remove("hidden");
  playSfx("win");
}

/* ---------- Screen Hook & Global Wiring ---------- */
function extrasScreenHook(name) {
  stopSpeech();
  if (name === "shop") renderShop();
  if (name === "lab") initLab();
}

document.addEventListener("DOMContentLoaded", () => {
  applyTheme(state.shop.theme);
  updateSfxBtn();
  renderDailyQuests();

  $("hud-sfx").onclick = () => {
    state.sfx = !state.sfx;
    saveState();
    updateSfxBtn();
    if (state.sfx) playSfx("click");
  };

  // Read aloud buttons
  $("lesson-speak").onclick = () => speakText($("lesson-slide").textContent);
  $("quiz-speak").onclick = () => {
    const opts = [...$("quiz-options").children].map((b) => b.textContent).join(". ");
    speakText($("quiz-question").textContent + ". Options: " + opts);
  };
  $("lquiz-done").onclick = () => showScreen("lessons");

  // Learning Lab
  document.querySelectorAll(".lab-tab").forEach((t) => (t.onclick = () => switchLabTab(t.dataset.lab)));
  $("flashcard").onclick = () => { $("flashcard").classList.toggle("flipped"); playSfx("click"); };
  $("fc-prev").onclick = () => { fcState.idx = (fcState.idx - 1 + fcState.list.length) % fcState.list.length; renderFlashcard(); };
  $("fc-next").onclick = () => { fcState.idx = (fcState.idx + 1) % fcState.list.length; renderFlashcard(); };
  $("fc-speak").onclick = () => { const c = fcState.list[fcState.idx]; if (c) speakText(`${c.word}. ${c.fact}`); };

  $("spell-hear").onclick = () => { const w = spell.list[spell.idx]; if (w) speakText(w.word); };
  $("spell-clear").onclick = () => { spell.picked = []; renderSpellInput(); };
  $("spell-check").onclick = checkSpellWord;
  $("spell-skip").onclick = () => { spell.idx++; nextSpellWord(); };
  $("spell-restart").onclick = startSpellingBee;

  // Custom Quiz Maker
  $("cq-add").onclick = () => {
    const q = $("cq-q").value.trim();
    const opts = [0, 1, 2, 3].map((i) => $("cq-o" + i).value.trim());
    const a = +$("cq-a").value;
    if (!q || opts.some((x) => !x)) { playSfx("wrong"); return; }
    state.customQuizzes.push({ q, opts, a });
    saveState();
    $("cq-q").value = "";
    [0, 1, 2, 3].forEach((i) => ($("cq-o" + i).value = ""));
    playSfx("correct");
    renderCustomQuizMaker();
  };

  // Certificates
  $("btn-cert").onclick = openCertificate;
  $("parent-cert-btn").onclick = openCertificate;
  $("cert-close").onclick = () => $("cert-modal").classList.add("hidden");
  $("cert-modal").onclick = (e) => { if (e.target.id === "cert-modal") $("cert-modal").classList.add("hidden"); };
  $("cert-download").onclick = () => {
    const a = document.createElement("a");
    a.href = $("cert-canvas").toDataURL("image/png");
    a.download = `${(state.name || "edura").toLowerCase().replace(/\s+/g, "-")}-certificate.png`;
    a.click();
  };
  $("cert-print").onclick = () => window.print();

  // Global answer sound observer across all quizzes & games
  const main = document.querySelector("main");
  if (main && "MutationObserver" in window) {
    new MutationObserver((muts) => {
      for (const m of muts) {
        if (m.type === "attributes" && m.attributeName === "class" && m.target.classList) {
          if (m.target.classList.contains("opt-btn")) {
            if (m.target.classList.contains("correct")) playSfx("correct");
            else if (m.target.classList.contains("wrong")) playSfx("wrong");
          }
        }
      }
    }).observe(main, { attributes: true, subtree: true, attributeFilter: ["class"] });
  }
});
