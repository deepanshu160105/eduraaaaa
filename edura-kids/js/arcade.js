/* ========= Edura Kids — Real-Time HTML5 Canvas Arcade Learning Games =========
   1. Space Math Blaster (Canvas arcade shooter + arithmetic)
   2. Word Snake (Canvas snake + spelling in order)
   3. River Hopper (Canvas Frogger + evens, skip-counting, vowels)
========================================================================== */

let arcadeRaf = null;
let arcadeInterval = null;
const arcadeKeys = {};

function stopAllArcade() {
  if (arcadeRaf) { cancelAnimationFrame(arcadeRaf); arcadeRaf = null; }
  if (arcadeInterval) { clearInterval(arcadeInterval); arcadeInterval = null; }
  Object.keys(arcadeKeys).forEach((k) => { arcadeKeys[k] = false; });
}

function arcadeScreenHook(name) {
  stopAllArcade();
  if (name === "game-blaster") startBlasterGame();
  if (name === "game-snake") startSnakeGame();
  if (name === "game-hopper") startHopperGame();
}

function makeMathWave(score) {
  const tier = score >= 8 ? "hard" : score >= 4 ? "medium" : "easy";
  return mathQuestion(tier);
}

/* ========================================================
   GAME A: Space Math Blaster
======================================================== */
let blaster = {};

function startBlasterGame() {
  stopAllArcade();
  const c = $("blaster-canvas");
  if (!c) return;
  const stars = Array.from({ length: 42 }, () => ({
    x: Math.random() * c.width,
    y: Math.random() * c.height,
    r: 1 + Math.random() * 2,
    sp: 0.3 + Math.random() * 0.8,
  }));
  blaster = {
    over: false,
    lives: 3,
    score: 0,
    shipX: c.width / 2,
    shipY: c.height - 44,
    lasers: [],
    asteroids: [],
    particles: [],
    stars,
    q: null,
    cooldown: 0,
    flash: 0,
  };
  $("blaster-canvas").classList.remove("hidden");
  document.querySelector("#screen-game-blaster .arcade-controls").classList.remove("hidden");
  $("blast-result").classList.add("hidden");
  $("blast-restart").classList.add("hidden");
  spawnBlasterWave();
  updateBlasterHud();
  arcadeRaf = requestAnimationFrame(blasterLoop);
}

function spawnBlasterWave() {
  const c = $("blaster-canvas");
  const q = makeMathWave(blaster.score);
  blaster.q = q;
  const speed = Math.min(1.65, 0.68 + blaster.score * 0.055);
  const cols = [72, 196, 324, 448];
  blaster.asteroids = q.opts.map((opt, idx) => ({
    x: cols[idx] + (Math.random() * 18 - 9),
    y: -28 - Math.random() * 45,
    r: 30,
    vy: speed + Math.random() * 0.15,
    text: opt,
    correct: idx === q.a,
    rot: Math.random() * Math.PI * 2,
  }));
  $("blast-target").textContent = "🎯 " + q.q;
}

function updateBlasterHud() {
  $("blast-lives").textContent = "❤️".repeat(Math.max(0, blaster.lives)) || "💔";
  $("blast-score").textContent = `⭐ ${blaster.score}`;
}

function fireBlasterLaser() {
  if (blaster.over || blaster.cooldown > 0) return;
  blaster.lasers.push({ x: blaster.shipX, y: blaster.shipY - 22, vy: -9.5 });
  blaster.cooldown = 14;
  if (typeof playSfx === "function") playSfx("click");
}

function addParticles(list, x, y, color, count = 14) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 1.5 + Math.random() * 3.5;
    list.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 28, color });
  }
}

