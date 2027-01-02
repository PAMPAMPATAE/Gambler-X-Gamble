import { GAMBLER_ROSTER, SIDE_CARD_VALUES } from "./constants.js?v=33";

export function renderLobby(room, roomId, myId) {
  document.getElementById("lobby-view").classList.remove("hidden");
  document.getElementById("game-view").classList.add("hidden");
  document.getElementById("room-badge").classList.add("hidden");
  const waiting = document.getElementById("waiting-room");
  if (!room) return waiting.classList.add("hidden");
  waiting.classList.remove("hidden");
  document.getElementById("display-room-code").textContent = roomId;
  const list = document.getElementById("player-list");
  list.innerHTML = "";
  const members = Object.entries(room.members || {});
  members.forEach(([id, m]) => {
    const li = document.createElement("li");
    li.textContent = `${m.name}${id === room.hostId ? " (เจ้ามือ)" : ""}${id === myId ? " — คุณ" : ""}`;
    list.appendChild(li);
  });
  document.getElementById("btn-start").classList.toggle("hidden", !(room.hostId === myId && members.length >= 2));
}

export function renderGame(state, roomId, myId, isHost, handlers) {
  document.getElementById("lobby-view").classList.add("hidden");
  document.getElementById("game-view").classList.remove("hidden");
  const badge = document.getElementById("room-badge");
  badge.textContent = `ห้อง: ${roomId}`;
  badge.classList.remove("hidden");

  const activeId = state.playerOrder[state.turnIndex];
  const isMyTurn = state.phase === "playing" && activeId === myId;
  const me = state.players[myId] || state.players[activeId];

  document.getElementById("round-indicator").textContent = `รอบที่ ${state.round}`;
  document.getElementById("deck-counts").textContent =
    `กอง 0–9: ${state.gamblerDeck.length} | ข้างกอง (-1,2,3): ${state.sideDeck.length}`;
  document.getElementById("goal-indicator").textContent = `เป้า: ${state.winCoins} เหรียญ`;

  // Side deck (-1, 2, 3)
  const sideEl = document.getElementById("side-deck-grid");
  sideEl.innerHTML = "";
  SIDE_CARD_VALUES.forEach((val) => {
    const count = state.sideCounts?.[val] ?? 0;
    const btn = document.createElement("button");
    btn.type = "button";
    btn.className = `side-card-btn ${val < 0 ? "neg" : "pos"} ${state.selectedSideValue === val ? "selected" : ""}`;
    btn.innerHTML = `<span>การ์ด ${val > 0 ? `+${val}` : val}</span><span>เหลือ ${count}/4</span>`;
    btn.onclick = () => handlers.onSelectSide(val);
    sideEl.appendChild(btn);
  });

  // Gambler 0-9 roster (4 pcs each reference)
  const rosterEl = document.getElementById("gambler-roster-grid");
  rosterEl.innerHTML = "";
  GAMBLER_ROSTER.forEach((g) => {
    const remaining = state.gamblerDeck.filter((c) => c.rank === g.rank).length;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `gambler-card ${state.selectedGamblerRank === g.rank ? "selected" : ""}`;
    card.style.background = g.bg;
    card.innerHTML = `
      <div class="gambler-top"><span>${g.rank}</span><span>×4</span></div>
      <div class="gambler-name">${g.title}</div>
      <div class="gambler-meta">${g.bonus} • กอง ${remaining}</div>
    `;
    card.onclick = () => handlers.onSelectGambler(g.rank);
    rosterEl.appendChild(card);
  });

  // Players
  const playersEl = document.getElementById("players-grid");
  playersEl.innerHTML = "";
  state.playerOrder.forEach((pid) => {
    const p = state.players[pid];
    const seat = document.createElement("div");
    seat.className = `boss-seat ${pid === activeId ? "active-turn" : ""} ${state.selectedPlayerId === pid ? "selected" : ""}`;
    const handPills = p.hand.map((c) => `<span class="hand-pill">${pid === myId || isHost ? c.rank : "?"}</span>`).join("");
    const modPills = p.modifiers.map((m) => `<span class="mod-pill">${m > 0 ? `+${m}` : m}</span>`).join("");
    seat.innerHTML = `
      <div class="boss-head"><span>${p.name}${pid === myId ? " ★" : ""}</span><span>🪙 ${p.coins}</span></div>
      <div class="boss-hand-pills">มือ: ${handPills || "-"}</div>
      <div class="boss-hand-pills">ข้างกอง: ${modPills || "-"}</div>
    `;
    seat.onclick = () => handlers.onSelectPlayer(pid);
    playersEl.appendChild(seat);
  });

  document.getElementById("turn-status").textContent =
    `${isMyTurn ? "🟢 ตาของคุณ" : `ตา: ${state.players[activeId]?.name}`} — เป้าหมายแปะการ์ดข้างกอง: ${state.players[state.selectedPlayerId]?.name || "-"}`;

  // My hand
  const handBar = document.getElementById("hand-bar");
  handBar.innerHTML = "";
  (me?.hand || []).forEach((c) => {
    const b = document.createElement("button");
    b.type = "button";
    b.className = "hand-card-btn";
    b.textContent = `ลงไพ่ ${c.rank} (${c.title})`;
    b.disabled = !isMyTurn;
    b.onclick = () => handlers.onPlayHandCard(c.id);
    handBar.appendChild(b);
  });

  const drawBtn = document.getElementById("btn-draw-gambler");
  drawBtn.disabled = !isMyTurn || state.gamblerDeck.length === 0;
  drawBtn.onclick = handlers.onDrawGambler;

  const attachBtn = document.getElementById("btn-attach-side");
  attachBtn.disabled = !isMyTurn || !state.selectedPlayerId || (state.sideCounts?.[state.selectedSideValue] ?? 0) <= 0;
  attachBtn.onclick = () => handlers.onAttachSide(state.selectedPlayerId, state.selectedSideValue);

  const resolveBtn = document.getElementById("btn-resolve");
  resolveBtn.disabled = state.phase !== "playing" || !isHost;
  resolveBtn.onclick = handlers.onResolve;

  document.getElementById("game-log").innerHTML = state.log.slice(0, 12).map((l) => `<div>• ${l}</div>`).join("");

  const overlay = document.getElementById("modal-overlay");
  const box = document.getElementById("modal-content");
  if (state.phase === "gameover") {
    overlay.classList.remove("hidden");
    const rows = state.playerOrder.map((id) => state.players[id]).sort((a, b) => b.coins - a.coins)
      .map((p) => `<div>${state.winnerIds.includes(p.id) ? "👑 " : ""}${p.name}: ${p.coins} เหรียญ</div>`).join("");
    box.innerHTML = `<h3>🏁 สรุปภารกิจปิดคาสิโน</h3>${rows}<button id="btn-reload" class="btn primary">เล่นใหม่</button>`;
    document.getElementById("btn-reload")?.addEventListener("click", () => location.reload());
  } else {
    overlay.classList.add("hidden");
  }
}
