import { SIDE_DECK_VALUES, GAMBLER_ROSTER } from "./constants.js?v=40";
import { getSideStockCounts } from "./game-engine.js?v=42";

function spawnFlyingCoins(transfers) {
  const layer = document.getElementById("coin-flight-layer");
  const bankEl = document.getElementById("bank-indicator");
  const fumbleEl = document.getElementById("fumble-indicator");
  if (!layer || !transfers?.length) return;
  const bankRect = bankEl?.getBoundingClientRect();
  const fumbleRect = fumbleEl?.getBoundingClientRect();
  transfers.forEach((t, tIdx) => {
    const seatEl = document.querySelector(`.boss-seat[data-pid="${t.to}"]`);
    const toRect = seatEl?.getBoundingClientRect();
    const fromRect = t.from === "fumble" ? fumbleRect : bankRect;
    if (!fromRect || !toRect) return;
    const coinCount = Math.min(6, Math.max(1, Number(t.amount) || 1));
    for (let i = 0; i < coinCount; i++) {
      const coin = document.createElement("div");
      coin.className = "flying-coin";
      coin.textContent = "🪙";
      coin.style.setProperty("--from-x", `${fromRect.left + fromRect.width / 2}px`);
      coin.style.setProperty("--from-y", `${fromRect.top + fromRect.height / 2}px`);
      coin.style.setProperty("--to-x", `${toRect.left + toRect.width / 2}px`);
      coin.style.setProperty("--to-y", `${toRect.top + 28}px`);
      coin.style.setProperty("--delay", `${(tIdx * 0.14 + i * 0.09).toFixed(2)}s`);
      coin.style.setProperty("--dur", "0.95s");
      layer.appendChild(coin);
      setTimeout(() => coin.remove(), 1700);
    }
  });
}

