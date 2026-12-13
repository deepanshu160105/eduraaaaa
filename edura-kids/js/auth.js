/* ========= Edura Kids — Local Parent & Kid Login System (Zero-DB, localStorage) ========= */

const ACCOUNTS_KEY = "edura_accounts";
const SESSION_KEY = "edura_session";
let newKidAvatar = AVATARS[0];
let pendingPinKidId = null;

function localHash(str) {
  let h = 2166136261;
  const s = "edura:" + String(str || "");
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

function generateFamilyCode() {
  return "KIDO-" + String(Math.floor(1000 + Math.random() * 9000));
}

function loadAccounts() {
  try {
    const raw = localStorage.getItem(ACCOUNTS_KEY);
    if (raw) {
      const acc = JSON.parse(raw);
      acc.kids = acc.kids || [];
      return acc;
    }
  } catch (e) { /* ignore */ }

  // One-time migration from legacy single-profile edura_state
  const acc = { parent: null, kids: [], activeKidId: null };
  try {
    const legacy = localStorage.getItem("edura_state");
    if (legacy) {
      const parsed = JSON.parse(legacy);
      if (parsed && parsed.name) {
        const id = "kid_" + Date.now();
        localStorage.setItem("edura_kid_" + id, JSON.stringify(normalizeState(parsed)));
        acc.kids.push({ id, name: parsed.name, avatar: parsed.avatar || "🦄", pinHash: null, createdAt: Date.now() });
        acc.activeKidId = id;
      }
    }
  } catch (e) { /* ignore */ }
  saveAccounts(acc);
  return acc;
}

function saveAccounts(acc) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(acc));
}

function getSession() {
  try { return JSON.parse(sessionStorage.getItem(SESSION_KEY) || "null"); }
  catch (e) { return null; }
}
function setSession(sess) {
  if (sess) sessionStorage.setItem(SESSION_KEY, JSON.stringify(sess));
  else sessionStorage.removeItem(SESSION_KEY);
}
function canAccessParent() {
  const s = getSession();
  return !!(s && s.role === "parent");
}
function logoutLocalSession() {
  setSession(null);
  pendingPinKidId = null;
}

function syncActiveKidMeta() {
  const acc = loadAccounts();
  if (!acc.activeKidId) return;
  const kid = acc.kids.find((k) => k.id === acc.activeKidId);
  if (kid && (kid.name !== state.name || kid.avatar !== state.avatar)) {
    kid.name = state.name || kid.name;
    kid.avatar = state.avatar || kid.avatar;
    saveAccounts(acc);
  }
}

function activateKidProfile(kidId) {
  const acc = loadAccounts();
  acc.activeKidId = kidId;
  saveAccounts(acc);
  state = loadState(kidId);
  roadmapCache = null;
  if (typeof applyTheme === "function") applyTheme(state.shop?.theme || "default");
  if (typeof updateSfxBtn === "function") updateSfxBtn();
  updateHUD();
}

function createKidProfile({ name, avatar, pin }) {
  const acc = loadAccounts();
  const id = "kid_" + Date.now() + "_" + Math.floor(Math.random() * 1000);
  const kidState = normalizeState({ name, avatar: avatar || "🦄" });
  localStorage.setItem("edura_kid_" + id, JSON.stringify(kidState));
  acc.kids.push({
    id,
    name,
    avatar: avatar || "🦄",
    pinHash: pin ? localHash(pin) : null,
    createdAt: Date.now(),
  });
  acc.activeKidId = id;
  saveAccounts(acc);
  state = loadState(id);
  return id;
}

/* ---------- Welcome / Login UI ---------- */
function switchAuthTab(tab) {
  document.querySelectorAll(".auth-tab").forEach((b) => b.classList.toggle("active", b.dataset.auth === tab));
  $("auth-kid-pane").classList.toggle("hidden", tab !== "kid");
  $("auth-parent-pane").classList.toggle("hidden", tab !== "parent");
  $("kid-auth-msg").textContent = "";
  $("parent-auth-msg").textContent = "";
}

