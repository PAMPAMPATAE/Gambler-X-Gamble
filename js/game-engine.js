import {
  WIN_COINS,
  STARTING_CHIPS,
  SIDE_CARD_VALUES,
  buildGamblerDeck,
  buildSideDeck
} from "./constants.js?v=33";

function takeStarterCard(deck, targetRank) {
  const idx = deck.findIndex((c) => c.rank === targetRank);
  if (idx !== -1) return deck.splice(idx, 1)[0];
  return deck.pop();
}

export function createInitialGameState(playerOrder, playerNames) {
  const gamblerDeck = buildGamblerDeck();
  const sideDeck = buildSideDeck();

  const players = {};
  playerOrder.forEach((id) => {
    const card0 = takeStarterCard(gamblerDeck, 0);
    const card1 = takeStarterCard(gamblerDeck, 1);
    players[id] = {
      id,
      name: playerNames[id],
      coins: STARTING_CHIPS,
      hand: [card0, card1].filter(Boolean),
      tableCards: [],
      modifiers: [] // side cards (-1, 2, 3) placed beside/on the player's gambler setup
    };
  });

  const sideCounts = Object.fromEntries(
    SIDE_CARD_VALUES.map((v) => [v, sideDeck.filter((c) => c.value === v).length])
  );

  return {
    phase: "playing",
    round: 1,
    winCoins: WIN_COINS,
    playerOrder,
    players,
    gamblerDeck,
    sideDeck,
    sideCounts,
    turnIndex: 0,
    selectedPlayerId: playerOrder[0] || null,
    selectedGamblerRank: 0,
    selectedSideValue: -1,
    winnerIds: [],
    log: [
      `เซ็ตอัปเสร็จสิ้น! 0–9 (อย่างละ 4 ใบ), ข้างกอง -1, 2, 3 (อย่างละ 4 ใบ), ทุกคนเริ่มที่ ${STARTING_CHIPS} เหรียญ + ไพ่มือ 0 และ 1`
    ]
  };
}

function syncSideCounts(state) {
  state.sideCounts = Object.fromEntries(
    SIDE_CARD_VALUES.map((v) => [v, state.sideDeck.filter((c) => c.value === v).length])
  );
}

export function drawGamblerToHand(state, playerId) {
  const next = JSON.parse(JSON.stringify(state));
  const p = next.players[playerId];
  if (!p || !next.gamblerDeck.length || next.phase !== "playing") return next;
  const card = next.gamblerDeck.pop();
  p.hand.push(card);
  next.log.unshift(`🃏 ${p.name} จั่ว Gambler 1 ใบ (เหลือในกอง ${next.gamblerDeck.length})`);
  next.turnIndex = (next.turnIndex + 1) % next.playerOrder.length;
  return next;
}

export function playHandCardToTable(state, playerId, cardId) {
  const next = JSON.parse(JSON.stringify(state));
  const p = next.players[playerId];
  if (!p || next.phase !== "playing") return next;
  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return next;
  const [card] = p.hand.splice(idx, 1);
  p.tableCards.push(card);
  next.log.unshift(`🎴 ${p.name} ลงการ์ด Gambler [${card.rank}]`);
  next.turnIndex = (next.turnIndex + 1) % next.playerOrder.length;
  return next;
}

export function attachSideCardToTarget(state, actorId, targetPlayerId, sideValue) {
  const next = JSON.parse(JSON.stringify(state));
  const actor = next.players[actorId];
  const target = next.players[targetPlayerId];
  if (!actor || !target || next.phase !== "playing") return next;

  const idx = next.sideDeck.findIndex((c) => c.value === sideValue);
  if (idx === -1) {
    next.log.unshift(`⚠️ การ์ดข้างกอง [${sideValue}] หมดแล้ว`);
    return next;
  }
  const [card] = next.sideDeck.splice(idx, 1);
  target.modifiers.push(card.value);
  syncSideCounts(next);
  next.log.unshift(`📎 ${actor.name} แปะการ์ดข้างกอง [${sideValue > 0 ? `+${sideValue}` : sideValue}] ให้ ${target.name}`);
  next.turnIndex = (next.turnIndex + 1) % next.playerOrder.length;
  return next;
}

export function resolveRound(state) {
  const next = JSON.parse(JSON.stringify(state));
  let bestScore = -Infinity;
  const scores = {};

  next.playerOrder.forEach((id) => {
    const p = next.players[id];
    const base = p.tableCards.reduce((sum, c) => sum + c.rank, 0);
    const mod = p.modifiers.reduce((sum, v) => sum + v, 0);
    const total = base + mod;
    scores[id] = total;
    if (total > bestScore) bestScore = total;
  });

  const roundWinners = next.playerOrder.filter((id) => scores[id] === bestScore);
  roundWinners.forEach((id) => {
    next.players[id].coins += 3;
    next.players[id].tableCards = [];
    next.players[id].modifiers = [];
  });
  next.playerOrder.forEach((id) => {
    if (!roundWinners.includes(id)) {
      next.players[id].tableCards = [];
      next.players[id].modifiers = [];
    }
  });

  next.log.unshift(
    `🏆 รอบที่ ${next.round}: ${roundWinners.map((id) => next.players[id].name).join(", ")} ชนะ (แต้ม ${bestScore}) +3 เหรียญ`
  );

  const champs = next.playerOrder.filter((id) => next.players[id].coins >= next.winCoins);
  if (champs.length) {
    next.phase = "gameover";
    next.winnerIds = champs;
    next.log.unshift(`👑 ปิดคาสิโนสำเร็จ! ผู้ชนะคือ ${champs.map((id) => next.players[id].name).join(", ")}`);
    return next;
  }

  next.round += 1;
  return next;
}
