export const WIN_COINS = 20;
export const STARTING_CHIPS = 3;
export const STARTING_BANK = 120;
export const BASE_COPIES_PER_SIDE_VALUE = 4;

export const SIDE_DECK_VALUES = [-1, 0, 1, 2, 3];

export const GAMBLER_ROSTER = [
  { rank: 0, title: "คุณยายแมว",     bg: "#fde68a", qty: 4, sideBonus: -1,   normalChips: 0, flipFree: true,  flipChips: 10, instantWinOnFlip: false, cost: 0,  onlyWhenZeroCoins: true,  tag: "0 เหรียญเท่านั้น", effect: "ซื้อได้เฉพาะตอนมี 0 🪙 • แถมข้างกอง -1 • พลิกฟรี • พลิกแล้วได้ 10 🪙" },
  { rank: 1, title: "ลุงมื้อเที่ยง",  bg: "#fdba74", qty: 6, sideBonus: null, normalChips: 3, flipFree: false, flipChips: 8,  instantWinOnFlip: false, cost: 1,  onlyWhenZeroCoins: false, tag: "1 🪙",            effect: "ไม่แถมข้างกอง • ปกติได้ 3 🪙 • พลิกแล้วได้ 8 🪙" },
  { rank: 2, title: "สาวป้ายรอ",    bg: "#f9a8d4", qty: 6, sideBonus: null, normalChips: 2, flipFree: false, flipChips: 7,  instantWinOnFlip: false, cost: 1,  onlyWhenZeroCoins: false, tag: "1 🪙",            effect: "ไม่แถมข้างกอง • ปกติได้ 2 🪙 • พลิกแล้วได้ 7 🪙" },
  { rank: 3, title: "ชายสูทกระเป๋า", bg: "#7dd3fc", qty: 6, sideBonus: null, normalChips: 2, flipFree: false, flipChips: 6,  instantWinOnFlip: false, cost: 1,  onlyWhenZeroCoins: false, tag: "1 🪙",            effect: "ไม่แถมข้างกอง • ปกติได้ 2 🪙 • พลิกแล้วได้ 6 🪙" },
  { rank: 4, title: "มาดามร่ม",      bg: "#cbd5e1", qty: 1, sideBonus: null, normalChips: 0, flipFree: true,  flipChips: 0,  instantWinOnFlip: true,  cost: 10, onlyWhenZeroCoins: false, tag: "WIN! / 10 🪙",    effect: "ไม่แถมข้างกอง • พลิกฟรี • พลิกแล้ว Win!" },
  { rank: 5, title: "คาวบอย",        bg: "#86efac", qty: 4, sideBonus: 2,    normalChips: 3, flipFree: false, flipChips: 6,  instantWinOnFlip: false, cost: 2,  onlyWhenZeroCoins: false, tag: "2 🪙 • +2",       effect: "แถมข้างกอง +2 • ปกติได้ 3 🪙 • พลิกแล้วได้ 6 🪙" },
  { rank: 6, title: "ชาวไร่",         bg: "#f0abfc", qty: 4, sideBonus: 2,    normalChips: 4, flipFree: false, flipChips: 7,  instantWinOnFlip: false, cost: 2,  onlyWhenZeroCoins: false, tag: "2 🪙 • +2",       effect: "แถมข้างกอง +2 • ปกติได้ 4 🪙 • พลิกแล้วได้ 7 🪙" },
  { rank: 7, title: "ตากล้อง",        bg: "#fcd34d", qty: 4, sideBonus: 2,    normalChips: 5, flipFree: false, flipChips: 8,  instantWinOnFlip: false, cost: 2,  onlyWhenZeroCoins: false, tag: "2 🪙 • +2",       effect: "แถมข้างกอง +2 • ปกติได้ 5 🪙 • พลิกแล้วได้ 8 🪙" },
  { rank: 8, title: "มาดามเงา",      bg: "#d6d3d1", qty: 1, sideBonus: 3,    normalChips: 0, flipFree: true,  flipChips: 0,  instantWinOnFlip: true,  cost: 10, onlyWhenZeroCoins: false, tag: "WIN! / 10 🪙",    effect: "แถมข้างกอง +3 • พลิกฟรี • พลิกแล้ว Win!" },
  { rank: 9, title: "เจ้าพ่อสูทขาว", bg: "#fde047", qty: 4, sideBonus: 3,    normalChips: 6, flipFree: false, flipChips: 10, instantWinOnFlip: false, cost: 3,  onlyWhenZeroCoins: false, tag: "3 🪙 • +3",       effect: "แถมข้างกอง +3 • ปกติได้ 6 🪙 • พลิกแล้วได้ 10 🪙" }
];

// 5 คน = +1 ใบต่อชนิด, 6 คน = +2 ใบต่อชนิด (ต่ำกว่า 5 คน = +0)
export function getExtraDeckCopies(playerCount) {
  if (playerCount >= 6) return 2;
  if (playerCount >= 5) return 1;
  return 0;
}

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildGamblerDeck(playerCount = 4) {
  const extra = getExtraDeckCopies(playerCount);
  const deck = [];
  GAMBLER_ROSTER.forEach((g) => {
    const totalQty = g.qty + extra;
    for (let i = 0; i < totalQty; i++) {
      deck.push({
        id: `g_${g.rank}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        rank: g.rank,
        title: g.title,
        bg: g.bg,
        qty: totalQty,
        baseQty: g.qty,
        sideBonus: g.sideBonus,
        normalChips: g.normalChips,
        flipFree: g.flipFree,
        flipChips: g.flipChips,
        instantWinOnFlip: g.instantWinOnFlip,
        cost: g.cost,
        onlyWhenZeroCoins: g.onlyWhenZeroCoins,
        tag: g.tag,
        effect: g.effect,
        flipped: false
      });
    }
  });
  return shuffle(deck);
}

export function buildSideDeck(playerCount = 4) {
  const extra = getExtraDeckCopies(playerCount);
  const totalPerValue = BASE_COPIES_PER_SIDE_VALUE + extra;
  const deck = [];
  SIDE_DECK_VALUES.forEach((val) => {
    for (let i = 0; i < totalPerValue; i++) {
      deck.push({ id: `s_${val}_${i}_${Math.random().toString(36).slice(2, 6)}`, value: val });
    }
  });
  return shuffle(deck);
}
