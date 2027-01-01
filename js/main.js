import {
  createRoom,
  joinRoom,
  startDraftInRoom,
  claimWonderInRoom,
  startGameInRoom,
  pushGameState,
  subscribeToRoom
} from "./network.js?v=27";
import {
  createInitialDraftState,
  createInitialGameState,
  canFinalizeDraft,
  applyCardChoice,
  pickProgressToken,
  getDeckIndicesForSeat
} from "./game-engine.js?v=27";
import { renderLobby, renderDraft, renderGame } from "./ui.js?v=27";

const BOT_NAMES = ["บอท แจ็ก", "บอท ซาร่า", "บอท คีธ", "บอท มายา", "บอท โทนี่", "บอท ลีโอ"];

let currentRoomId = null;
let myPlayerId = null;
let latestRoom = null;
let unsubscribeRoom = null;

let localDraftRoom = null;
let localState = null;
let botIds = new Set();
let botTimer = null;
let autoStartingRoomId = null;

function applyTheme(theme) {
  const isLight = theme === "light";
  document.body.classList.toggle("theme-light", isLight);
  document.body.classList.toggle("theme-dark", !isLight);
  const btn = document.getElementById("btn-theme-toggle");
  if (btn) btn.textContent = isLight ? "☀️ สว่าง" : "🌙 มืด";
  try {
    localStorage.setItem("casino_raid_theme", theme);
  } catch (_) {}
}

function clearBotTimer() {
  if (botTimer) {
    clearTimeout(botTimer);
    botTimer = null;
  }
}

function setError(msg) {
  const el = document.getElementById("lobby-error");
  if (el) el.textContent = msg || "";
}

function setDraftError(msg) {
  const el = document.getElementById("draft-error");
  if (el) el.textContent = msg || "";
}

function setLobbyBusy(busy) {
  ["btn-create", "btn-join", "btn-local"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.disabled = busy;
  });
}

function chooseBotCardSource(state, botId) {
  const bot = state.players[botId];
  const { left, right } = getDeckIndicesForSeat(bot.seat, state.playerOrder.length);
  const candidates = [
    { source: "left", card: state.decks[left]?.[0] },
    { source: "right", card: state.decks[right]?.[0] },
    { source: "center", card: state.centerDeck?.[0] }
  ].filter((c) => Boolean(c.card));
  if (!candidates.length) return "center";

  const score = (c) => (c.color === "green" ? 5 : c.color === "grey" ? 4 : c.color === "blue" ? 3.5 : c.color === "yellow" ? 3 : 2.5);
  candidates.sort((a, b) => score(b.card) - score(a.card));
  return candidates[0].source;
}

function scheduleLocalBotStep() {
  clearBotTimer();
  if (localDraftRoom?.draftState?.phase === "draft") {
    const draft = localDraftRoom.draftState;
    const unpickedBotId = draft.playerOrder.find((pid) => botIds.has(pid) && !draft.picks[pid]);
    if (unpickedBotId) {
      botTimer = setTimeout(() => {
        const taken = new Set(Object.values(draft.picks).filter(Boolean));
        const choice = (draft.availableWonderIds || []).find((id) => !taken.has(id));
        if (choice) draft.picks[unpickedBotId] = choice;
        if (canFinalizeDraft(draft)) {
          localState = createInitialGameState(draft.playerOrder, draft.playerNames, draft.picks);
          localDraftRoom = null;
          renderLocalGame();
        } else {
          renderLocalDraft();
        }
      }, 450);
    }
    return;
  }

  if (localState?.phase === "playing") {
    const activeId = localState.pendingProgressPickerId || localState.playerOrder[localState.turnIndex];
    if (botIds.has(activeId)) {
      botTimer = setTimeout(() => {
        if (localState.pendingProgressPickerId === activeId) {
          localState = pickProgressToken(localState, activeId, localState.progressVisible.length ? 0 : "deck");
        } else {
          localState = applyCardChoice(localState, activeId, chooseBotCardSource(localState, activeId));
        }
        renderLocalGame();
      }, 550);
    }
  }
}

function renderLocalDraft() {
  renderDraft(
    localDraftRoom,
    "LOCAL + AI",
    "local_1",
    async (wonderId) => {
      setDraftError("");
      const draft = localDraftRoom.draftState;
      if (draft.picks.local_1 || Object.values(draft.picks).includes(wonderId)) return;
      draft.picks.local_1 = wonderId;
      if (canFinalizeDraft(draft)) {
        localState = createInitialGameState(draft.playerOrder, draft.playerNames, draft.picks);
        localDraftRoom = null;
        renderLocalGame();
      } else {
        renderLocalDraft();
      }
    },
    async () => {
      const draft = localDraftRoom.draftState;
      localState = createInitialGameState(draft.playerOrder, draft.playerNames, draft.picks);
      localDraftRoom = null;
      renderLocalGame();
    }
  );
  scheduleLocalBotStep();
}