function renderWelcomeAuth() {
  const acc = loadAccounts();

  // Kid profile list
  const wrap = $("kid-profiles-wrap");
  const list = $("kid-profile-list");
  const signupBox = $("kid-signup-box");
  $("kid-pin-box").classList.add("hidden");
  pendingPinKidId = null;

  if (acc.kids.length > 0) {
    wrap.classList.remove("hidden");
    signupBox.classList.add("hidden");
    $("btn-toggle-new-kid").classList.remove("hidden");
    list.innerHTML = "";
    acc.kids.forEach((k) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "kid-prof-card";
      btn.innerHTML = `<span>${k.avatar}</span><b>${escapeHtml(k.name)}</b><small>${k.pinHash ? "🔒 PIN" : "Tap to Play"}</small>`;
      btn.onclick = () => onKidCardClick(k);
      list.appendChild(btn);
    });
  } else {
    wrap.classList.add("hidden");
    signupBox.classList.remove("hidden");
    $("btn-toggle-new-kid").classList.add("hidden");
  }

  // Parent create vs login
  const hasParent = !!acc.parent;
  $("parent-create-box").classList.toggle("hidden", hasParent);
  $("parent-login-box").classList.toggle("hidden", !hasParent);
  if (hasParent) {
    $("parent-welcome-back").textContent = `Welcome back, ${acc.parent.name}! Sign in to view your kids' progress.`;
  }
}

function onKidCardClick(kid) {
  $("kid-auth-msg").textContent = "";
  if (!kid.pinHash) {
    loginAsKid(kid.id);
    return;
  }
  pendingPinKidId = kid.id;
  $("kid-pin-prompt").textContent = `Enter PIN for ${kid.avatar} ${kid.name}:`;
  $("inp-login-pin").value = "";
  $("kid-pin-box").classList.remove("hidden");
  $("inp-login-pin").focus();
}

function loginAsKid(kidId) {
  activateKidProfile(kidId);
  touchStreak();
  saveState();
  updateHUD();
  setSession({ role: "kid", kidId });
  homeScreen = "home";
  navStack = [];
  if (typeof playSfx === "function") playSfx("correct");
  showScreen("home");
}

