import { CASINO_SECTORS } from "./constants.js?v=31";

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
    li.textContent = `${m.name}${id === room.hostId ? " (หัวหน้าชุด)" : ""}${id === myId ? " — คุณ" : ""}`;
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
  const toCall = Math.max(0, state.currentBet - (me?.bet || 0));
  const currentRound = Math.min(state.round, state.maxRounds);
  const sectorName = CASINO_SECTORS[(currentRound - 1) % CASINO_SECTORS.length];

  document.getElementById("round-indicator").textContent = `ด่านที่ ${currentRound} / ${state.maxRounds}`;
  document.getElementById("sector-indicator").textContent = `โซน: ${sectorName}`;
  document.getElementById("pot-indicator").textContent = `กองกลาง: ${state.pot} 🪙`;
  document.getElementById("turn-indicator").textContent =
    state.phase === "playing"
      ? (isMyTurn ? "🟢 ตาของคุณ" : `รอ: ${state.players[activeId]?.name}`)
      : "สรุปผลด่าน";

  const heatPips = document.getElementById("heat-pips");
  heatPips.innerHTML = Array.from({ length: state.maxHeat || 5 }, (_, i) =>
    `<span class="heat-pip ${i < (state.heat || 0) ? "on" : ""}"></span>`
  ).join("");

  const tipsterName = state.tipsterId && state.players[state.tipsterId] ? state.players[state.tipsterId].name : "กองกลาง";
  document.getElementById("tipster-badge").textContent = `🐈 สายข่าว: ${tipsterName}`;

  const grid = document.getElementById("players-grid");
  grid.innerHTML = "";

  state.playerOrder.forEach((pid) => {
    const p = state.players[pid];
    const isMe = pid === myId;
    const revealCard = isMe || state.phase === "showdown" || state.phase === "gameover";
    const cardLabel = p.busted ? "OUT" : p.folded ? "FOLD" : revealCard ? (p.card?.label || "?") : "?";
    const isX = revealCard && p.card?.isX && !p.folded && !p.busted;

    const seat = document.createElement("div");
    seat.className = `player-seat ${pid === activeId && state.phase === "playing" ? "active-turn" : ""} ${p.folded ? "folded" : ""} ${p.busted ? "busted" : ""}`;

    const statusTag = p.busted
      ? `<span class="seat-status folded">หมดตัว</span>`
      : p.folded
      ? `<span class="seat-status folded">หมอบ</span>`
      : p.allIn
      ? `<span class="seat-status allin">ALL-IN</span>`
      : `<span class="seat-status">${isMe ? "คุณ" : "ลุยอยู่"}</span>`;

    seat.innerHTML = `
      <div class="seat-top">
        <div>
          <div class="seat-name">${p.name}</div>
          <div class="seat-role">${p.role || "สายลับ"}</div>
        </div>
        ${statusTag}
      </div>
      <div class="card-display ${!revealCard || p.folded || p.busted ? "hidden-card" : ""} ${isX ? "x-card" : ""}">
        <div>${cardLabel}</div>
        ${isX ? `<div class="card-sub">แพ้เฉพาะเลข 1</div>` : ""}
      </div>
      <div class="seat-stats">
        <span class="chip-count">🪙 ${p.chips}</span>
        <span class="bet-count">ลงแล้ว ${p.bet}</span>
      </div>
    `;
    grid.appendChild(seat);
  });

  document.getElementById("action-info").textContent = isMyTurn
    ? `เดิมพันสูงสุด ${state.currentBet} 🪙 (ต้องลงเพิ่ม ${toCall} 🪙 เพื่อตาม)`
    : "รอเพื่อนร่วมทีมตัดสินใจ...";

  const canAct = isMyTurn && !me.folded && !me.busted && !me.allIn;
  const bindBtn = (id, fn, disabled) => {
    const el = document.getElementById(id);
    if (!el) return;
    el.disabled = !canAct || disabled;
    el.onclick = fn;
  };
  bindBtn("btn-fold", () => handlers.onAction("fold"), false);
  bindBtn("btn-call", () => handlers.onAction("call"), false);
  bindBtn("btn-raise-1", () => handlers.onAction("raise", 1), me.chips <= toCall);
  bindBtn("btn-raise-3", () => handlers.onAction("raise", 3), me.chips <= toCall + 2);
  bindBtn("btn-allin", () => handlers.onAction("allin"), me.chips <= 0);

  document.getElementById("game-log").innerHTML = state.log.slice(0, 12).map((l) => `<div>• ${l}</div>`).join("");

  const overlay = document.getElementById("modal-overlay");
  const box = document.getElementById("modal-content");
  if (state.phase === "showdown" && state.lastRoundSummary) {
    overlay.classList.remove("hidden");
    const s = state.lastRoundSummary;
    box.innerHTML = `
      <h3>🃏 เปิดไพ่ด่านที่ ${s.round} — กองกลาง ${s.pot} 🪙</h3>
      ${s.giantKiller ? `<div style="color:#fde047;font-weight:800;">⚡ Giant Killer! เลข 1 ล้มไพ่ X ได้!</div>` : ""}
      ${s.lockdownPenalty ? `<div style="color:#f87171;font-weight:800;">🚨 คาสิโนล็อกดาวน์! ทุกคนเสียค่าหนี ${s.lockdownPenalty} 🪙</div>` : ""}
      ${s.rows.map((r) => `<div class="showdown-row ${r.isWinner ? "winner" : ""}"><span>${r.isWinner ? "🏆 " : ""}${r.name}</span><span>ไพ่: ${r.card} | เหลือ ${r.chips} 🪙</span></div>`).join("")}
      ${isHost ? `<button id="btn-next-round" class="btn primary">บุกด่านถัดไป</button>` : `<div class="action-info">รอหัวหน้าชุดเริ่มด่านถัดไป...</div>`}
    `;
    document.getElementById("btn-next-round")?.addEventListener("click", handlers.onNextRound);
  } else if (state.phase === "gameover") {
    overlay.classList.remove("hidden");
    const rows = state.playerOrder
      .map((id) => state.players[id])
      .sort((a, b) => b.chips - a.chips)
      .map((p) => `<div class="showdown-row ${state.winnerIds.includes(p.id) ? "winner" : ""}"><span>${state.winnerIds.includes(p.id) ? "👑 " : ""}${p.name}</span><span>${p.chips} 🪙</span></div>`)
      .join("");
    box.innerHTML = `<h3>🏁 สรุปผลภารกิจปิดคาสิโน</h3>${rows}<button id="btn-back-lobby" class="btn secondary">กลับหน้าแรก</button>`;
    document.getElementById("btn-back-lobby")?.addEventListener("click", () => location.reload());
  } else {
    overlay.classList.add("hidden");
  }
}