function blasterLoop() {
  if (blaster.over || !$("screen-game-blaster").classList.contains("active")) return;
  const c = $("blaster-canvas");
  const ctx = c.getContext("2d");
  const W = c.width, H = c.height;

  // Input
  if (arcadeKeys.ArrowLeft || arcadeKeys.KeyA || arcadeKeys.blastLeft) blaster.shipX -= 5.6;
  if (arcadeKeys.ArrowRight || arcadeKeys.KeyD || arcadeKeys.blastRight) blaster.shipX += 5.6;
  blaster.shipX = Math.max(28, Math.min(W - 28, blaster.shipX));
  if (blaster.cooldown > 0) blaster.cooldown--;
  if (blaster.flash > 0) blaster.flash--;

  // Update stars
  blaster.stars.forEach((s) => {
    s.y += s.sp;
    if (s.y > H) { s.y = 0; s.x = Math.random() * W; }
  });

  // Update lasers
  blaster.lasers = blaster.lasers.filter((l) => {
    l.y += l.vy;
    return l.y > -20;
  });

  // Update asteroids & collisions
  let waveCleared = false;
  let waveFailed = false;
  for (let i = blaster.asteroids.length - 1; i >= 0; i--) {
    const a = blaster.asteroids[i];
    a.y += a.vy;
    a.rot += 0.015;

    // Laser hit check
    for (let j = blaster.lasers.length - 1; j >= 0; j--) {
      const l = blaster.lasers[j];
      if (Math.hypot(l.x - a.x, l.y - a.y) < a.r + 8) {
        blaster.lasers.splice(j, 1);
        if (a.correct) {
          blaster.score++;
          addParticles(blaster.particles, a.x, a.y, "#38d389", 20);
          if (typeof playSfx === "function") playSfx("correct");
          waveCleared = true;
        } else {
          blaster.lives--;
          blaster.flash = 14;
          addParticles(blaster.particles, a.x, a.y, "#ff6b6b", 14);
          if (typeof playSfx === "function") playSfx("wrong");
          blaster.asteroids.splice(i, 1);
        }
        updateBlasterHud();
        break;
      }
    }
    if (waveCleared) break;
    if (a.correct && a.y - a.r > H) {
      blaster.lives--;
      blaster.flash = 14;
      if (typeof playSfx === "function") playSfx("wrong");
      updateBlasterHud();
      waveFailed = true;
      break;
    }
  }

  if (blaster.lives <= 0) {
    endBlasterGame();
    return;
  }
  if (waveCleared || waveFailed) {
    blaster.lasers = [];
    spawnBlasterWave();
  }

  // Particles
  blaster.particles = blaster.particles.filter((p) => {
    p.x += p.vx; p.y += p.vy; p.life--;
    return p.life > 0;
  });

  // Draw space sky
  const bg = ctx.createLinearGradient(0, 0, 0, H);
  bg.addColorStop(0, "#121036");
  bg.addColorStop(1, "#271b66");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  if (blaster.flash > 0) {
    ctx.fillStyle = `rgba(239, 68, 68, ${blaster.flash * 0.025})`;
    ctx.fillRect(0, 0, W, H);
  }

  blaster.stars.forEach((s) => {
    ctx.fillStyle = "rgba(255,255,255,0.75)";
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2); ctx.fill();
  });

  // Draw lasers
  blaster.lasers.forEach((l) => {
    ctx.fillStyle = "#38bdf8";
    ctx.beginPath();
    ctx.roundRect(l.x - 4, l.y - 12, 8, 22, 4);
    ctx.fill();
  });

  // Draw asteroids
  blaster.asteroids.forEach((a) => {
    ctx.save();
    ctx.translate(a.x, a.y);
    ctx.fillStyle = "#4c3f91";
    ctx.strokeStyle = "#ffd166";
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.arc(0, 0, a.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 20px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(a.text, 0, 1);
    ctx.restore();
  });

  // Draw particles
  blaster.particles.forEach((p) => {
    ctx.globalAlpha = p.life / 28;
    ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, 4, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = 1;
  });

  // Draw rocket ship
  ctx.save();
  ctx.translate(blaster.shipX, blaster.shipY);
  ctx.fillStyle = "#ff6fa5";
  ctx.beginPath();
  ctx.moveTo(0, -24);
  ctx.lineTo(22, 16);
  ctx.lineTo(0, 8);
  ctx.lineTo(-22, 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = "#e0f2fe";
  ctx.beginPath(); ctx.arc(0, -2, 7, 0, Math.PI * 2); ctx.fill();
  ctx.restore();

  arcadeRaf = requestAnimationFrame(blasterLoop);
}

function endBlasterGame() {
  blaster.over = true;
  stopAllArcade();
  const coins = Math.max(3, blaster.score * 6);
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🚀 Played Space Math Blaster — ${blaster.score} hits (+${coins} 🪙)`);
  $("blaster-canvas").classList.add("hidden");
  document.querySelector("#screen-game-blaster .arcade-controls").classList.add("hidden");
  const r = $("blast-result");
  r.classList.remove("hidden");
  r.innerHTML = `${blaster.score >= 8 ? "🏆 Galaxy Math Ace!" : "🚀 Great flying!"}<br>
    You blasted <b>${blaster.score}</b> correct asteroids and earned <b>${coins} 🪙</b>!`;
  $("blast-restart").classList.remove("hidden");
  if (blaster.score >= 8) confetti();
}

/* ========================================================
   GAME B: Word Snake (Classic Snake + Spelling in Order)
======================================================== */
const SNAKE_GRID = 11;
let snakeG = {};

function startSnakeGame() {
  stopAllArcade();
  snakeG = {
    over: false,
    lives: 3,
    wordsDone: 0,
    lettersDone: 0,
    words: shuffle([...SPELL_WORDS]),
    wIdx: 0,
    letterPos: 0,
    body: [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }],
    dir: { x: 1, y: 0 },
    nextDir: { x: 1, y: 0 },
    apples: [],
  };
  $("snake-canvas").classList.remove("hidden");
  $("snake-dpad").classList.remove("hidden");
  $("snake-result").classList.add("hidden");
  $("snake-restart").classList.add("hidden");
  spawnSnakeWordApples();
  updateSnakeHud();
  drawSnakeBoard();
  arcadeInterval = setInterval(snakeTick, 195);
}

function currentSnakeWord() {
  return snakeG.words[snakeG.wIdx % snakeG.words.length];
}

function spawnSnakeWordApples() {
  const w = currentSnakeWord();
  const targetCh = w.word[snakeG.letterPos];
  const extras = shuffle("ABCDEFGHIJKLMNOPQRSTUVWXYZ".split("").filter((c) => c !== targetCh)).slice(0, 3);
  const chars = shuffle([targetCh, ...extras]);
  const occupied = new Set(snakeG.body.map((p) => `${p.x},${p.y}`));
  snakeG.apples = [];
  chars.forEach((ch, idx) => {
    let x, y, guard = 0;
    do {
      x = rnd(0, SNAKE_GRID - 1);
      y = rnd(0, SNAKE_GRID - 1);
      guard++;
    } while ((occupied.has(`${x},${y}`) || (Math.abs(x - snakeG.body[0].x) <= 1 && Math.abs(y - snakeG.body[0].y) <= 1)) && guard < 80);
    occupied.add(`${x},${y}`);
    snakeG.apples.push({ x, y, ch, target: idx === chars.indexOf(targetCh) && ch === targetCh });
  });
}

function updateSnakeHud() {
  const w = currentSnakeWord();
  const shown = w.word.split("").map((c, i) => (i < snakeG.letterPos ? c : "_")).join(" ");
  $("snake-lives").textContent = "❤️".repeat(Math.max(0, snakeG.lives)) || "💔";
  $("snake-word").textContent = `${w.emoji} ${shown}`;
  $("snake-score").textContent = `⭐ ${snakeG.wordsDone * 10 + snakeG.lettersDone * 2}`;
}

function setSnakeDir(dx, dy) {
  if (snakeG.over) return;
  if (snakeG.dir.x === -dx && snakeG.dir.y === -dy) return;
  snakeG.nextDir = { x: dx, y: dy };
}

function resetSnakePosition() {
  snakeG.body = [{ x: 5, y: 5 }, { x: 4, y: 5 }, { x: 3, y: 5 }];
  snakeG.dir = { x: 1, y: 0 };
  snakeG.nextDir = { x: 1, y: 0 };
  spawnSnakeWordApples();
}

function snakeTick() {
  if (snakeG.over || !$("screen-game-snake").classList.contains("active")) return;
  snakeG.dir = snakeG.nextDir;
  const head = { x: snakeG.body[0].x + snakeG.dir.x, y: snakeG.body[0].y + snakeG.dir.y };

  // Wall or self collision
  const hitWall = head.x < 0 || head.y < 0 || head.x >= SNAKE_GRID || head.y >= SNAKE_GRID;
  const hitSelf = snakeG.body.some((p) => p.x === head.x && p.y === head.y);
  if (hitWall || hitSelf) {
    snakeG.lives--;
    if (typeof playSfx === "function") playSfx("wrong");
    updateSnakeHud();
    if (snakeG.lives <= 0) return endSnakeGame();
    resetSnakePosition();
    drawSnakeBoard();
    return;
  }

  snakeG.body.unshift(head);

  const appleIdx = snakeG.apples.findIndex((a) => a.x === head.x && a.y === head.y);
  if (appleIdx >= 0) {
    const apple = snakeG.apples[appleIdx];
    const need = currentSnakeWord().word[snakeG.letterPos];
    if (apple.ch === need) {
      snakeG.lettersDone++;
      snakeG.letterPos++;
      if (typeof playSfx === "function") playSfx("correct");
      if (snakeG.letterPos >= currentSnakeWord().word.length) {
        snakeG.wordsDone++;
        snakeG.wIdx++;
        snakeG.letterPos = 0;
        if (typeof playSfx === "function") playSfx("coin");
      }
      spawnSnakeWordApples();
      updateSnakeHud();
    } else {
      snakeG.lives--;
      if (typeof playSfx === "function") playSfx("wrong");
      updateSnakeHud();
      if (snakeG.lives <= 0) return endSnakeGame();
      resetSnakePosition();
    }
  } else {
    snakeG.body.pop();
  }
  drawSnakeBoard();
}

function drawSnakeBoard() {
  const c = $("snake-canvas");
  if (!c) return;
  const ctx = c.getContext("2d");
  const cell = c.width / SNAKE_GRID;

  // Checkerboard garden
  for (let y = 0; y < SNAKE_GRID; y++) {
    for (let x = 0; x < SNAKE_GRID; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? "#dcfce7" : "#bbf7d0";
      ctx.fillRect(x * cell, y * cell, cell, cell);
    }
  }

  // Letter apples
  snakeG.apples.forEach((a) => {
    const cx = a.x * cell + cell / 2;
    const cy = a.y * cell + cell / 2;
    ctx.fillStyle = "#ff6b6b";
    ctx.beginPath(); ctx.arc(cx, cy, cell * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = "#fff"; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.fillStyle = "#fff";
    ctx.font = "bold 20px Fredoka, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText(a.ch, cx, cy + 1);
  });

  // Snake body
  snakeG.body.forEach((seg, i) => {
    const px = seg.x * cell + 3;
    const py = seg.y * cell + 3;
    ctx.fillStyle = i === 0 ? "#5846d6" : i % 2 === 0 ? "#7c6cf0" : "#a78bfa";
    ctx.beginPath();
    ctx.roundRect(px, py, cell - 6, cell - 6, 10);
    ctx.fill();
    if (i === 0) {
      ctx.fillStyle = "#fff";
      ctx.beginPath();
      ctx.arc(px + cell * 0.3, py + cell * 0.3, 3.5, 0, Math.PI * 2);
      ctx.arc(px + cell * 0.62, py + cell * 0.3, 3.5, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

function endSnakeGame() {
  snakeG.over = true;
  stopAllArcade();
  const coins = Math.max(3, snakeG.wordsDone * 10 + snakeG.lettersDone * 2);
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🐍 Played Word Snake — ${snakeG.wordsDone} words spelled (+${coins} 🪙)`);
  $("snake-canvas").classList.add("hidden");
  $("snake-dpad").classList.add("hidden");
  const r = $("snake-result");
  r.classList.remove("hidden");
  r.innerHTML = `${snakeG.wordsDone >= 2 ? "🏆 Master Word Snake!" : "🐍 Fun slithering!"}<br>
    You spelled <b>${snakeG.wordsDone}</b> full word${snakeG.wordsDone === 1 ? "" : "s"} (${snakeG.lettersDone} letters) and earned <b>${coins} 🪙</b>!`;
  $("snake-restart").classList.remove("hidden");
  if (snakeG.wordsDone >= 2) confetti();
}

