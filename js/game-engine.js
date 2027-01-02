import {
  WIN_COINS,
  STARTING_CHIPS,
  STARTING_BANK,
  BASE_COPIES_PER_SIDE_VALUE,
  SIDE_DECK_VALUES,
  GAMBLER_ROSTER,
  getExtraDeckCopies,
  buildGamblerDeck,
  buildSideDeck
} from "./constants.js?v=40";

function takeSideCard(deck, value) {
  const idx = deck.findIndex((c) => c.value === value);
  if (idx !== -1) return deck.splice(idx, 1)[0];
  return deck.pop();
}

export function createInitialGameState(playerOrder, playerNames) {
  const playerCount = playerOrder.length;
  const extraCopies = getExtraDeckCopies(playerCount);
  const gamblerDeck = buildGamblerDeck(playerCount);
  const sideDeck = buildSideDeck(playerCount);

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
    extraDeckCopies: extraCopies,
    sideCopiesPerValue: BASE_COPIES_PER_SIDE_VALUE + extraCopies,
    playerOrder,
    players,
    gamblerDeck,
    sideDeck,
    draftPicks: {},
    selectedGamblerRank: 1,
    buyTurnActionsLeft: 1,
    botBoughtRounds: {},
    leadAdjustment: 0,
    simultaneousFlipActive: false,
    lastPayouts: {},
    lastTransfers: [],
    roundSummary: null,
    bannerText: `เซ็ตอัป (${playerCount} คน, โบนัสกอง +${extraCopies}): เลือก Gambler 1–3 คนละ 2 ใบ`,
    winnerIds: [],
    log: [
      `เซ็ตอัปเสร็จ! ผู้เล่น ${playerCount} คน (เพิ่มการ์ดอย่างละ +${extraCopies} ใบ) • ทุกคนเริ่มด้วย ${STARTING_CHIPS} 🪙 + การ์ดข้างกอง [0], [1]`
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
      next.bannerText = `รอบที่ 1 เข้าสู่เฟสหมอบการ์ดข้างกอง — ทุกคนเลือกการ์ดข้างกองเพื่อลงได้เลย`;
      next.log.unshift("⏭️ รอบที่ 1 ข้ามเฟสซื้อ/สลับ — เข้าสู่เฟสหมอบการ์ดข้างกอง");
    } else {
      next.turnIndex = nextIdx;
    }
  }
  return next;
}

export function submitSideCard(state, playerId, cardId = null) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "fold_submit") return next;
  const p = next.players?.[playerId];
  if (!p || p.submittedCard) return next;

  const leadId = next.playerOrder[next.leadIndex];
  const isLead = leadId === playerId;

  if (!Array.isArray(p.hand)) p.hand = [];
  if (!p.hand.length && Array.isArray(next.sideDeck) && next.sideDeck.length > 0) {
    p.hand.push(next.sideDeck.pop());
  }

  if (!p.hand.length) {
    p.submittedCard = { card: { id: "fallback_0", value: 0 }, revealed: isLead };
    next.log.unshift(isLead ? `👁️ ${p.name} เปิดการ์ดข้างกอง [0]` : `🤫 ${p.name} หมอบการ์ดข้างกอง [0]`);
  } else {
    let idx = cardId ? p.hand.findIndex((c) => c.id === cardId) : 0;
    if (idx === -1) idx = 0;
    const [card] = p.hand.splice(idx, 1);
    p.submittedCard = { card, revealed: isLead };
    next.log.unshift(isLead ? `👁️ ${p.name} เปิดการ์ดข้างกอง [${card.value}]` : `🤫 ${p.name} หมอบการ์ดข้างกองคว่ำไว้`);
  }

  const remaining = next.playerOrder.filter((id) => !next.players?.[id]?.submittedCard);
  if (remaining.length === 0) {
    next.playerOrder.forEach((id) => {
      if (next.players?.[id]?.submittedCard) next.players[id].submittedCard.revealed = true;
    });
    next.phase = "lead_adjust";
    next.turnIndex = next.leadIndex;
    next.simultaneousFlipActive = true;
    next.bannerText = `👑 ทุกคนลงครบแล้ว! ${next.players[leadId]?.name || "หัวหน้ารอบ"} ใช้ 1 🪙 ปรับ +1 / -1 หรือข้าม`;
  } else {
    next.turnIndex = next.playerOrder.indexOf(remaining[0]);
    next.bannerText = `🤫 ${p.name} ลงการ์ดแล้ว — เหลืออีก ${remaining.length} คน`;
  }
  return next;
}

