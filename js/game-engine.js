import {
  WIN_COINS,
  STARTING_CHIPS,
  STARTING_BANK,
  SIDE_DECK_VALUES,
  GAMBLER_ROSTER,
  buildGamblerDeck,
  buildSideDeck
} from "./constants.js?v=36";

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
    fumbleStock: 0,
    winCoins: WIN_COINS,
    playerOrder,
    players,
    gamblerDeck,
    sideDeck,
    draftPicks: {},
    selectedGamblerRank: 1,
    buyTurnActionsLeft: 1,
    lastRoundWinners: [],
    lastPayouts: {}, // playerId -> delta chips received from bank/fumble
    lastTransfers: [], // [{ from, to, amount }]
    simultaneousFlipActive: false,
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

function advanceBuyTurn(next) {
  next.buyTurnActionsLeft = 1;
  next.turnIndex = (next.turnIndex + 1) % next.playerOrder.length;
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
    // Flip all submitted cards at the same time
    next.playerOrder.forEach((id) => {
      if (next.players[id].submittedCard) next.players[id].submittedCard.revealed = true;
    });
    next.phase = "reveal_payout";
    next.simultaneousFlipActive = true;
    next.bannerText = "🔄 เปิดไพ่พร้อมกันทุกคน! กด 'เปิดผล / ถัดไป' เพื่อจ่ายชิป";
    next.log.unshift("🔄 ทุกคนหมอบครบ — เปิดการ์ดข้างกองพร้อมกัน!");
  } else {
    next.turnIndex = (next.turnIndex + 1) % next.playerOrder.length;
  }
  return next;
}

export function buyGamblerForPlayer(state, playerId, rank) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "buy_or_flip" || next.playerOrder[next.turnIndex] !== playerId) return next;
  if ((next.buyTurnActionsLeft ?? 1) <= 0) return next;

  const p = next.players[playerId];
  const info = GAMBLER_ROSTER.find((g) => g.rank === rank);
  if (!p || !info) return next;

  if (info.onlyWhenZeroCoins && p.coins !== 0) {
    next.bannerText = `⚠️ Gambler 0 ซื้อได้เฉพาะตอนมี 0 🪙 เท่านั้น`;
    return next;
  }
  if (p.coins < info.cost) {
    next.bannerText = `⚠️ เหรียญไม่พอซื้อ Gambler ${rank} (ต้องการ ${info.cost} 🪙)`;
    return next;
  }

  const idx = next.gamblerDeck.findIndex((c) => c.rank === rank);
  if (idx === -1) {
    next.bannerText = `⚠️ Gambler ${rank} หมดกองแล้ว`;
    return next;
  }

  const [card] = next.gamblerDeck.splice(idx, 1);
  p.coins -= info.cost;
  next.bank += info.cost;
  p.gamblers.push(card);

  if (info.sideBonus !== null && info.sideBonus !== undefined) {
    const sIdx = next.sideDeck.findIndex((s) => s.value === info.sideBonus);
    if (sIdx !== -1) {
      const [bonusSide] = next.sideDeck.splice(sIdx, 1);
      p.hand.push(bonusSide);
    }
  }

  next.bannerText = `🛒 ${p.name} ซื้อ Gambler ${rank} (1 ใบ/เทิร์น) — เปลี่ยนเทิร์น`;
  next.log.unshift(`🛒 ${p.name} ซื้อ Gambler [${rank}] ราคา ${info.cost} 🪙`);
  advanceBuyTurn(next);
  return next;
}

export function toggleGamblerMode(state, playerId, gamblerId) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "buy_or_flip" || next.playerOrder[next.turnIndex] !== playerId) return next;
  if ((next.buyTurnActionsLeft ?? 1) <= 0) return next;

  const p = next.players[playerId];
  const card = p?.gamblers.find((g) => g.id === gamblerId);
  if (!card) return next;

  card.flipped = !card.flipped;
  if (card.flipped && card.instantWinOnFlip) {
    next.phase = "gameover";
    next.winnerIds = [playerId];
    next.bannerText = `👑 ${p.name} พลิก Gambler ${card.rank} (${card.title}) — WIN ทันที!`;
    return next;
  }

  next.bannerText = `🔀 ${p.name} พลิก Gambler ${card.rank} (1 ใบ/เทิร์น) — เปลี่ยนเทิร์น`;
  next.log.unshift(`🔀 ${p.name} พลิก Gambler [${card.rank}]`);
  advanceBuyTurn(next);
  return next;
}