/* ========================================================
   GAME C: River Hopper (Frogger-style Moving Lily Pads)
======================================================== */
const HOP_RULES = [
  { label: "Hop on EVEN numbers! (2, 4, 6...)", test: (v) => +v % 2 === 0, good: ["2", "4", "6", "8", "10", "12", "14"], bad: ["1", "3", "5", "7", "9", "11", "13"] },
  { label: "Hop on ODD numbers! (1, 3, 5...)", test: (v) => +v % 2 === 1, good: ["1", "3", "5", "7", "9", "11", "13"], bad: ["2", "4", "6", "8", "10", "12", "14"] },
  { label: "Hop on 5s! (5, 10, 15...)", test: (v) => +v % 5 === 0, good: ["5", "10", "15", "20", "25", "30"], bad: ["3", "7", "12", "14", "18", "22", "27"] },
  { label: "Hop on VOWELS! (A, E, I, O, U)", test: (v) => "AEIOU".includes(v), good: ["A", "E", "I", "O", "U"], bad: ["B", "C", "D", "F", "G", "K", "M", "P", "R", "T"] },
  { label: "Hop on multiples of 3! (3, 6, 9...)", test: (v) => +v % 3 === 0, good: ["3", "6", "9", "12", "15", "18"], bad: ["2", "4", "5", "7", "10", "11", "14"] },
];
let hop = {};

