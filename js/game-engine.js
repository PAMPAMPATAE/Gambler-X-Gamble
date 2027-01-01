import { STARTING_CHIPS, ANTE_COST, MAX_ROUNDS, CASINO_SECTORS, AGENT_ROLES, buildDeck } from "./constants.js?v=31";

export function createInitialGameState(playerOrder, playerNames) {
  const players = {};
  playerOrder.forEach((id, idx) => {
    players[id] = {
      id,
      name: playerNames[id],
      role: AGENT_ROLES[idx % AGENT_ROLES.length],
      chips: STARTING_CHIPS,
      bet: 0,
      card: null,
      folded: false,
      allIn: false,
      busted: false
    };
  });

  const state = {
    phase: "playing",
    round: 1,
    maxRounds: MAX_ROUNDS,
    heat: 0,
    maxHeat: 5,
    tipsterId: null,
    playerOrder,
    players,
    pot: 0,
    currentBet: 0,
    turnIndex: 0,
    actedIds: [],
    lastRoundSummary: null,
    winnerIds: [],
    log: ["เริ่มภารกิจปิดคาสิโน (Gambler X Gamble)! วางชิปเปิดโต๊ะคนละ 1 🪙"]
  };

  return startRound(state);
}

export function startRound(prev) {
  const next = JSON.parse(JSON.stringify(prev));
  const deck = buildDeck();
  next.pot = 0;
  next.currentBet = ANTE_COST;
  next.actedIds = [];
  next.lastRoundSummary = null;

  const activePlayers = next.playerOrder.filter((id) => next.players[id].chips > 0);
  if (activePlayers.length <= 1 || next.round > next.maxRounds) {
    return finishGame(next);
  }

  next.playerOrder.forEach((id) => {
    const p = next.players[id];
    if (p.chips <= 0) {
      p.busted = true;
      p.folded = true;
      p.card = null;
      p.bet = 0;
      return;
    }
    p.busted = false;
    p.folded = false;
    p.allIn = false;
    const ante = Math.min(ANTE_COST, p.chips);
    p.chips -= ante;
    p.bet = ante;
    if (p.chips === 0) p.allIn = true;
    next.pot += ante;
    p.card = deck.pop();
  });

  const sector = CASINO_SECTORS[(next.round - 1) % CASINO_SECTORS.length];
  next.phase = "playing";
  next.turnIndex = next.playerOrder.findIndex((id) => !next.players[id].folded && !next.players[id].busted);
  next.log.unshift(`🎰 ด่านที่ ${next.round}/${next.maxRounds}: ${sector} — แจกไพ่ลับแล้ว`);
  return next;
}

export function applyAction(state, playerId, action, raiseAmount = 0) {
  const next = JSON.parse(JSON.stringify(state));
  const p = next.players[playerId];
  if (!p || next.phase !== "playing" || p.folded || p.busted) return next;

  const toCall = Math.max(0, next.currentBet - p.bet);

  if (action === "fold") {
    p.folded = true;
    next.log.unshift(`🏳️ ${p.name} ถอนตัวจากด่านนี้ (Fold)`);
  } else if (action === "call") {
    const pay = Math.min(toCall, p.chips);
    p.chips -= pay;
    p.bet += pay;
    next.pot += pay;
    if (p.chips === 0) p.allIn = true;
    next.log.unshift(pay === 0 ? `✋ ${p.name} รอดูเชิง (Check)` : `✅ ${p.name} ตามชิป ${pay} 🪙`);
  } else if (action === "raise") {
    const target = next.currentBet + raiseAmount;
    const need = Math.max(0, target - p.bet);
    const pay = Math.min(need, p.chips);
    p.chips -= pay;
    p.bet += pay;
    next.pot += pay;
    next.heat = Math.min(next.maxHeat, next.heat + 1);
    if (p.bet > next.currentBet) {
      next.currentBet = p.bet;
      next.actedIds = [playerId];
    }
    if (p.chips === 0) p.allIn = true;
    next.log.unshift(`🔥 ${p.name} เกทับเป็น ${p.bet} 🪙 (Heat +1)`);
  } else if (action === "allin") {
    const pay = p.chips;
    p.chips = 0;
    p.bet += pay;
    p.allIn = true;
    next.pot += pay;
    next.heat = Math.min(next.maxHeat, next.heat + 2);
    if (p.bet > next.currentBet) {
      next.currentBet = p.bet;
      next.actedIds = [playerId];
    }
    next.log.unshift(`💥 ${p.name} ทุ่มหมดหน้าตัก ${p.bet} 🪙! (Heat +2)`);
  }

  if (!next.actedIds.includes(playerId)) next.actedIds.push(playerId);

  const alive = next.playerOrder.filter((id) => !next.players[id].folded && !next.players[id].busted);
  if (alive.length <= 1) return resolveShowdown(next, alive);

  const pending = alive.filter((id) => !next.players[id].allIn && (!next.actedIds.includes(id) || next.players[id].bet < next.currentBet));
  if (pending.length === 0) return resolveShowdown(next, alive);

  const n = next.playerOrder.length;
  for (let i = 1; i <= n; i++) {
    const idx = (next.turnIndex + i) % n;
    const cand = next.players[next.playerOrder[idx]];
    if (!cand.folded && !cand.busted && !cand.allIn) {
      next.turnIndex = idx;
      break;
    }
  }
  return next;
}

