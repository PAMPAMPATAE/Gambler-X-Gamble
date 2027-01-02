import { createRoom, joinRoom, startGameInRoom, pushGameState, subscribeToRoom } from "./network.js?v=30";
import {
  createInitialGameState,
  draftGamblerCard,
  submitSideCard,
  applyLeadAdjustment,
  buyGamblerForPlayer,
  toggleGamblerMode,
  passBuyTurn,
  continueFromRoundSummary,
  advancePhase
} from "./game-engine.js?v=40";
import { renderLobby, renderGame } from "./ui.js?v=40";

const BOT_NAMES = ["บอท แจ็ก", "บอท ซาร่า", "บอท คีธ", "บอท มายา", "บอท โทนี่"];
let currentRoomId = null, myPlayerId = null, latestRoom = null, unsubscribeRoom = null;
let localState = null, botIds = new Set(), botTimer = null;

function applyTheme(theme) {
  const isLight = theme === "light";
  document.body.classList.toggle("theme-light", isLight);
  const btn = document.getElementById("btn-theme-toggle");
  if (btn) btn.textContent = isLight ? "☀️ สว่าง" : "🌙 มืด";
  try { localStorage.setItem("casino_gxg_theme", theme); } catch (_) {}
}
function clearBotTimer() { if (botTimer) { clearTimeout(botTimer); botTimer = null; } }
function setError(msg) { const el = document.getElementById("lobby-error"); if (el) el.textContent = msg || ""; }

function scheduleBot() {
  clearBotTimer();
  if (!localState || ["gameover", "round_summary"].includes(localState.phase)) return;

  if (localState.phase === "fold_submit") {
    const leadId = localState.playerOrder[localState.leadIndex];
    const leadPlayer = localState.players[leadId];

    // กฎสำคัญ: รอให้หัวหน้ารอบลงการ์ด (เปิดหงาย) ก่อนเสมอ ไม่ให้บอทแซงคิว
    if (leadPlayer && !leadPlayer.submittedCard) {
      if (!botIds.has(leadId)) return;
      botTimer = setTimeout(() => {
        const bot = localState.players[leadId];
        localState = submitSideCard(localState, leadId, bot?.hand?.[0]?.id || null);
        renderLocal();
      }, 900);
      return;
    }

    // หัวหน้าลงแล้ว ให้บอทที่เหลือทยอยหมอบการ์ดตามลำดับจนครบ
    const pendingBotId = localState.playerOrder.find(
      (id) => id !== leadId && botIds.has(id) && !localState.players[id]?.submittedCard
    );
    if (!pendingBotId) return;

    botTimer = setTimeout(() => {
      const bot = localState.players[pendingBotId];
      localState = submitSideCard(localState, pendingBotId, bot?.hand?.[0]?.id || null);
      renderLocal();
    }, 850);
    return;
  }

  const activeId = localState.playerOrder[localState.turnIndex];
  if (!botIds.has(activeId)) return;

  botTimer = setTimeout(() => {
    const bot = localState.players[activeId];
    if (localState.phase === "setup_draft") {
      const picks = localState.draftPicks[activeId] || [];
      const option = [1, 2, 3].find((r) => !picks.includes(r));
      if (option) localState = draftGamblerCard(localState, activeId, option);
    } else if (localState.phase === "lead_adjust") {
      localState = applyLeadAdjustment(localState, activeId, 0);
    } else if (localState.phase === "buy_or_flip") {
      const affordable = bot.coins >= 1 ? buyGamblerForPlayer(localState, activeId, 1) : null;
      localState = (affordable && affordable !== localState) ? affordable : passBuyTurn(localState, activeId);
    }
    renderLocal();
  }, 1150);
}