function startHopperGame() {
  stopAllArcade();
  hop = {
    over: false,
    lives: 3,
    score: 0,
    ruleIdx: 0,
    fx: 240,
    row: 6,
    lanes: [],
    ridingPad: null,
    flash: 0,
  };
  $("hopper-canvas").classList.remove("hidden");
  $("hop-dpad").classList.remove("hidden");
  $("hop-result").classList.add("hidden");
  $("hop-restart").classList.add("hidden");
  buildHopperRiver();
  updateHopperHud();
  arcadeRaf = requestAnimationFrame(hopperLoop);
}

function buildHopperRiver() {
  const c = $("hopper-canvas");
  const rule = HOP_RULES[hop.ruleIdx % HOP_RULES.length];
  const speedBoost = 1 + hop.score * 0.14;
  hop.fx = c.width / 2;
  hop.row = 6;
  hop.ridingPad = null;
  hop.lanes = [];
  for (let row = 1; row <= 5; row++) {
    const dir = row % 2 === 0 ? 1 : -1;
    const speed = dir * (0.55 + (5 - row) * 0.11) * speedBoost;
    const pads = [];
    const safeSlot = rnd(0, 2);
    const secondSafe = rnd(0, 2);
    for (let i = 0; i < 3; i++) {
      const isGood = i === safeSlot || i === secondSafe;
      const pool = isGood ? rule.good : rule.bad;
      const label = pool[rnd(0, pool.length - 1)];
      pads.push({ x: 75 + i * 155, w: 86, label, safe: rule.test(label) });
    }
    hop.lanes.push({ row, speed, pads });
  }
  $("hop-rule").textContent = "🎯 " + rule.label;
}