export function passBuyTurn(state, playerId) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "buy_or_flip" || next.playerOrder[next.turnIndex] !== playerId) return next;
  next.bannerText = `✋ ${next.players[playerId].name} ผ่านเทิร์นซื้อ/พลิก`;
  next.log.unshift(`✋ ${next.players[playerId].name} ผ่านเทิร์น`);
  advanceBuyTurn(next);
  return next;
}

export function advancePhase(state) {
  const next = JSON.parse(JSON.stringify(state));
  next.simultaneousFlipActive = false;

  if (next.phase === "reveal_payout") {
    next.lastPayouts = {};
    next.lastTransfers = [];
    next.lastRoundWinners = [];

    const totals = {};
    next.playerOrder.forEach((id) => {
      const p = next.players[id];
      if (p.submittedCard) p.submittedCard.revealed = true;
      const gPower = p.gamblers.reduce((sum, g) => sum + (g.flipped ? g.flipChips : g.normalChips), 0);
      const sVal = p.submittedCard ? p.submittedCard.card.value : 0;
      totals[id] = gPower + sVal;
    });

    const maxTotal = Math.max(...Object.values(totals));
    // Check if any player matches a positive summary target; if all <= 0, treat as no-match dividend
    const matched = maxTotal > 0
      ? next.playerOrder.filter((id) => totals[id] === maxTotal)
      : [];

    if (matched.length === 0) {
      // No-match rule: richest player divides chips by 2 into Fumble Stock
      const richestId = [...next.playerOrder].sort((a, b) => next.players[b].coins - next.players[a].coins)[0];
      const richest = next.players[richestId];
      const half = Math.floor((richest?.coins || 0) / 2);
      if (richest && half > 0) {
        richest.coins -= half;
        next.fumbleStock += half;
        next.lastTransfers.push({ from: richest.name, to: "Fumble Stock", amount: half });
        next.log.unshift(`📉 ไม่ตรงเงื่อนไข! ${richest.name} (รวยสุด) แบ่งชิป /2 = ${half} 🪙 เข้า Fumble Stock`);
      }
    } else {
      const instantChamp = matched.find((id) => next.players[id].gamblers.some((g) => g.flipped && g.instantWinOnFlip));
      if (instantChamp) {
        next.phase = "gameover";
        next.winnerIds = [instantChamp];
        next.bannerText = `👑 ${next.players[instantChamp].name} ชนะทันทีจาก Gambler WIN!`;
        return next;
      }

      const reward = Math.min(next.bank, 3);
      const share = Math.floor(reward / matched.length);
      next.bank -= share * matched.length;
      matched.forEach((id) => {
        next.players[id].coins += share;
        next.lastPayouts[id] = (next.lastPayouts[id] || 0) + share;
        next.lastTransfers.push({ from: "แบงก์", to: next.players[id].name, amount: share });
      });
      next.lastRoundWinners = matched;
      next.log.unshift(`🏆 สรุปรอบ ${next.round}: ${matched.map((id) => next.players[id].name).join(", ")} รับ ${share} 🪙 จากแบงก์`);
    }

    // Fumble Stock distribution when >= player count
    const nPlayers = next.playerOrder.length;
    if (next.fumbleStock >= nPlayers) {
      const each = Math.floor(next.fumbleStock / nPlayers);
      const totalDist = each * nPlayers;
      next.fumbleStock -= totalDist;
      next.playerOrder.forEach((id) => {
        next.players[id].coins += each;
        next.lastPayouts[id] = (next.lastPayouts[id] || 0) + each;
        next.lastTransfers.push({ from: "Fumble Stock", to: next.players[id].name, amount: each });
      });
      next.log.unshift(`🎁 Fumble Stock แจกจ่ายคนละ ${each} 🪙 (เหลือในกอง ${next.fumbleStock} 🪙)`);
    }

    // Refill side cards & clear submissions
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
    next.buyTurnActionsLeft = 1;
    next.phase = "buy_or_flip";
    next.bannerText = `🛒 รอบที่ ${next.round} เฟสซื้อ/พลิก: ซื้อหรือพลิกได้ 1 ใบต่อเทิร์น`;
    next.log.unshift(`🛒 รอบที่ ${next.round} เฟสซื้อ/พลิก (1 ใบ/เทิร์น)`);
    return next;
  }

  if (next.phase === "buy_or_flip") {
    next.phase = "fold_submit";
    next.turnIndex = next.leadIndex;
    next.lastPayouts = {};
    next.lastTransfers = [];
    next.bannerText = `🃏 รอบที่ ${next.round}: หมอบการ์ดข้างกอง (หัวหน้ารอบเปิดหงาย)`;
  }
  return next;
}