export function applyLeadAdjustment(state, playerId, delta) {
  const next = JSON.parse(JSON.stringify(state));
  const leadId = next.playerOrder[next.leadIndex];
  if (next.phase !== "lead_adjust" || playerId !== leadId) return next;

  const lead = next.players[leadId];
  if (delta === 1 || delta === -1) {
    if (lead.coins < 1) {
      next.bannerText = `⚠️ ${lead.name} มีชิปไม่พอใช้ 1 🪙`;
      return next;
    }
    lead.coins -= 1;
    next.bank += 1;
    next.leadAdjustment = delta;
    next.log.unshift(`👑 ${lead.name} จ่าย 1 🪙 ปรับแต้มรอบนี้ ${delta > 0 ? "+1" : "-1"}`);
  } else {
    next.leadAdjustment = 0;
    next.log.unshift(`👑 ${lead.name} ไม่ปรับแต้มรอบนี้`);
  }

  return buildRoundSummaryAndPayout(next);
}

function buildRoundSummaryAndPayout(next) {
  next.lastPayouts = {};
  next.lastTransfers = [];

  const adj = next.leadAdjustment || 0;
  const rows = [];

  next.playerOrder.forEach((id) => {
    const p = next.players[id];
    if (p.submittedCard) p.submittedCard.revealed = true;
    const gPower = (p.gamblers || []).reduce((sum, g) => sum + (g.flipped ? g.flipChips : g.normalChips), 0);
    const sVal = p.submittedCard ? p.submittedCard.card.value : 0;
    const rawTotal = gPower + sVal;
    const adjustedTotal = rawTotal + adj;
    rows.push({
      id,
      name: p.name,
      gamblerCount: (p.gamblers || []).length,
      gamblerPower: gPower,
      sideValue: sVal,
      rawTotal,
      adjustedTotal,
      payout: 0,
      isWinner: false
    });
  });

  const maxTotal = Math.max(...rows.map((r) => r.adjustedTotal));
  const matchedIds = maxTotal > 0 ? rows.filter((r) => r.adjustedTotal === maxTotal).map((r) => r.id) : [];

  let note = "";
  let instantWinIds = [];

  if (matchedIds.length === 0) {
    const richestId = [...next.playerOrder].sort((a, b) => next.players[b].coins - next.players[a].coins)[0];
    const richest = next.players[richestId];
    const half = Math.floor((richest?.coins || 0) / 2);
    if (richest && half > 0) {
      richest.coins -= half;
      next.fumbleStock += half;
      next.lastTransfers.push({ from: "fumble", to: richestId, amount: half });
      note = `ไม่ตรงเงื่อนไข! ${richest.name} (รวยสุด) แบ่งชิป /2 = ${half} 🪙 เข้า Fumble Stock`;
      next.log.unshift(`📉 ${note}`);
    } else {
      note = "ไม่ตรงเงื่อนไขรอบนี้ และไม่มีชิปให้แบ่งเข้า Fumble Stock";
    }
  } else {
    instantWinIds = matchedIds.filter((id) => (next.players[id].gamblers || []).some((g) => g.flipped && g.instantWinOnFlip));
    const rewardPerWinner = Math.min(next.bank, 3);
    next.bank -= rewardPerWinner * matchedIds.length;
    matchedIds.forEach((id) => {
      next.players[id].coins += rewardPerWinner;
      next.lastPayouts[id] = (next.lastPayouts[id] || 0) + rewardPerWinner;
      next.lastTransfers.push({ from: "bank", to: id, amount: rewardPerWinner });
    });
    note = `แต้มรวมสูงสุด ${maxTotal} (Gambler+ข้างกอง): ${matchedIds.map((id) => next.players[id].name).join(", ")} ได้รับคนละ ${rewardPerWinner} 🪙 จากแบงก์`;
    next.log.unshift(`🏆 สรุปรอบ ${next.round}: ${note}`);
  }

  const nPlayers = next.playerOrder.length;
  if (next.fumbleStock >= nPlayers) {
    const each = Math.floor(next.fumbleStock / nPlayers);
    next.fumbleStock -= each * nPlayers;
    next.playerOrder.forEach((id) => {
      next.players[id].coins += each;
      next.lastPayouts[id] = (next.lastPayouts[id] || 0) + each;
      next.lastTransfers.push({ from: "fumble", to: id, amount: each });
    });
    note += ` • แจก Fumble Stock คนละ ${each} 🪙 (เหลือ ${next.fumbleStock} 🪙)`;
    next.log.unshift(`🎁 แจก Fumble Stock คนละ ${each} 🪙 (เหลือ ${next.fumbleStock} 🪙)`);
  }

  rows.forEach((r) => {
    r.payout = next.lastPayouts[r.id] || 0;
    r.isWinner = matchedIds.includes(r.id);
  });

  next.roundSummary = { round: next.round, adjustment: adj, rows, note, instantWinIds };
  next.phase = "round_summary";
  next.bannerText = `📊 สรุปรอบที่ ${next.round} (แต้มรวม Gambler+ข้างกอง ไม่ใช่เหรียญ 🪙) — กด 'ไปเฟสซื้อ/พลิกรอบถัดไป'`;
  return next;
}