function initLocalAuth() {
  // Build avatar picker for New Kid form
  const grid = $("avatar-grid");
  grid.innerHTML = "";
  AVATARS.forEach((a) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "avatar-opt" + (a === newKidAvatar ? " selected" : "");
    b.textContent = a;
    b.onclick = () => {
      grid.querySelectorAll(".avatar-opt").forEach((x) => x.classList.remove("selected"));
      b.classList.add("selected");
      newKidAvatar = a;
    };
    grid.appendChild(b);
  });

  // Tabs
  document.querySelectorAll(".auth-tab").forEach((t) => {
    t.onclick = () => switchAuthTab(t.dataset.auth);
  });

  $("btn-toggle-new-kid").onclick = () => {
    $("kid-signup-box").classList.toggle("hidden");
    $("kid-pin-box").classList.add("hidden");
  };

  // PIN login verify
  const verifyKidPin = () => {
    const acc = loadAccounts();
    const kid = acc.kids.find((k) => k.id === pendingPinKidId);
    if (!kid) return;
    const pin = $("inp-login-pin").value.trim();
    if (localHash(pin) !== kid.pinHash) {
      if (typeof playSfx === "function") playSfx("wrong");
      $("kid-auth-msg").textContent = "❌ Incorrect PIN — please try again!";
      return;
    }
    loginAsKid(kid.id);
  };
  $("btn-kid-pin-go").onclick = verifyKidPin;
  $("inp-login-pin").addEventListener("keydown", (e) => { if (e.key === "Enter") verifyKidPin(); });
  $("btn-kid-pin-cancel").onclick = () => {
    pendingPinKidId = null;
    $("kid-pin-box").classList.add("hidden");
  };

  // Create new kid profile
  $("btn-kid").onclick = () => {
    const name = $("inp-name").value.trim();
    const pin = $("inp-kid-pin").value.trim();
    const fCode = $("inp-family-code").value.trim().toUpperCase();
    if (!name) {
      $("kid-auth-msg").textContent = "Please enter the child's name first! 😊";
      $("inp-name").focus();
      return;
    }
    if (pin && pin.length < 4) {
      $("kid-auth-msg").textContent = "Kid PIN should be at least 4 digits (or leave empty)!";
      return;
    }
    const acc = loadAccounts();
    if (fCode && acc.parent && fCode !== acc.parent.familyCode) {
      $("kid-auth-msg").textContent = "❌ Family Code doesn't match the Parent account on this device.";
      return;
    }
    const kidId = createKidProfile({ name, avatar: newKidAvatar, pin });
    $("inp-name").value = "";
    $("inp-kid-pin").value = "";
    $("inp-family-code").value = "";
    loginAsKid(kidId);
  };

  // Create Parent account
  $("btn-parent-create").onclick = () => {
    const name = $("p-name").value.trim() || "Parent";
    const username = $("p-user").value.trim().toLowerCase();
    const pass = $("p-pass").value;
    if (!username || pass.length < 4) {
      $("parent-auth-msg").textContent = "Enter a username and a password/PIN of at least 4 characters.";
      return;
    }
    const acc = loadAccounts();
    acc.parent = {
      name,
      username,
      passHash: localHash(pass),
      familyCode: generateFamilyCode(),
    };
    saveAccounts(acc);
    $("p-pass").value = "";
    enterParentDashboard(acc);
  };

  // Parent Sign In
  const doParentLogin = () => {
    const acc = loadAccounts();
    if (!acc.parent) return;
    const username = $("p-login-user").value.trim().toLowerCase();
    const pass = $("p-login-pass").value;
    if (username !== acc.parent.username || localHash(pass) !== acc.parent.passHash) {
      if (typeof playSfx === "function") playSfx("wrong");
      $("parent-auth-msg").textContent = "❌ Wrong username or password/PIN.";
      return;
    }
    $("p-login-pass").value = "";
    enterParentDashboard(acc);
  };
  $("btn-parent-login").onclick = doParentLogin;
  $("p-login-pass").addEventListener("keydown", (e) => { if (e.key === "Enter") doParentLogin(); });

  // Import Family Backup
  $("btn-import-welcome").onclick = () => $("inp-import-file").click();
  $("inp-import-file").onchange = (e) => {
    const file = e.target.files?.[0];
    if (file) importFamilyBackup(file);
    e.target.value = "";
  };

  renderWelcomeAuth();

  // Keep active tab session across page refresh (cleared on Logout or tab close)
  const sess = getSession();
  if (sess && sess.role === "parent" && loadAccounts().parent) {
    enterParentDashboard(loadAccounts());
  } else if (sess && sess.role === "kid" && loadAccounts().kids.some((k) => k.id === sess.kidId)) {
    loginAsKid(sess.kidId);
  }
}

function enterParentDashboard(acc) {
  setSession({ role: "parent", username: acc.parent.username });
  homeScreen = "parent";
  navStack = [];
  if (acc.kids.length && !acc.activeKidId) {
    activateKidProfile(acc.kids[0].id);
  } else if (acc.activeKidId && acc.kids.some((k) => k.id === acc.activeKidId)) {
    activateKidProfile(acc.activeKidId);
  } else {
    state = normalizeState({});
    updateHUD();
  }
  if (typeof playSfx === "function") playSfx("correct");
  showScreen("parent");
}