function updateHopperHud() {
  $("hop-lives").textContent = "❤️".repeat(Math.max(0, hop.lives)) || "💔";
  $("hop-score").textContent = `👑 ${hop.score}`;
}

function moveFrog(dx, dRow) {
  if (hop.over || !$("screen-game-hopper").classList.contains("active")) return;
  const c = $("hopper-canvas");
  hop.fx = Math.max(26, Math.min(c.width - 26, hop.fx + dx * 48));
  hop.row = Math.max(0, Math.min(6, hop.row + dRow));
  hop.ridingPad = null;

  if (hop.row === 0) {
    hop.score++;
    hop.ruleIdx++;
    if (typeof playSfx === "function") playSfx("win");
    buildHopperRiver();
    updateHopperHud();
    return;
  }

  if (hop.row >= 1 && hop.row <= 5) {
    const lane = hop.lanes.find((l) => l.row === hop.row);
    const pad = lane?.pads.find((p) => hop.fx >= p.x - p.w / 2 - 8 && hop.fx <= p.x + p.w / 2 + 8);
    if (!pad || !pad.safe) {
      hop.lives--;
      hop.flash = 14;
      if (typeof playSfx === "function") playSfx("wrong");
      updateHopperHud();
      if (hop.lives <= 0) { endHopperGame(); return; }
      hop.fx = c.width / 2;
      hop.row = 6;
      return;
    }
    hop.ridingPad = pad;
  }
  if (typeof playSfx === "function") playSfx("click");
}