export function buyGamblerForPlayer(state, playerId, rank) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "buy_or_flip" || next.playerOrder[next.turnIndex] !== playerId) return next;
  if ((next.buyTurnActionsLeft ?? 1) <= 0) return next;
  const p = next.players[playerId];
  const info = GAMBLER_ROSTER.find((g) => g.rank === rank);
  if (!p || !info) return next;
  if (info.onlyWhenZeroCoins && p.coins !== 0) { next.bannerText = `⚠️ Gambler 0 ซื้อได้เฉพาะตอนมี 0 🪙 เท่านั้น`; return next; }
  if (p.coins < info.cost) { next.bannerText = `⚠️ เหรียญไม่พอซื้อ Gambler ${rank} (ต้องการ ${info.cost} 🪙)`; return next; }
  const idx = next.gamblerDeck.findIndex((c) => c.rank === rank);
  if (idx === -1) { next.bannerText = `⚠️ Gambler ${rank} หมดกองแล้ว`; return next; }
  const [card] = next.gamblerDeck.splice(idx, 1);
  p.coins -= info.cost; next.bank += info.cost; p.gamblers.push(card);
  if (info.sideBonus !== null && info.sideBonus !== undefined) {
    const sIdx = next.sideDeck.findIndex((s) => s.value === info.sideBonus);
    if (sIdx !== -1) p.hand.push(next.sideDeck.splice(sIdx, 1)[0]);
  }
  next.bannerText = `🛒 ${p.name} ซื้อ Gambler ${rank} (1 ใบ/เทิร์น)`;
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
    next.phase = "gameover"; next.winnerIds = [playerId];
    next.bannerText = `👑 ${p.name} พลิก Gambler ${card.rank} (${card.title}) — WIN ทันที!`;
    return next;
  }
  next.bannerText = `🔀 ${p.name} พลิก Gambler ${card.rank} (1 ใบ/เทิร์น)`;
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

export function continueFromRoundSummary(state) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase !== "round_summary") return next;
  next.simultaneousFlipActive = false; next.lastPayouts = {}; next.lastTransfers = []; next.leadAdjustment = 0;
  next.botBoughtRounds = {};
  const instantWins = next.roundSummary?.instantWinIds || [];
  const coinChamps = next.playerOrder.filter((id) => next.players[id].coins >= next.winCoins);
  const champs = [...new Set([...instantWins, ...coinChamps])];
  if (champs.length > 0) { next.phase = "gameover"; next.winnerIds = champs; return next; }
  next.playerOrder.forEach((id) => {
    const p = next.players[id];
    if (p.hand.length < 2 && next.sideDeck.length > 0) p.hand.push(next.sideDeck.pop());
    p.submittedCard = null;
  });
  next.roundSummary = null; next.round += 1;
  next.leadIndex = (next.leadIndex + 1) % next.playerOrder.length;
  next.turnIndex = next.leadIndex; next.buyTurnActionsLeft = 1; next.phase = "buy_or_flip";
  next.bannerText = `🛒 รอบที่ ${next.round} เฟสซื้อ/พลิก: ซื้อหรือพลิกได้ 1 ใบต่อเทิร์น`;
  next.log.unshift(`🛒 เริ่มรอบที่ ${next.round} เฟสซื้อ/พลิก`);
  return next;
}

export function advancePhase(state) {
  const next = JSON.parse(JSON.stringify(state));
  if (next.phase === "buy_or_flip") {
    next.phase = "fold_submit"; next.turnIndex = next.leadIndex;
    next.lastPayouts = {}; next.lastTransfers = [];
    next.bannerText = `🃏 รอบที่ ${next.round}: หมอบการ์ดข้างกอง (ทุกคนกดลงได้เลย)`;
  } else if (next.phase === "round_summary") {
    return continueFromRoundSummary(next);
  }
  return next;
}