function resolveShowdown(state, contenders) {
  const hasOne = contenders.some((id) => state.players[id].card?.value === 1);
  const rankValue = (card) => {
    if (!card) return 0;
    if (card.isX && hasOne) return 0;
    return card.value;
  };

  let best = -1;
  contenders.forEach((id) => {
    const v = rankValue(state.players[id].card);
    if (v > best) best = v;
  });

  const winners = contenders.filter((id) => rankValue(state.players[id].card) === best);
  const share = Math.floor(state.pot / winners.length);
  const remainder = state.pot % winners.length;

  winners.forEach((id, i) => {
    state.players[id].chips += share + (i === 0 ? remainder : 0);
  });
  state.tipsterId = winners[0] || state.tipsterId;

  // Lockdown penalty if heat maxed out
  let lockdownPenalty = 0;
  if (state.heat >= state.maxHeat) {
    lockdownPenalty = 2;
    state.playerOrder.forEach((id) => {
      const p = state.players[id];
      if (!p.busted && p.chips > 0) {
        p.chips = Math.max(0, p.chips - lockdownPenalty);
      }
    });
    state.heat = 0;
  }

  state.lastRoundSummary = {
    round: state.round,
    pot: state.pot,
    winners,
    giantKiller: hasOne && contenders.some((id) => state.players[id].card?.isX),
    lockdownPenalty,
    rows: state.playerOrder.map((id) => ({
      id,
      name: state.players[id].name,
      card: state.players[id].folded ? "หมอบ" : (state.players[id].card?.label || "-"),
      isWinner: winners.includes(id),
      chips: state.players[id].chips
    }))
  };

  const names = winners.map((id) => state.players[id].name).join(", ");
  state.log.unshift(`🏆 ด่านที่ ${state.round}: ${names} ปิดบัญชีได้ ${state.pot} 🪙!`);
  if (lockdownPenalty > 0) {
    state.log.unshift(`🚨 สัญญาณเตือนเต็ม! คาสิโนล็อกดาวน์ ทุกคนเสียค่าหนี ${lockdownPenalty} 🪙`);
  }

  state.phase = "showdown";
  state.round += 1;
  return state;
}

export function advanceAfterShowdown(state) {
  const aliveWithChips = state.playerOrder.filter((id) => state.players[id].chips > 0);
  if (aliveWithChips.length <= 1 || state.round > state.maxRounds) {
    return finishGame(state);
  }
  return startRound(state);
}

function finishGame(state) {
  const next = JSON.parse(JSON.stringify(state));
  next.phase = "gameover";
  const maxChips = Math.max(...next.playerOrder.map((id) => next.players[id].chips));
  next.winnerIds = next.playerOrder.filter((id) => next.players[id].chips === maxChips);
  const names = next.winnerIds.map((id) => next.players[id].name).join(", ");
  next.log.unshift(`👑 ปิดภารกิจสำเร็จ! หัวหน้าทีมผู้ชนะคือ ${names} (${maxChips} 🪙)`);
  return next;
}
