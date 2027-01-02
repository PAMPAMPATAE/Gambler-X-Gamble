import {
  WIN_COINS,
  STARTING_CHIPS,
  STARTING_BANK,
  SIDE_DECK_VALUES,
  buildGamblerDeck,
  buildSideDeck
} from "./constants.js?v=35";

function takeSideCard(deck, value) {
  const idx = deck.findIndex((c) => c.value === value);
  if (idx !== -1) return deck.splice(idx, 1)[0];
  return deck.pop();
}

export function createInitialGameState(playerOrder, playerNames) {
  const gamblerDeck = buildGamblerDeck();
  const sideDeck = buildSideDeck();

  const players = {};
  playerOrder.forEach((id) => {
    const side0 = takeSideCard(sideDeck, 0);
    const side1 = takeSideCard(sideDeck, 1);
    players[id] = {
      id,
      name: playerNames[id],
      coins: STARTING_CHIPS,
      hand: [side0, side1].filter(Boolean),
      gamblers: [],
      submittedCard: null
    };
  });

  return {
    phase: "setup_draft",
    round: 1,
    leadIndex: 0,
    turnIndex: 0,
    bank: STARTING_BANK,
    winCoins: WIN_COINS,
    playerOrder,
    players,
    gamblerDeck,
    sideDeck,
    draftPicks: {},
    selectedGamblerRank: 1,
    lastRoundWinners: [],
    bannerText: "เซ็ตอัป: เลือก Gambler 1–3 คนละ 2 ใบ (ห้ามซ้ำ)",
    winnerIds: [],
    log: [
      `เซ็ตอัปเสร็จ! ทุกคนมี ${STARTING_CHIPS} เหรียญ + การ์ดข้างกอง [0] และ [1] ในมือ`
    ]
  };
}

export function getSideStockCounts(state) {
  return Object.fromEntries(
    SIDE_DECK_VALUES.map((v) => [v, (state.sideDeck || []).filter((c) => c.value === v).length])
  );
}

export function draftGamblerCard(state, playerId, rank) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "setup_draft" || next.playerOrder[next.turnIndex] !== playerId) return next;
  if (![1, 2, 3].includes(rank)) return next;

  const picks = next.draftPicks[playerId] || [];
  if (picks.includes(rank) || picks.length >= 2) return next;

  const deckIdx = next.gamblerDeck.findIndex((c) => c.rank === rank);
  if (deckIdx === -1) return next;
  const [card] = next.gamblerDeck.splice(deckIdx, 1);

  picks.push(rank);
  next.draftPicks[playerId] = picks;
  next.players[playerId].gamblers.push(card);
  next.bannerText = `${next.players[playerId].name} หยิบ Gambler ${rank} (${picks.length}/2)`;
  next.log.unshift(`🎴 ${next.players[playerId].name} เลือก Gambler [${rank}] (${picks.length}/2)`);

  if (picks.length >= 2) {
    const nextIdx = next.turnIndex + 1;
    if (nextIdx >= next.playerOrder.length) {
      next.phase = "fold_submit";
      next.turnIndex = next.leadIndex;
      next.bannerText = "รอบที่ 1 ข้ามเฟสซื้อ/สลับ → เข้าสู่เฟสหมอบการ์ดข้างกอง";
      next.log.unshift("⏭️ รอบที่ 1 ข้ามเฟสซื้อ/สลับ — เข้าสู่เฟสหมอบการ์ดข้างกอง");
    } else {
      next.turnIndex = nextIdx;
    }
  }
  return next;
}

export function submitSideCard(state, playerId, cardId) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "fold_submit") return next;
  const p = next.players[playerId];
  if (!p || p.submittedCard) return next;

  const idx = p.hand.findIndex((c) => c.id === cardId);
  if (idx === -1) return next;
  const [card] = p.hand.splice(idx, 1);

  const isLead = next.playerOrder[next.leadIndex] === playerId;
  p.submittedCard = { card, revealed: isLead };
  next.bannerText = isLead
    ? `👑 ${p.name} (หัวหน้ารอบ) เปิดการ์ดข้างกอง [${card.value}]`
    : `🤫 ${p.name} หมอบการ์ดข้างกองคว่ำไว้`;
  next.log.unshift(isLead ? `👁️ ${p.name} เปิดการ์ดข้างกอง [${card.value}]` : `🤫 ${p.name} หมอบการ์ดข้างกองคว่ำไว้`);

  if (next.playerOrder.every((id) => Boolean(next.players[id].submittedCard))) {
    next.phase = "reveal_payout";
    next.bannerText = "🔄 ทุกคนหมอบครบแล้ว — กด 'จบเฟส / เปิดผล' เพื่อหงายไพ่และจ่ายเงิน";
  } else {
    next.turnIndex = (next.turnIndex + 1) % next.playerOrder.length;
  }
  return next;
}