function hopperLoop() {
  if (hop.over || !$("screen-game-hopper").classList.contains("active")) return;
  const c = $("hopper-canvas");
  const ctx = c.getContext("2d");
  const W = c.width, H = c.height;
  const rowH = H / 7;
  if (hop.flash > 0) hop.flash--;

  // Move pads & carry frog
  hop.lanes.forEach((lane) => {
    lane.pads.forEach((p) => {
      p.x += lane.speed;
      if (lane.speed > 0 && p.x - p.w / 2 > W) p.x = -p.w / 2;
      if (lane.speed < 0 && p.x + p.w / 2 < 0) p.x = W + p.w / 2;
      if (hop.ridingPad === p) hop.fx += lane.speed;
    });
  });

  if (hop.row >= 1 && hop.row <= 5 && (hop.fx < 10 || hop.fx > W - 10)) {
    hop.lives--;
    hop.flash = 14;
    if (typeof playSfx === "function") playSfx("wrong");
    updateHopperHud();
    if (hop.lives <= 0) return endHopperGame();
    hop.fx = W / 2;
    hop.row = 6;
    hop.ridingPad = null;
  }

  // Draw banks & water
  ctx.fillStyle = "#86efac";
  ctx.fillRect(0, 0, W, rowH); // top victory bank
  ctx.fillRect(0, rowH * 6, W, rowH); // bottom start bank
  const water = ctx.createLinearGradient(0, rowH, 0, rowH * 6);
  water.addColorStop(0, "#38bdf8");
  water.addColorStop(1, "#0284c7");
  ctx.fillStyle = water;
  ctx.fillRect(0, rowH, W, rowH * 5);

  if (hop.flash > 0) {
    ctx.fillStyle = `rgba(239, 68, 68, ${hop.flash * 0.03})`;
    ctx.fillRect(0, 0, W, H);
  }

  // Goal crown
  ctx.font = "32px sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("👑", W / 2, rowH / 2);

  // Lily pads
  hop.lanes.forEach((lane) => {
    const cy = lane.row * rowH + rowH / 2;
    lane.pads.forEach((p) => {
      ctx.fillStyle = "#22c55e";
      ctx.strokeStyle = "#166534";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.roundRect(p.x - p.w / 2, cy - 22, p.w, 44, 22);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#fff";
      ctx.font = "bold 20px Fredoka, sans-serif";
      ctx.fillText(p.label, p.x, cy + 1);
    });
  });

  // Frog
  const fy = hop.row * rowH + rowH / 2;
  ctx.font = "32px sans-serif";
  ctx.fillText("🐸", hop.fx, fy);

  arcadeRaf = requestAnimationFrame(hopperLoop);
}

function endHopperGame() {
  hop.over = true;
  stopAllArcade();
  const coins = Math.max(4, hop.score * 12);
  state.gamePlays = (state.gamePlays || 0) + 1;
  addCoins(coins);
  logActivity(`🐸 Played River Hopper — ${hop.score} crossings (+${coins} 🪙)`);
  $("hopper-canvas").classList.add("hidden");
  $("hop-dpad").classList.add("hidden");
  const r = $("hop-result");
  r.classList.remove("hidden");
  r.innerHTML = `${hop.score >= 2 ? "🏆 River Legend!" : "🐸 Nice hopping!"}<br>
    You crossed the river <b>${hop.score}</b> time${hop.score === 1 ? "" : "s"} and earned <b>${coins} 🪙</b>!`;
  $("hop-restart").classList.remove("hidden");
  if (hop.score >= 2) confetti();
}

