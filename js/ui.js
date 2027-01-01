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
  document.getElementById("btn-start").classList.toggle("hidden", !(room.hostId === myId && members.length >= 3));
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
  document.getElementById("phase-indicator").textContent = isMyTurn ? "🟢 ตาคุณส่งนักพนัน" : `รอ: ${state.players[activeId]?.name}`;
  document.getElementById("goal-indicator").textContent = `เป้า: ${state.winCoins} เหรียญ`;

  const tablesEl = document.getElementById("tables-grid");
  tablesEl.innerHTML = "";
  state.tables.forEach((t, idx) => {
    const div = document.createElement("div");
    div.className = `casino-table ${state.selectedTableIndex === idx ? "selected" : ""}`;
    const chips = t.entries.map((e) => `<span class="proxy-chip">${e.ownerName}: ${e.faceDown ? "❓" : e.card.label}</span>`).join("");
    div.innerHTML = `<div class="casino-table-head"><span>${t.name}</span><span>🪙 ${t.coins}</span></div><div>${chips || "ยังไม่มีนักพนัน"}</div>`;
    div.onclick = () => handlers.onSelectTable(idx);
    tablesEl.appendChild(div);
  });

  const playersEl = document.getElementById("players-grid");
  playersEl.innerHTML = state.playerOrder.map((id) => {
    const p = state.players[id];
    return `<div class="boss-card"><span>${p.name}${id === myId ? " ★" : ""}</span><span>🪙 ${p.coins}/${state.winCoins}</span></div>`;
  }).join("");

  const handBar = document.getElementById("hand-bar");
  handBar.innerHTML = "";
  (me?.hand || []).forEach((c) => {
    const b = document.createElement("button");
    b.className = "card-pick";
    b.textContent = `ส่ง ${c.label}`;
    b.disabled = !isMyTurn;
    b.onclick = () => handlers.onHire(state.selectedTableIndex, c.id);
    handBar.appendChild(b);
  });

  const challengeBtn = document.getElementById("btn-challenge");
  challengeBtn.disabled = state.phase !== "playing" || !state.tables[state.selectedTableIndex]?.entries?.length;
  challengeBtn.onclick = () => handlers.onChallenge(state.selectedTableIndex);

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