export function buyGamblerForPlayer(state, playerId, rank) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "buy_or_flip") return next;
  const p = next.players[playerId];
  if (!p) return next;

  const idx = next.gamblerDeck.findIndex((c) => c.rank === rank);
  if (idx === -1) return next;
  const card = next.gamblerDeck[idx];
  if (p.coins < card.cost) return next;

  next.gamblerDeck.splice(idx, 1);
  p.coins -= card.cost;
  next.bank += card.cost;
  p.gamblers.push(card);
  next.bannerText = `🛒 ${p.name} ซื้อ Gambler ${rank} (${card.title}) ราคา ${card.cost} 🪙`;
  next.log.unshift(`🛒 ${p.name} ซื้อ Gambler [${rank}] ราคา ${card.cost} 🪙`);
  return next;
}

export function toggleGamblerMode(state, playerId, gamblerId) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "buy_or_flip") return next;
  const card = next.players[playerId]?.gamblers.find((g) => g.id === gamblerId);
  if (!card) return next;
  card.flipped = !card.flipped;
  next.bannerText = `🔀 ${next.players[playerId].name} พลิก Gambler ${card.rank} เป็นโหมด ${card.flipped ? "พลิก" : "ปกติ"}`;
  next.log.unshift(`🔀 ${next.players[playerId].name} สลับโหมด Gambler [${card.rank}]`);
  return next;
}

export function advancePhase(state) {
  const next = JSON.parse(JSON.stringify(state));

  if (next.phase === "reveal_payout") {
    let bestTotal = -Infinity;
    const totals = {};

    next.playerOrder.forEach((id) => {
      const p = next.players[id];
      if (p.submittedCard) p.submittedCard.revealed = true;
      const gPower = p.gamblers.reduce((sum, g) => sum + (g.flipped ? g.flipPower : g.normalPower), 0);
      const sVal = p.submittedCard ? p.submittedCard.card.value : 0;
      const total = gPower + sVal;
      totals[id] = total;
      if (total > bestTotal) bestTotal = total;
    });

    const winners = next.playerOrder.filter((id) => totals[id] === bestTotal);
    const reward = Math.min(next.bank, 3);
    const share = Math.floor(reward / winners.length);
    next.bank -= share * winners.length;
    winners.forEach((id) => { next.players[id].coins += share; });
    next.lastRoundWinners = winners;

    const winnerNames = winners.map((id) => next.players[id].name).join(", ");
    next.bannerText = `🏆 รอบที่ ${next.round}: ${winnerNames} ชนะ (แต้ม ${bestTotal}) รับ ${share} 🪙`;
    next.log.unshift(`🏆 สรุปรอบ ${next.round}: ${winnerNames} แต้มสูงสุด ${bestTotal} รับ ${share} 🪙`);

    next.playerOrder.forEach((id) => {
      const p = next.players[id];
      if (p.hand.length < 2 && next.sideDeck.length > 0) p.hand.push(next.sideDeck.pop());
      p.submittedCard = null;
    });

    const champs = next.playerOrder.filter((id) => next.players[id].coins >= next.winCoins);
    if (champs.length > 0) {
      next.phase = "gameover";
      next.winnerIds = champs;
      return next;
    }

    next.round += 1;
    next.leadIndex = (next.leadIndex + 1) % next.playerOrder.length;
    next.turnIndex = next.leadIndex;
    next.phase = "buy_or_flip";
    next.log.unshift(`🛒 รอบที่ ${next.round} เฟส 1: ซื้อหรือสลับโหมด Gambler`);
    return next;
  }

  if (next.phase === "buy_or_flip") {
    next.phase = "fold_submit";
    next.turnIndex = next.leadIndex;
    next.lastRoundWinners = [];
    next.bannerText = `🃏 รอบที่ ${next.round} เฟส 2: หมอบการ์ดข้างกอง (หัวหน้ารอบเปิดหงาย)`;
    next.log.unshift(`🃏 รอบที่ ${next.round} เฟส 2: หมอบการ์ดข้างกอง`);
  }
  return next;
}
