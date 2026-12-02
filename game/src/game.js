// The Lexicon Lighthouse — game logic, written from the design spec for this entry.
// Flow: title -> play (30 story levels or Endless Fog) -> level-complete -> next.
// Core twist: fogged letters are hidden from the rack and must be guessed from the
// riddle clue; the last letter of each solved word chains into the next level.

import { KEEPERS, LEVELS, CHARMS, ENDLESS, CHAPTER_OF_LEVEL, CHAPTER_NAMES } from "./data.js";

const $ = (id) => document.getElementById(id);
const shuffle = (arr) => { const a = [...arr]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- state ----------
const state = {
  mode: "story", levelIndex: 0, score: 0, streak: 0, bestStreak: 0,
  placed: [],           // letters placed in slots ("" = empty)
  rack: [],             // { ch, used, decoy } rack tiles
  revealed: new Set(),  // fogged indices the player has revealed
  charms: {},           // charm id -> count owned
  streakShield: false,  // onyx/ruby charm active
  doubleScore: false,   // pearl/moon/jade charm active this level
  timer: null, timeLeft: 0, chainLetter: "", endlessWords: [], endlessIndex: 0,
};

function loadBest() {
  try { return JSON.parse(localStorage.getItem("lexicon-lighthouse-best") || '{"score":0,"level":0}'); }
  catch { return { score: 0, level: 0 }; }
}
function saveBest() {
  const b = loadBest();
  b.score = Math.max(b.score, state.score);
  b.level = Math.max(b.level, state.mode === "story" ? state.levelIndex : 30);
  try { localStorage.setItem("lexicon-lighthouse-best", JSON.stringify(b)); } catch {}
  $("best-score").textContent = b.score; $("best-level").textContent = b.level;
}
function freshCharms() { const c = {}; for (const ch of CHARMS) c[ch.id] = ch.start; return c; }
state.charms = freshCharms();

function show(id) { for (const s of ["screen-title", "screen-play", "screen-done"]) $(s).classList.toggle("hidden", s !== id); }
function msg(text, kind) { const m = $("msg"); m.textContent = text; m.className = "msg" + (kind ? " " + kind : ""); }

// ---------- level setup ----------
function currentLevel() {
  if (state.mode === "endless") {
    const [word, clue] = state.endlessWords[state.endlessIndex];
    return { word, clue, fogged: word.length > 5 ? [Math.floor(word.length / 2)] : [], timed: 0 };
  }
  return LEVELS[state.levelIndex];
}

function startGame(mode) {
  state.mode = mode; state.score = 0; state.streak = 0; state.bestStreak = 0;
  state.levelIndex = 0; state.chainLetter = ""; state.charms = freshCharms();
  state.streakShield = false; state.doubleScore = false;
  if (mode === "endless") { state.endlessWords = shuffle(ENDLESS); state.endlessIndex = 0; }
  loadLevel();
}

function loadLevel() {
  const lv = currentLevel();
  const keeper = KEEPERS[state.mode === "endless" ? 6 : CHAPTER_OF_LEVEL(state.levelIndex)];
  const chainNote = state.chainLetter ? ` ⛓️ Chain: the last letter of the last word, “${state.chainLetter}”, lights your first slot.` : "";
  $("hud-level").textContent = state.mode === "endless" ? state.endlessIndex + 1 : state.levelIndex + 1;
  $("hud-chapter").textContent = state.mode === "endless" ? "Endless Fog" : `Chapter ${CHAPTER_OF_LEVEL(state.levelIndex) + 1} — ${CHAPTER_NAMES[CHAPTER_OF_LEVEL(state.levelIndex)]}`;
  $("hud-score").textContent = state.score;
  $("hud-streak").textContent = state.streak;
  $("hud-progress").style.width = `${state.mode === "endless" ? Math.min(100, (state.endlessIndex + 1) * 2) : ((state.levelIndex + 1) / 30) * 100}%`;
  $("keeper-avatar").textContent = keeper.emoji;
  $("keeper-line").innerHTML = `<b>${keeper.name}</b> — ${keeper.role}. ${keeper.line}${chainNote}`;
  $("clue").innerHTML = `${lv.clue}<small>${lv.word.length} letters · ${lv.fogged.length ? lv.fogged.length + " letter" + (lv.fogged.length > 1 ? "s are" : " is") + " fogged — guess from the clue" : "no fogged letters"} · tap rack letters to fill the slots, tap a slot to take a letter back</small>`;

  // Build the rack: answer letters (minus fogged ones, which the player types by guessing)
  // plus 2 decoy letters, shuffled. Fogged slots start filled with "?" and can be typed.
  state.placed = lv.word.split("").map((ch, i) => (lv.fogged.includes(i) ? "?" : ""));
  state.revealed = new Set();
  const visible = lv.word.split("").filter((_, i) => !lv.fogged.includes(i));
  const decoys = shuffle("BCDFGHJKMNPQRSTVWXZ".split("")).slice(0, 2);
  state.rack = shuffle([...visible, ...decoys]).map((ch) => ({ ch, used: false, decoy: decoys.includes(ch) }));
  // Chain: first slot pre-lit by the previous word's last letter
  if (state.chainLetter && !lv.fogged.includes(0)) {
    const idx = state.rack.findIndex((t) => !t.used && t.ch === state.chainLetter);
    if (idx >= 0) { state.rack[idx].used = true; state.placed[0] = state.chainLetter; }
  }
  renderSlots(); renderRack(); msg("");
  $("charm-row").classList.add("hidden");
  startTimer(lv.timed || 0);
  show("screen-play");
}

function renderSlots() {
  const lv = currentLevel();
  const box = $("slots"); box.innerHTML = "";
  lv.word.split("").forEach((ch, i) => {
    const d = document.createElement("div");
    d.className = "slot" + (state.placed[i] && state.placed[i] !== "?" ? " filled" : "") + (state.placed[i] === "?" ? " fogged" : "");
    d.textContent = state.placed[i] || "";
    d.title = state.placed[i] === "?" ? "Fogged letter — click to guess it" : "Click to take this letter back";
    d.onclick = () => {
      if (state.placed[i] === "?") { guessFogged(i); return; }
      if (!state.placed[i]) return;
      const tile = state.rack.find((t) => t.used && t.ch === state.placed[i]);
      if (tile) tile.used = false;
      state.placed[i] = "";
      renderSlots(); renderRack();
    };
    box.appendChild(d);
  });
}

function renderRack() {
  const box = $("rack"); box.innerHTML = "";
  state.rack.forEach((t) => {
    const d = document.createElement("div");
    d.className = "tile" + (t.used ? " used" : "") + (t.decoy ? " decoy" : "");
    d.textContent = t.ch;
    d.onclick = () => {
      const i = state.placed.findIndex((p) => p === "");
      if (i < 0 || t.used) return;
      t.used = true; state.placed[i] = t.ch;
      renderSlots(); renderRack();
    };
    box.appendChild(d);
  });
}

function guessFogged(i) {
  const lv = currentLevel();
  const guess = (prompt(`Fogged letter #${i + 1} — what letter does the clue point to? (A–Z)`, "") || "").toUpperCase().trim();
  if (!/^[A-Z]$/.test(guess)) { msg("Type a single letter, A–Z.", "bad"); return; }
  if (guess === lv.word[i]) { state.placed[i] = guess; state.revealed.add(i); msg(`🌟 “${guess}” — the fog lifts! That letter is right.`, "good"); }
  else { msg(`🌫️ “${guess}” is not the letter — the fog keeps its secret. Try again.`, "bad"); }
  renderSlots();
}

// ---------- timer (storm levels) ----------
function startTimer(seconds) {
  clearInterval(state.timer);
  const el = $("hud-timer");
  if (!seconds) { el.textContent = "🌤️ Calm seas — no clock"; el.classList.remove("low"); return; }
  state.timeLeft = seconds;
  const tick = () => {
    el.textContent = `⛈️ Storm clock: ${state.timeLeft}s`;
    el.classList.toggle("low", state.timeLeft <= 15);
    if (state.timeLeft <= 0) {
      clearInterval(state.timer);
      failLevel("⏰ The storm clock ran out — the fog swallowed the word. Try the level again.");
    }
    state.timeLeft--;
  };
  tick(); state.timer = setInterval(tick, 1000);
}

// ---------- submit / scoring ----------
function submitWord() {
  const lv = currentLevel();
  if (state.placed.some((p) => p === "" || p === "?")) { msg("Fill every slot first — fogged letters need a guess (click the “?”).", "bad"); return; }
  const guess = state.placed.join("");
  if (guess === lv.word) {
    clearInterval(state.timer);
    const base = lv.word.length * 10;
    const timeBonus = lv.timed ? Math.max(0, state.timeLeft) * 2 : 10;
    let pts = (base + timeBonus) * (1 + Math.min(state.streak, 5) * 0.1);
    if (state.doubleScore) { pts *= 2; state.doubleScore = false; }
    pts = Math.round(pts);
    state.score += pts; state.streak++; state.bestStreak = Math.max(state.bestStreak, state.streak);
    state.chainLetter = lv.word[lv.word.length - 1];
    // Earn a charm every 5 levels from the shop stock
    if ((state.levelIndex + 1) % 5 === 0) {
      const buyable = CHARMS.filter((c) => c.cost > 0);
      const gift = buyable[Math.floor(Math.random() * buyable.length)];
      state.charms[gift.id]++; msg(`🎁 The lighthouse gifts you a ${gift.name}!`, "good");
    }
    saveBest();
    levelComplete(pts);
  } else {
    if (state.streakShield) { state.streakShield = false; msg("🛡️ Your Ruby/Onyx charm held — streak protected! That word is wrong, try again.", "bad"); return; }
    state.streak = 0; $("hud-streak").textContent = 0;
    msg(`❌ “${guess}” is not the word. The letters are right there — rearrange them and try again.`, "bad");
  }
}

function failLevel(text) {
  state.streak = 0;
  $("done-title").textContent = "🌫️ Lost in the Fog";
  $("done-body").textContent = text;
  $("done-score").textContent = `Score: ${state.score} · Streak reset`;
  $("btn-next").textContent = "↻ Try Again";
  $("btn-next").onclick = () => loadLevel();
  show("screen-done");
}

function levelComplete(pts) {
  const lv = currentLevel();
  const lastStory = state.mode === "story" && state.levelIndex === LEVELS.length - 1;
  $("done-title").textContent = lastStory ? "🗼 THE LIGHT SHINES AGAIN!" : "💡 Word Lit!";
  $("done-body").innerHTML = lastStory
    ? `You lit all <b>30 levels</b>, won the trust of all <b>7 keepers</b>, and the Lexicon Lighthouse burns bright. Keeper Ivo bows: “The fog will never take our words again — because of you.”`
    : `“<b>${lv.word}</b>” is lit and sailing home. ${lv.fogged.length ? `You even guessed the fogged letter${lv.fogged.length > 1 ? "s" : ""} from the clue alone — fine work.` : "Clean solve, no fog at all."} ${state.chainLetter ? `Its last letter, “${state.chainLetter}”, lights the next level.` : ""}`;
  $("done-score").textContent = `+${pts} points · Total ${state.score} · Streak 🔥 ${state.streak} (best ${state.bestStreak})`;
  $("btn-next").textContent = lastStory ? "🏆 Play Again" : "➡️ Next Level";
  $("btn-next").onclick = () => {
    if (lastStory) { startGame("story"); return; }
    if (state.mode === "endless") { state.endlessIndex = (state.endlessIndex + 1) % state.endlessWords.length; }
    else state.levelIndex++;
    loadLevel();
  };
  show("screen-done");
}

// ---------- charms ----------
function useCharm(id) {
  const ch = CHARMS.find((c) => c.id === id);
  if (!ch || (state.charms[id] || 0) <= 0) { msg("You do not own that charm.", "bad"); return; }
  const lv = currentLevel();
  const apply = {
    reveal: () => { const hidden = lv.fogged.filter((i) => !state.revealed.has(i) && state.placed[i] === "?"); if (!hidden.length) { msg("No fogged letters left to reveal.", "bad"); return false; } const i = hidden[0]; state.placed[i] = lv.word[i]; state.revealed.add(i); renderSlots(); msg(`🔦 The fog lifts: slot ${i + 1} is “${lv.word[i]}”.`, "good"); return true; },
    shuffle: () => { state.rack = shuffle(state.rack); renderRack(); msg("🔀 The rack is shuffled.", "good"); return true; },
    time: () => { if (!lv.timed) { msg("No storm clock on this level — save it for a storm.", "bad"); return false; } state.timeLeft += 30; msg("⏳ +30 seconds on the storm clock.", "good"); return true; },
    score: () => { state.doubleScore = true; msg("⭐ Double points armed for this level!", "good"); return true; },
    decoy: () => { const d = state.rack.find((t) => t.decoy && !t.used); if (!d) { msg("No decoy letters left in the rack.", "bad"); return false; } d.used = true; renderRack(); msg("🕸️ A decoy letter is netted and removed.", "good"); return true; },
    place: () => { const i = state.placed.findIndex((p) => p === ""); if (i < 0) { msg("No empty slot to fill.", "bad"); return false; } const t = state.rack.find((x) => !x.used && x.ch === lv.word[i]); if (!t) { msg("That letter is not in the rack.", "bad"); return false; } t.used = true; state.placed[i] = lv.word[i]; renderSlots(); renderRack(); msg(`✨ The first empty slot fills itself: “${lv.word[i]}”.`, "good"); return true; },
    hint: () => { msg(`💡 Hint: the word begins with “${lv.word[0]}”.`, "good"); return true; },
    streak: () => { state.streakShield = true; msg("🛡️ Streak shield armed — one wrong guess will not break your streak.", "good"); return true; },
  };
  if (apply[ch.effect]()) state.charms[id]--;
  renderCharmRow();
}

function renderCharmRow() {
  const row = $("charm-row"); row.innerHTML = "";
  const owned = CHARMS.filter((c) => (state.charms[c.id] || 0) > 0);
  if (!owned.length) { row.innerHTML = "<p class='center' style='color:var(--dim)'>No charms left. Earn one every 5 levels.</p>"; return; }
  for (const c of owned) {
    const b = document.createElement("button");
    b.className = "small charm"; b.style.margin = "3px";
    b.innerHTML = `<b>${c.name}</b> ×${state.charms[c.id]} — ${c.desc}`;
    b.onclick = () => useCharm(c.id);
    row.appendChild(b);
  }
}

// ---------- rosters ----------
function renderRoster() {
  const el = $("roster"); el.classList.toggle("hidden");
  if (el.classList.contains("hidden")) return;
  el.innerHTML = `<h3 style="margin-top:14px;color:var(--gold)">The 7 Keepers</h3><div class="grid">` +
    KEEPERS.map((k) => `<div class="cell"><b>${k.emoji} ${k.name}</b>${k.role}.<br><i>“${k.line}”</i></div>`).join("") +
    `</div><h3 style="margin-top:14px;color:var(--gold)">The 18 Lantern Charms</h3><div class="grid">` +
    CHARMS.map((c) => `<div class="cell charm"><b>${c.name}</b>${c.desc} · own ${state.charms[c.id] || 0}</div>`).join("") + `</div>`;
}

// ---------- wire up ----------
$("btn-start").onclick = () => startGame("story");
$("btn-endless").onclick = () => startGame("endless");
$("btn-keepers").onclick = renderRoster;
$("btn-charms").onclick = renderRoster;
$("btn-submit").onclick = submitWord;
$("btn-shuffle").onclick = () => { state.rack = shuffle(state.rack); renderRack(); };
$("btn-reveal").onclick = () => {
  if (state.score < 40) { msg("Reveal costs 40 points — you need more light first.", "bad"); return; }
  const lv = currentLevel();
  const hidden = lv.fogged.filter((i) => !state.revealed.has(i) && state.placed[i] === "?");
  if (!hidden.length) { msg("No fogged letters left to reveal.", "bad"); return; }
  state.score -= 40; $("hud-score").textContent = state.score;
  const i = hidden[0]; state.placed[i] = lv.word[i]; state.revealed.add(i);
  renderSlots(); msg(`🔦 The fog lifts: slot ${i + 1} is “${lv.word[i]}” (−40 points).`, "good");
};
$("btn-charm").onclick = () => { const r = $("charm-row"); r.classList.toggle("hidden"); if (!r.classList.contains("hidden")) renderCharmRow(); };
$("btn-quit").onclick = () => { clearInterval(state.timer); saveBest(); show("screen-title"); };
$("btn-replay").onclick = () => loadLevel();
$("btn-home").onclick = () => { clearInterval(state.timer); saveBest(); show("screen-title"); };
document.addEventListener("keydown", (e) => {
  if ($("screen-play").classList.contains("hidden")) return;
  if (e.key === "Enter") { submitWord(); return; }
  // Type a letter to place it straight from the rack (keyboard play).
  if (/^[a-zA-Z]$/.test(e.key) && !e.metaKey && !e.ctrlKey) {
    const ch = e.key.toUpperCase();
    const t = state.rack.find((x) => !x.used && x.ch === ch);
    const i = state.placed.findIndex((p) => p === "");
    if (t && i >= 0) { t.used = true; state.placed[i] = ch; renderSlots(); renderRack(); }
  }
});
saveBest();