/* ---------- Parent Dashboard: Child Switcher + Add Child + Backup ---------- */
function renderParentFamilyBar() {
  const bar = $("parent-family-bar");
  if (!bar) return;
  const acc = loadAccounts();
  const parentName = acc.parent ? acc.parent.name : "Parent";
  const familyCode = acc.parent ? acc.parent.familyCode : "LOCAL";

  bar.innerHTML = `
    <div class="family-top">
      <div><b>👋 ${escapeHtml(parentName)}'s Family Hub</b> · <span class="family-code-pill">🏠 Family Code: ${familyCode}</span></div>
      <div class="family-chips">
        <button class="chip" id="btn-export-backup" type="button">💾 Export Backup</button>
        <button class="chip" id="btn-import-parent" type="button">📂 Import Backup</button>
      </div>
    </div>
    <div class="family-chips" id="kid-switcher-row">
      <span><b>👧👦 Viewing Child:</b></span>
      ${acc.kids.length
        ? acc.kids.map((k) => `<button class="chip kid-switch-chip ${k.id === acc.activeKidId ? "active" : ""}" data-switch-kid="${k.id}" type="button">${k.avatar} ${escapeHtml(k.name)}</button>`).join("")
        : `<small style="color:var(--muted)">No child profiles yet — add one below!</small>`}
      <button class="chip" id="btn-show-add-child" type="button">➕ Add Child</button>
    </div>
    <div class="add-child-form ${acc.kids.length ? "hidden" : ""}" id="add-child-form">
      <input id="pc-kid-name" type="text" maxlength="14" placeholder="Child's name..." />
      <input id="pc-kid-pin" type="password" inputmode="numeric" maxlength="6" placeholder="4-digit PIN (optional)" />
      <select id="pc-kid-av">${AVATARS.map((a) => `<option value="${a}">${a}</option>`).join("")}</select>
      <button class="btn btn-sm" id="pc-kid-add" type="button">✅ Save Child</button>
    </div>`;

  bar.querySelectorAll("[data-switch-kid]").forEach((b) => {
    b.onclick = () => {
      activateKidProfile(b.dataset.switchKid);
      renderParent();
    };
  });
  $("btn-show-add-child").onclick = () => $("add-child-form").classList.toggle("hidden");
  $("pc-kid-add").onclick = () => {
    const name = $("pc-kid-name").value.trim();
    const pin = $("pc-kid-pin").value.trim();
    const avatar = $("pc-kid-av").value;
    if (!name) return;
    createKidProfile({ name, avatar, pin });
    if (typeof playSfx === "function") playSfx("correct");
    renderParent();
  };
  $("btn-export-backup").onclick = exportFamilyBackup;
  $("btn-import-parent").onclick = () => $("inp-import-file").click();
}

function exportFamilyBackup() {
  const acc = loadAccounts();
  const profiles = {};
  acc.kids.forEach((k) => {
    const raw = localStorage.getItem("edura_kid_" + k.id);
    if (raw) profiles[k.id] = JSON.parse(raw);
  });
  const payload = { version: 1, exportedAt: new Date().toISOString(), accounts: acc, profiles };
  const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = `edura-family-backup-${todayStr()}.json`;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}

function importFamilyBackup(file) {
  const reader = new FileReader();
  reader.onload = () => {
    try {
      const data = JSON.parse(String(reader.result || "{}"));
      if (!data.accounts || !Array.isArray(data.accounts.kids)) throw new Error("Invalid backup file");
      saveAccounts(data.accounts);
      Object.entries(data.profiles || {}).forEach(([id, prof]) => {
        localStorage.setItem("edura_kid_" + id, JSON.stringify(normalizeState(prof)));
      });
      if (data.accounts.activeKidId) activateKidProfile(data.accounts.activeKidId);
      if (typeof playSfx === "function") playSfx("win");
      renderWelcomeAuth();
      if ($("screen-parent").classList.contains("active")) renderParent();
      $("kid-auth-msg").textContent = "✅ Family backup restored!";
      $("parent-auth-msg").textContent = "✅ Family backup restored! Sign in above.";
    } catch (e) {
      if (typeof playSfx === "function") playSfx("wrong");
      $("kid-auth-msg").textContent = "❌ Could not read backup file.";
      $("parent-auth-msg").textContent = "❌ Could not read backup file.";
    }
  };
  reader.readAsText(file);
}