function renderLocalGame() {
  const activeId = localState.playerOrder[localState.turnIndex];
  renderGame(localState, "LOCAL + AI", "local_1", {
    onDraw: async (source) => {
      if (activeId !== "local_1" || localState.pendingProgressPickerId) return;
      localState = applyCardChoice(localState, "local_1", source);
      renderLocalGame();
    },
    onPickProgress: async (idx) => {
      if (localState.pendingProgressPickerId !== "local_1") return;
      localState = pickProgressToken(localState, "local_1", idx);
      renderLocalGame();
    }
  });
  scheduleLocalBotStep();
}

function attachRoom(roomId, playerId) {
  clearBotTimer();
  if (unsubscribeRoom) unsubscribeRoom();
  currentRoomId = roomId;
  myPlayerId = playerId;
  autoStartingRoomId = null;

  unsubscribeRoom = subscribeToRoom(
    roomId,
    (room) => {
      latestRoom = room;
      if (!room) return;
      if (room.status === "draft" && room.draftState) {
        renderDraft(
          room,
          roomId,
          myPlayerId,
          (wonderId) => claimWonderInRoom(roomId, myPlayerId, wonderId).catch((e) => setDraftError(e?.message)),
          () => {
            const d = room.draftState;
            return startGameInRoom(roomId, createInitialGameState(d.playerOrder, d.playerNames, d.picks)).catch((e) => setDraftError(e?.message));
          }
        );
        if (room.hostId === myPlayerId && canFinalizeDraft(room.draftState) && autoStartingRoomId !== roomId) {
          autoStartingRoomId = roomId;
          const d = room.draftState;
          startGameInRoom(roomId, createInitialGameState(d.playerOrder, d.playerNames, d.picks)).catch(() => {
            autoStartingRoomId = null;
          });
        }
      } else if (room.status === "playing" && room.gameState) {
        renderGame(room.gameState, roomId, myPlayerId, {
          onDraw: (source) => pushGameState(roomId, applyCardChoice(room.gameState, myPlayerId, source)),
          onPickProgress: (idx) => pushGameState(roomId, pickProgressToken(room.gameState, myPlayerId, idx))
        });
      } else {
        renderLobby(room, roomId, myPlayerId);
      }
    },
    (error) => setError(error?.message || "เชื่อมต่อห้องไม่สำเร็จ")
  );
}

document.addEventListener("DOMContentLoaded", () => {
  try {
    applyTheme(localStorage.getItem("casino_raid_theme") || "dark");
  } catch (_) {
    applyTheme("dark");
  }

  document.getElementById("btn-theme-toggle")?.addEventListener("click", () => {
    const next = document.body.classList.contains("theme-light") ? "dark" : "light";
    applyTheme(next);
  });

  document.getElementById("btn-create")?.addEventListener("click", async () => {
    const name = document.getElementById("player-name").value.trim() || "สายลับ";
    const code = document.getElementById("room-code").value.trim();
    try {
      setError("");
      setLobbyBusy(true);
      const res = await createRoom(name, code);
      attachRoom(res.roomId, res.playerId);
    } catch (e) {
      setError(e?.message || "เปิดห้องไม่สำเร็จ");
    } finally {
      setLobbyBusy(false);
    }
  });

  document.getElementById("btn-join")?.addEventListener("click", async () => {
    const name = document.getElementById("player-name").value.trim() || "สายลับ";
    const code = document.getElementById("room-code").value.trim();
    if (!code) return setError("กรุณากรอกรหัสห้อง");
    try {
      setError("");
      setLobbyBusy(true);
      const res = await joinRoom(code, name);
      attachRoom(res.roomId, res.playerId);
    } catch (e) {
      setError(e?.message || "เข้าร่วมทีมไม่สำเร็จ");
    } finally {
      setLobbyBusy(false);
    }
  });

  document.getElementById("btn-local")?.addEventListener("click", () => {
    clearBotTimer();
    const p1Name = document.getElementById("player-name").value.trim() || "สายลับ 1";
    const total = Math.min(7, Math.max(2, Number(document.getElementById("bot-count")?.value || 4)));
    const ids = ["local_1"];
    const names = { local_1: p1Name };
    const members = { local_1: { name: p1Name } };
    botIds = new Set();
    for (let i = 1; i < total; i++) {
      const bid = `bot_${i}`;
      ids.push(bid);
      names[bid] = BOT_NAMES[(i - 1) % BOT_NAMES.length];
      members[bid] = { name: names[bid] };
      botIds.add(bid);
    }
    localDraftRoom = { hostId: "local_1", status: "draft", members, draftState: createInitialDraftState(ids, names) };
    localState = null;
    renderLocalDraft();
  });

  document.getElementById("btn-start")?.addEventListener("click", async () => {
    if (!latestRoom || !currentRoomId) return;
    const ids = Object.keys(latestRoom.members || {});
    const names = Object.fromEntries(ids.map((id) => [id, latestRoom.members[id].name]));
    await startDraftInRoom(currentRoomId, createInitialDraftState(ids, names));
  });

  document.getElementById("btn-leave")?.addEventListener("click", () => {
    clearBotTimer();
    if (unsubscribeRoom) unsubscribeRoom();
    location.reload();
  });
});
