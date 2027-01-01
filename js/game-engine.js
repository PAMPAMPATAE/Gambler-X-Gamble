import { WIN_COINS, TABLE_NAMES, buildGamblerHand, shuffle } from "./constants.js?v=32";

export function createInitialGameState(playerOrder, playerNames) {
  const players = {};
  playerOrder.forEach((id) => {
    players[id] = { id, name: playerNames[id], coins: 0, hand: buildGamblerHand() };
  });

  const state = {
    phase: "playing",
    round: 1,
    winCoins: WIN_COINS,
    playerOrder,
    players,
    turnIndex: 0,
    selectedTableIndex: 0,
    challengedTableIndex: null,
    tables: [],
    winnerIds: [],
    log: ["เริ่มภารกิจปิดคาสิโน! เป้าหมายแรกที่เก็บครบ 20 เหรียญชนะ"]
  };
  return dealRoundTables(state);
}

export function dealRoundTables(prev) {
  const next = JSON.parse(JSON.stringify(prev));
  const pools = shuffle([6, 5, 4, 4, 3, 2]);
  next.tables = TABLE_NAMES.map((name, idx) => ({
    id: idx,
    name,
    coins: pools[idx * 2] + pools[idx * 2 + 1],
    entries: []
  }));
  next.challengedTableIndex = null;
  next.playerOrder.forEach((id) => {
    if (next.players[id].hand.length < 2) next.players[id].hand = buildGamblerHand();
  });
  next.log.unshift(`🎲 รอบที่ ${next.round} เปิด 3 โต๊ะเดิมพันในคาสิโน`);
  return next;
}

export function hireGamblerToTable(state, playerId, tableIndex, cardId) {
  const next = JSON.parse(JSON.stringify(state));
  const p = next.players[playerId];
  const table = next.tables[tableIndex];
  if (!p || !table || next.phase !== "playing") return next;
  const cardIdx = p.hand.findIndex((c) => c.id === cardId);
  if (cardIdx === -1) return next;
  const [card] = p.hand.splice(cardIdx, 1);
  table.entries.push({ ownerId: playerId, ownerName: p.name, card, faceDown: true });
  next.log.unshift(`🕵️ ${p.name} ส่งนักพนันลับลง ${table.name}`);
  next.turnIndex = (next.turnIndex + 1) % next.playerOrder.length;
  return next;
}

export function challengeTable(state, challengerId, tableIndex) {
  const next = JSON.parse(JSON.stringify(state));
  const table = next.tables[tableIndex];
  if (!table || !table.entries.length || next.phase !== "playing") return next;
  next.challengedTableIndex = tableIndex;
  const last = table.entries[table.entries.length - 1];
  if (last.ownerId === challengerId) return next;
  if (last.card.isX) {
    next.players[challengerId].coins = Math.max(0, next.players[challengerId].coins - 2);
    next.log.unshift(`💥 ${next.players[challengerId].name} จับผิดพลาด! เจอการ์ด X เสีย 2 เหรียญ`);
  } else {
    last.ownerId = challengerId;
    last.ownerName = next.players[challengerId].name;
    next.log.unshift(`🎯 ${next.players[challengerId].name} จับบลัฟสำเร็จ! ยึดนักพนันที่ ${table.name}`);
  }
  return next;
}

export function resolveRound(state) {
  const next = JSON.parse(JSON.stringify(state));
  next.tables.forEach((table) => {
    if (!table.entries.length) return;
    table.entries.forEach((e) => { e.faceDown = false; });
    const hasOne = table.entries.some((e) => e.card.value === 1);
    const power = (c) => (c.isX && hasOne ? 0 : c.value);
    const top = Math.max(...table.entries.map((e) => power(e.card)));
    const winners = table.entries.filter((e) => power(e.card) === top);
    const share = Math.floor(table.coins / winners.length);
    winners.forEach((w) => { next.players[w.ownerId].coins += share; });
    next.log.unshift(`🏆 ${table.name}: ${winners.map((w) => w.ownerName).join(", ")} กวาด ${share} เหรียญ`);
  });

  const champs = next.playerOrder.filter((id) => next.players[id].coins >= next.winCoins);
  if (champs.length) {
    next.phase = "gameover";
    next.winnerIds = champs;
    next.log.unshift(`👑 ปิดคาสิโนสำเร็จ! ผู้ชนะคือ ${champs.map((id) => next.players[id].name).join(", ")}`);
    return next;
  }
  next.round += 1;
  return dealRoundTables(next);
}