/* ========================================================
   Global Arcade Controls (Keyboard, Mouse, Touch)
======================================================== */
document.addEventListener("DOMContentLoaded", () => {
  // Restart buttons
  $("blast-restart").onclick = startBlasterGame;
  $("snake-restart").onclick = startSnakeGame;
  $("hop-restart").onclick = startHopperGame;

  // Blaster touch / pointer controls
  const holdKey = (id, key) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener("pointerdown", (e) => { e.preventDefault(); arcadeKeys[key] = true; });
    const up = () => { arcadeKeys[key] = false; };
    el.addEventListener("pointerup", up);
    el.addEventListener("pointerleave", up);
    el.addEventListener("pointercancel", up);
  };
  holdKey("blast-left", "blastLeft");
  holdKey("blast-right", "blastRight");
  $("blast-fire").onclick = fireBlasterLaser;

  const bc = $("blaster-canvas");
  if (bc) {
    bc.addEventListener("pointermove", (e) => {
      if (e.buttons === 0 && e.pointerType === "mouse") return;
      const r = bc.getBoundingClientRect();
      blaster.shipX = ((e.clientX - r.left) / r.width) * bc.width;
    });
    bc.addEventListener("pointerdown", (e) => {
      const r = bc.getBoundingClientRect();
      blaster.shipX = ((e.clientX - r.left) / r.width) * bc.width;
      fireBlasterLaser();
    });
  }

  // Snake D-pad + swipe
  document.querySelectorAll("[data-sdir]").forEach((b) => {
    b.onclick = () => {
      const d = b.dataset.sdir;
      if (d === "up") setSnakeDir(0, -1);
      if (d === "down") setSnakeDir(0, 1);
      if (d === "left") setSnakeDir(-1, 0);
      if (d === "right") setSnakeDir(1, 0);
    };
  });

  // Hopper D-pad
  document.querySelectorAll("[data-hdir]").forEach((b) => {
    b.onclick = () => {
      const d = b.dataset.hdir;
      if (d === "up") moveFrog(0, -1);
      if (d === "down") moveFrog(0, 1);
      if (d === "left") moveFrog(-1, 0);
      if (d === "right") moveFrog(1, 0);
    };
  });

  // Keyboard listener (only acts when an arcade screen is active)
  document.addEventListener("keydown", (e) => {
    const tag = document.activeElement?.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;

    if ($("screen-game-blaster").classList.contains("active") && !blaster.over) {
      arcadeKeys[e.code] = true;
      if (["ArrowLeft", "ArrowRight", "Space"].includes(e.code)) e.preventDefault();
      if (e.code === "Space") fireBlasterLaser();
    } else if ($("screen-game-snake").classList.contains("active") && !snakeG.over) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.code === "ArrowUp" || e.code === "KeyW") setSnakeDir(0, -1);
      if (e.code === "ArrowDown" || e.code === "KeyS") setSnakeDir(0, 1);
      if (e.code === "ArrowLeft" || e.code === "KeyA") setSnakeDir(-1, 0);
      if (e.code === "ArrowRight" || e.code === "KeyD") setSnakeDir(1, 0);
    } else if ($("screen-game-hopper").classList.contains("active") && !hop.over) {
      if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight"].includes(e.code)) e.preventDefault();
      if (e.code === "ArrowUp" || e.code === "KeyW") moveFrog(0, -1);
      if (e.code === "ArrowDown" || e.code === "KeyS") moveFrog(0, 1);
      if (e.code === "ArrowLeft" || e.code === "KeyA") moveFrog(-1, 0);
      if (e.code === "ArrowRight" || e.code === "KeyD") moveFrog(1, 0);
    }
  });
  document.addEventListener("keyup", (e) => { arcadeKeys[e.code] = false; });
});