let lastAnimatedSummaryRound = null;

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
  const leadId = state.playerOrder[state.leadIndex];
  const isMyTurn = activeId === myId;
  const me = state.players[myId] || state.players[activeId];
  const extra = state.extraDeckCopies ?? 0;
  const sideCap = state.sideCopiesPerValue ?? 4;

  const phaseLabel = {
    setup_draft: "เซ็ตอัป: เลือก Gambler 1–3 (2 ใบ)",
    buy_or_flip: "เฟสซื้อ/พลิก (1 ใบ/เทิร์น)",
    fold_submit: "เฟสหมอบการ์ดข้างกอง",
    lead_adjust: "หัวหน้ารอบปรับ +1 / -1 (1 🪙)",
    round_summary: "สรุปผลรอบ (ดูด้านล่างข้าง Log)",
    gameover: "จบเกม"
  }[state.phase] || state.phase;

  document.getElementById("round-indicator").textContent = `รอบที่ ${state.round}`;
  document.getElementById("phase-indicator").textContent = phaseLabel;
  document.getElementById("bank-indicator").textContent = `แบงก์: ${state.bank} 🪙 • เป้า: ${state.winCoins} 🪙`;
  document.getElementById("fumble-indicator").textContent = `Fumble Stock: ${state.fumbleStock ?? 0} 🪙`;
  document.getElementById("deck-bonus-indicator").textContent = `โบนัสกอง: +${extra} ใบ/ชนิด`;
  document.getElementById("side-stock-title").textContent = `กองข้าง (Side Deck: -1, 0, 1, 2, 3 × ${sideCap} ใบ)`;

  const banner = document.getElementById("phase-banner");
  banner.textContent = state.bannerText || phaseLabel;
  banner.style.animation = "none"; void banner.offsetWidth; banner.style.animation = "phaseSlide 0.55s ease";

  const adjustPanel = document.getElementById("lead-adjust-panel");
  if (state.phase === "lead_adjust") {
    adjustPanel.classList.remove("hidden");
    const isLead = myId === leadId;
    document.getElementById("lead-adjust-status").textContent =
      `ตาของหัวหน้ารอบ: ${state.players[leadId]?.name} (ชิปคุณ: ${me?.coins ?? 0} 🪙)`;
    const plusBtn = document.getElementById("btn-adjust-plus");
    const minusBtn = document.getElementById("btn-adjust-minus");
    const skipBtn = document.getElementById("btn-adjust-skip");
    plusBtn.disabled = !isLead || (me?.coins ?? 0) < 1;
    minusBtn.disabled = !isLead || (me?.coins ?? 0) < 1;
    skipBtn.disabled = !isLead;
    plusBtn.onclick = () => handlers.onLeadAdjust(leadId, 1);
    minusBtn.onclick = () => handlers.onLeadAdjust(leadId, -1);
    skipBtn.onclick = () => handlers.onLeadAdjust(leadId, 0);
  } else adjustPanel.classList.add("hidden");

  const draftPanel = document.getElementById("draft-panel");
  if (state.phase === "setup_draft") {
    draftPanel.classList.remove("hidden");
    const myPicks = state.draftPicks?.[myId] || [];
    document.getElementById("draft-status").textContent =
      `ตาของ ${state.players[activeId]?.name} — คุณเลือกแล้ว: [${myPicks.join(", ") || "-"}]`;
    const choices = document.getElementById("draft-choices");
    choices.innerHTML = "";
    [1, 2, 3].forEach((rank) => {
      const info = GAMBLER_ROSTER.find((g) => g.rank === rank);
      const alreadyPicked = myPicks.includes(rank);
      const btn = document.createElement("button");
      btn.type = "button"; btn.className = `draft-btn ${alreadyPicked ? "picked" : ""}`;
      btn.textContent = `Gambler ${rank} (${info?.title || ""})${alreadyPicked ? " ✓" : ""}`;
      btn.disabled = !isMyTurn || alreadyPicked || myPicks.length >= 2;
      btn.onclick = () => handlers.onDraftGambler(rank);
      choices.appendChild(btn);
    });
  } else draftPanel.classList.add("hidden");

  const counts = getSideStockCounts(state);
  document.getElementById("side-stock-grid").innerHTML = SIDE_DECK_VALUES.map((v) =>
    `<div class="side-pill ${v < 0 ? "neg" : "pos"}">${v > 0 ? `+${v}` : v} • เหลือ ${counts[v] ?? 0}/${sideCap}</div>`
  ).join("");

  const rosterEl = document.getElementById("gambler-roster-grid");
  rosterEl.innerHTML = "";
  GAMBLER_ROSTER.forEach((g) => {
    const cap = g.qty + extra;
    const remaining = state.gamblerDeck.filter((c) => c.rank === g.rank).length;
    const card = document.createElement("button");
    card.type = "button";
    card.className = `gambler-detail-card ${state.selectedGamblerRank === g.rank ? "selected" : ""}`;
    card.style.background = g.bg;
    card.innerHTML = `
      <div class="g-top"><span>${g.rank}</span><span>${g.tag}</span></div>
      <div class="g-title">${g.title}</div>
      <div class="g-stats"><span>ปกติ ${g.normalChips}🪙</span><span>พลิก ${g.instantWinOnFlip ? "WIN!" : `${g.flipChips}🪙`}</span><span>ทุน ${g.cost}🪙</span></div>
      <div class="g-effect">${g.effect}</div>
      <div class="g-stock">ในกอง: ${remaining}/${cap}</div>
    `;
    card.onclick = () => handlers.onSelectGamblerRank(g.rank);
    rosterEl.appendChild(card);
  });

  const playersEl = document.getElementById("players-grid");
  playersEl.innerHTML = "";
  state.playerOrder.forEach((pid, idx) => {
    const p = state.players[pid];
    const isActor = state.phase === "fold_submit"
      ? !p.submittedCard
      : (pid === activeId && ["setup_draft", "buy_or_flip", "lead_adjust"].includes(state.phase));
    const payout = state.lastPayouts?.[pid] || 0;
    const seat = document.createElement("div");
    seat.className = `boss-seat ${isActor ? "active-actor" : ""} ${payout > 0 ? "payout-receiver" : ""}`;
    seat.dataset.pid = pid;
    const gChips = p.gamblers.map((g) =>
      `<button type="button" class="gambler-chip ${g.flipped ? "flipped" : ""}" style="background:${g.bg}" title="${g.effect}">` +
      `G${g.rank} ${g.title} • ${g.flipped ? (g.instantWinOnFlip ? "WIN!" : `พลิก ${g.flipChips}🪙`) : `ปกติ ${g.normalChips}🪙`}</button>`
    ).join("");
    const flipCls = state.simultaneousFlipActive ? "simultaneous-flip" : "";
    const sub = p.submittedCard
      ? `<span class="side-card-chip ${p.submittedCard.revealed ? `revealed ${flipCls}` : "face-down"}">${
          p.submittedCard.revealed ? `เปิด ${p.submittedCard.card.value > 0 ? `+${p.submittedCard.card.value}` : p.submittedCard.card.value}` : "คว่ำอยู่"
        }</span>`
      : `<span class="side-card-chip">ยังไม่ลง</span>`;
    seat.innerHTML = `
      <div class="boss-head">
        <span>${idx === state.leadIndex ? "👑 " : ""}${p.name}${pid === myId ? " ★" : ""}</span>
        <span>${isActor ? `<span class="actor-badge">รอลง/ลงมือ</span> ` : ""}🪙 ${p.coins}</span>
      </div>
      ${payout > 0 ? `<div class="coin-gain-badge">🪙 +${payout}</div>` : ""}
      <div class="chip-row">Gambler: ${gChips || "-"}</div>
      <div class="chip-row">การ์ดรอบนี้: ${sub}</div>
    `;
    seat.querySelectorAll(".gambler-chip").forEach((chipEl, gIdx) => {
      chipEl.onclick = () => handlers.onToggleFlip(pid, p.gamblers[gIdx].id);
    });
    playersEl.appendChild(seat);
  });

  if (state.phase === "round_summary" && state.roundSummary && lastAnimatedSummaryRound !== state.roundSummary.round) {
    lastAnimatedSummaryRound = state.roundSummary.round;
    requestAnimationFrame(() => spawnFlyingCoins(state.lastTransfers || []));
  }

  const meSeat = state.players[myId];
  const leadSubmitted = Boolean(state.players[leadId]?.submittedCard);
  const canSubmitMine = state.phase === "fold_submit"
    && Boolean(meSeat)
    && !meSeat.submittedCard
    && (myId === leadId || leadSubmitted);

  document.getElementById("turn-status").textContent = state.phase === "fold_submit"
    ? (meSeat?.submittedCard
      ? `✅ คุณหมอบการ์ดแล้ว — รอผู้เล่นที่เหลือ`
      : (!leadSubmitted && myId !== leadId
        ? `⏳ รอ ${state.players[leadId]?.name} เปิดการ์ดข้างกองก่อน`
        : `🟢 ถึงคิวคุณหมอบการ์ดข้างกอง! มือคุณมี ${(meSeat?.hand || []).map((c) => `[${c.value}]`).join(" ")}`))
    : `${isMyTurn ? "🟢 ตาของคุณ" : `ตา: ${state.players[activeId]?.name}`} — มือคุณมี ${(meSeat?.hand || []).map((c) => `[${c.value}]`).join(" ")}`;

  const handBar = document.getElementById("hand-bar");
  handBar.innerHTML = "";
  (meSeat?.hand || []).forEach((c) => {
    const btn = document.createElement("button");
    btn.type = "button"; btn.className = "hand-btn";
    btn.textContent = `หมอบการ์ดข้างกอง [${c.value > 0 ? `+${c.value}` : c.value}]`;
    btn.disabled = !canSubmitMine;
    btn.onclick = () => handlers.onSubmitSide(c.id);
    handBar.appendChild(btn);
  });

  const buyBtn = document.getElementById("btn-buy-gambler");
  buyBtn.disabled = state.phase !== "buy_or_flip" || !isMyTurn;
  buyBtn.onclick = () => handlers.onBuyGambler(myId, state.selectedGamblerRank ?? 1);
  const flipBtn = document.getElementById("btn-flip-mode");
  flipBtn.disabled = state.phase !== "buy_or_flip" || !isMyTurn || !(meSeat?.gamblers?.length);
  flipBtn.onclick = () => handlers.onToggleFlip(myId, meSeat.gamblers[0].id);
  const passBtn = document.getElementById("btn-pass-turn");
  passBtn.disabled = state.phase !== "buy_or_flip" || !isMyTurn;
  passBtn.onclick = () => handlers.onPassTurn(myId);
  const nextBtn = document.getElementById("btn-next-phase");
  nextBtn.disabled = !isHost || state.phase !== "buy_or_flip";
  nextBtn.onclick = handlers.onAdvancePhase;

  document.getElementById("game-log").innerHTML = state.log.slice(0, 14).map((l) => `<div>• ${l}</div>`).join("");

  const summaryBody = document.getElementById("round-summary-body");
  if (state.phase === "round_summary" && state.roundSummary) {
    const s = state.roundSummary;
    const adjText = s.adjustment ? ` (หัวหน้าปรับ ${s.adjustment > 0 ? `+${s.adjustment}` : s.adjustment})` : "";
    summaryBody.innerHTML = `
      <div class="summary-note">รอบที่ ${s.round}${adjText}: ${s.note}</div>
      <div class="summary-table">
        ${s.rows.map((r) => `
          <div class="summary-row ${r.payout > 0 ? "win" : ""}">
            <span>${r.isWinner ? "🏆 " : ""}${r.name} (G:${r.gamblerPower} + ข้างกอง:${r.sideValue})</span>
            <span>รวม ${r.adjustedTotal} • ${r.payout > 0 ? `🪙 +${r.payout}` : "0"}</span>
          </div>
        `).join("")}
      </div>
      ${isHost ? `<button id="btn-continue-round" class="btn primary">ไปเฟสซื้อ/พลิกรอบถัดไป</button>` : `<div class="turn-status">รอเจ้ามือกดไปเฟสซื้อ/พลิกรอบถัดไป...</div>`}
    `;
    document.getElementById("btn-continue-round")?.addEventListener("click", handlers.onContinueRound);
  } else summaryBody.innerHTML = `<div class="summary-empty">รอจบรอบเพื่อแสดงผลรวมและการจ่ายชิป</div>`;

  const overlay = document.getElementById("modal-overlay");
  const box = document.getElementById("modal-content");
  if (state.phase === "gameover") {
    overlay.classList.remove("hidden");
    const rows = state.playerOrder.map((id) => state.players[id]).sort((a, b) => b.coins - a.coins)
      .map((p) => `<div class="summary-row ${state.winnerIds.includes(p.id) ? "win" : ""}"><span>${state.winnerIds.includes(p.id) ? "👑 " : ""}${p.name}</span><span>🪙 ${p.coins}</span></div>`).join("");
    box.innerHTML = `<h3>🏁 จบภารกิจปิดคาสิโน</h3>${rows}<button id="btn-reload" class="btn primary">เล่นใหม่</button>`;
    document.getElementById("btn-reload")?.addEventListener("click", () => location.reload());
  } else overlay.classList.add("hidden");
}
