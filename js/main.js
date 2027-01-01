import {
  createRoom,
  joinRoom,
  startGameInRoom,
  pushGameState,
  subscribeToRoom
} from "./network.js?v=31";
import { createInitialGameState, applyAction, advanceAfterShowdown } from "./game-engine.js?v=31";
import { renderLobby, renderGame } from "./ui.js?v=31";

const BOT_NAMES = ["บอท แจ็ก", "บอท ซาร่า", "บอท คีธ", "บอท มายา", "บอท โทนี่"];
let currentRoomId = null;
let myPlayerId = null;
let latestRoom = null;
let unsubscribeRoom = null;

let localState = null;
let botIds = new Set();
let botTimer = null;

function applyTheme(theme) {
  const isLight = theme === "light";
  document.body.classList.toggle("theme-light", isLight);
  document.body.classList.toggle("theme-dark", !isLight);
  const btn = document.getElementById("btn-theme-toggle");
  if (btn) btn.textContent = isLight ? "☀️ สว่าง" : "🌙 มืด";
  try { localStorage.setItem("casino_gxg_theme", theme); } catch (_) {}
}

function clearBotTimer() {
  if (botTimer) { clearTimeout(botTimer); botTimer = null; }
}

function setError(msg) {
  const el = document.getElementById("lobby-error");
  if (el) el.textContent = msg || "";
}

function decideBotAction(state, botId) {
  const p = state.players[botId];
  const val = p.card?.value || 5;
  const toCall = Math.max(0, state.currentBet - p.bet);
  if (p.card?.isX) return p.chips > toCall + 2 ? { action: "raise", amount: 3 } : { action: "call", amount: 0 };
  if (val >= 8) return p.chips > toCall + 1 ? { action: "raise", amount: 1 } : { action: "call", amount: 0 };
  if (val <= 2 && toCall >= 2) return { action: "fold", amount: 0 };
  return { action: "call", amount: 0 };
}

function scheduleBotTurn() {
  clearBotTimer();
  if (!localState || localState.phase !== "playing") return;
  const activeId = localState.playerOrder[localState.turnIndex];
  if (!botIds.has(activeId)) return;

  botTimer = setTimeout(() => {
    const move = decideBotAction(localState, activeId);
    localState = applyAction(localState, activeId, move.action, move.amount);
    renderLocal();
  }, 650);
}

function renderLocal() {
  renderGame(localState, "LOCAL + AI", "local_1", true, {
    onAction: (action, amount = 0) => {
      localState = applyAction(localState, "local_1", action, amount);
      renderLocal();
    },
    onNextRound: () => {
      localState = advanceAfterShowdown(localState);
      renderLocal();
    }
  });
  scheduleBotTurn();
}

function attachRoom(roomId, playerId) {
  clearBotTimer();
  if (unsubscribeRoom) unsubscribeRoom();
  currentRoomId = roomId;
  myPlayerId = playerId;

  unsubscribeRoom = subscribeToRoom(
    roomId,
    (room) => {
      latestRoom = room;
      if (!room) return;
      if (room.status === "playing" && room.gameState) {
        const isHost = room.hostId === myPlayerId;
        renderGame(room.gameState, roomId, myPlayerId, isHost, {
          onAction: (action, amount = 0) => pushGameState(roomId, applyAction(room.gameState, myPlayerId, action, amount)),
          onNextRound: () => pushGameState(roomId, advanceAfterShowdown(room.gameState))
        });
      } else {
        renderLobby(room, roomId, myPlayerId);
      }
    },
    (e) => setError(e?.message || "เชื่อมต่อห้องไม่สำเร็จ")
  );
}

document.addEventListener("DOMContentLoaded", () => {
  try { applyTheme(localStorage.getItem("casino_gxg_theme") || "dark"); } catch (_) { applyTheme("dark"); }
  document.getElementById("btn-theme-toggle")?.addEventListener("click", () => {
    applyTheme(document.body.classList.contains("theme-light") ? "dark" : "light");
  });

  document.getElementById("btn-create")?.addEventListener("click", async () => {
    const name = document.getElementById("player-name").value.trim() || "สายลับ";
    const code = document.getElementById("room-code").value.trim();
    try {
      setError("");
      const res = await createRoom(name, code);
      attachRoom(res.roomId, res.playerId);
    } catch (e) { setError(e?.message || "เปิดห้องไม่สำเร็จ"); }
  });

  document.getElementById("btn-join")?.addEventListener("click", async () => {
    const name = document.getElementById("player-name").value.trim() || "สายลับ";
    const code = document.getElementById("room-code").value.trim();
    if (!code) return setError("กรุณากรอกรหัสห้อง");
    try {
      setError("");
      const res = await joinRoom(code, name);
      attachRoom(res.roomId, res.playerId);
    } catch (e) { setError(e?.message || "เข้าร่วมทีมไม่สำเร็จ"); }
  });

  document.getElementById("btn-local")?.addEventListener("click", () => {
    clearBotTimer();
    const p1Name = document.getElementById("player-name").value.trim() || "สายลับ 1";
    const total = Math.min(6, Math.max(2, Number(document.getElementById("bot-count")?.value || 4)));
    const ids = ["local_1"];
    const names = { local_1: p1Name };
    botIds = new Set();
    for (let i = 1; i < total; i++) {
      const bid = `bot_${i}`;
      ids.push(bid);
      names[bid] = BOT_NAMES[(i - 1) % BOT_NAMES.length];
      botIds.add(bid);
    }
    localState = createInitialGameState(ids, names);
    renderLocal();
  });

  document.getElementById("btn-start")?.addEventListener("click", async () => {
    if (!latestRoom || !currentRoomId) return;
    const ids = Object.keys(latestRoom.members || {});
    const names = Object.fromEntries(ids.map((id) => [id, latestRoom.members[id].name]));
    await startGameInRoom(currentRoomId, createInitialGameState(ids, names));
  });

  document.getElementById("btn-leave")?.addEventListener("click", () => {
    clearBotTimer();
    if (unsubscribeRoom) unsubscribeRoom();
    location.reload();
  });
});