function makeHandlers(getter, setter) {
  return {
    onSelectGamblerRank: (rank) => setter({ ...getter(), selectedGamblerRank: rank }),
    onDraftGambler: (rank) => { const s = getter(); const pid = s.playerOrder[s.turnIndex]; setter(draftGamblerCard(s, pid, rank)); },
    onSubmitSide: (cardId) => { const s = getter(); const pid = s.playerOrder[s.turnIndex]; setter(submitSideCard(s, pid, cardId)); },
    onLeadAdjust: (pid, delta) => setter(applyLeadAdjustment(getter(), pid, delta)),
    onBuyGambler: (pid, rank) => setter(buyGamblerForPlayer(getter(), pid, rank)),
    onToggleFlip: (pid, gId) => setter(toggleGamblerMode(getter(), pid, gId)),
    onPassTurn: (pid) => setter(passBuyTurn(getter(), pid)),
    onContinueRound: () => setter(continueFromRoundSummary(getter())),
    onAdvancePhase: () => setter(advancePhase(getter()))
  };
}

function renderLocal() {
  renderGame(localState, "LOCAL + AI", "local_1", true, makeHandlers(() => localState, (next) => { localState = next; renderLocal(); }));
  scheduleBot();
}

function attachRoom(roomId, playerId) {
  clearBotTimer();
  if (unsubscribeRoom) unsubscribeRoom();
  currentRoomId = roomId; myPlayerId = playerId;
  unsubscribeRoom = subscribeToRoom(roomId, (room) => {
    latestRoom = room;
    if (!room) return;
    if (room.status === "playing" && room.gameState) {
      const isHost = room.hostId === myPlayerId;
      renderGame(room.gameState, roomId, myPlayerId, isHost, makeHandlers(
        () => room.gameState,
        (next) => pushGameState(roomId, next)
      ));
    } else renderLobby(room, roomId, myPlayerId);
  }, (e) => setError(e?.message || "เชื่อมต่อห้องไม่สำเร็จ"));
}

document.addEventListener("DOMContentLoaded", () => {
  try { applyTheme(localStorage.getItem("casino_gxg_theme") || "dark"); } catch (_) { applyTheme("dark"); }
  document.getElementById("btn-theme-toggle")?.addEventListener("click", () => applyTheme(document.body.classList.contains("theme-light") ? "dark" : "light"));
  document.getElementById("btn-create")?.addEventListener("click", async () => {
    try { setError(""); const r = await createRoom(document.getElementById("player-name").value.trim() || "บอส", document.getElementById("room-code").value.trim()); attachRoom(r.roomId, r.playerId); } catch (e) { setError(e?.message); }
  });
  document.getElementById("btn-join")?.addEventListener("click", async () => {
    const code = document.getElementById("room-code").value.trim();
    if (!code) return setError("กรุณากรอกรหัสห้อง");
    try { setError(""); const r = await joinRoom(code, document.getElementById("player-name").value.trim() || "บอส"); attachRoom(r.roomId, r.playerId); } catch (e) { setError(e?.message); }
  });
  document.getElementById("btn-local")?.addEventListener("click", () => {
    clearBotTimer();
    const name = document.getElementById("player-name").value.trim() || "บอส 1";
    const total = Math.min(6, Math.max(2, Number(document.getElementById("bot-count")?.value || 4)));
    const ids = ["local_1"], names = { local_1: name };
    botIds = new Set();
    for (let i = 1; i < total; i++) { const bid = `bot_${i}`; ids.push(bid); names[bid] = BOT_NAMES[(i - 1) % BOT_NAMES.length]; botIds.add(bid); }
    localState = createInitialGameState(ids, names);
    renderLocal();
  });
  document.getElementById("btn-start")?.addEventListener("click", async () => {
    if (!latestRoom || !currentRoomId) return;
    const ids = Object.keys(latestRoom.members || {});
    const names = Object.fromEntries(ids.map((id) => [id, latestRoom.members[id].name]));
    await startGameInRoom(currentRoomId, createInitialGameState(ids, names));
  });
  document.getElementById("btn-leave")?.addEventListener("click", () => { clearBotTimer(); if (unsubscribeRoom) unsubscribeRoom(); location.reload(); });
});
