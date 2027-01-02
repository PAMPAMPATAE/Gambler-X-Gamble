export const WIN_COINS = 20;
export const STARTING_CHIPS = 3;
export const STARTING_BANK = 120;
export const COPIES_PER_GAMBLER = 4;
export const COPIES_PER_SIDE_VALUE = 4;

export const SIDE_DECK_VALUES = [-1, 0, 1, 2, 3];

export const GAMBLER_ROSTER = [
  { rank: 0, title: "คุณยายแมว",     bg: "#fde68a", normalPower: 0, flipPower: 1, cost: 0,  tag: "เงื่อนไข 0", effect: "ใช้ได้เมื่อถือ 0 เหรียญ; โหมดพลิก +1" },
  { rank: 1, title: "ลุงมื้อเที่ยง",  bg: "#fdba74", normalPower: 3, flipPower: 5, cost: 1,  tag: "แต้ม 8",    effect: "พลังปกติ 3 / พลิกโหมดเป็น 5" },
  { rank: 2, title: "สาวป้ายรอ",    bg: "#f9a8d4", normalPower: 2, flipPower: 4, cost: 1,  tag: "แต้ม 7",    effect: "พลังปกติ 2 / พลิกโหมดเป็น 4" },
  { rank: 3, title: "ชายสูทกระเป๋า", bg: "#7dd3fc", normalPower: 2, flipPower: 4, cost: 1,  tag: "แต้ม 6",    effect: "พลังปกติ 2 / พลิกโหมดเป็น 4" },
  { rank: 4, title: "มาดามร่ม",      bg: "#cbd5e1", normalPower: 4, flipPower: 6, cost: 2,  tag: "WIN! / 10", effect: "พลังปกติ 4 / พลิกโหมดเป็น 6" },
  { rank: 5, title: "คาวบอย",        bg: "#86efac", normalPower: 3, flipPower: 5, cost: 2,  tag: "GET 2",     effect: "พลังปกติ 3 / พลิกโหมดเป็น 5" },
  { rank: 6, title: "ชาวไร่",         bg: "#f0abfc", normalPower: 4, flipPower: 6, cost: 2,  tag: "GET 2",     effect: "พลังปกติ 4 / พลิกโหมดเป็น 6" },
  { rank: 7, title: "ตากล้อง",        bg: "#fcd34d", normalPower: 5, flipPower: 7, cost: 3,  tag: "GET 2",     effect: "พลังปกติ 5 / พลิกโหมดเป็น 7" },
  { rank: 8, title: "มาดามเงา",      bg: "#d6d3d1", normalPower: 5, flipPower: 7, cost: 3,  tag: "GET 3",     effect: "พลังปกติ 5 / พลิกโหมดเป็น 7" },
  { rank: 9, title: "เจ้าพ่อสูทขาว", bg: "#fde047", normalPower: 6, flipPower: 8, cost: 3,  tag: "GET 3",     effect: "พลังปกติ 6 / พลิกโหมดเป็น 8" }
];

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildGamblerDeck() {
  const deck = [];
  GAMBLER_ROSTER.forEach((g) => {
    for (let i = 0; i < COPIES_PER_GAMBLER; i++) {
      deck.push({
        id: `g_${g.rank}_${i}_${Math.random().toString(36).slice(2, 6)}`,
        rank: g.rank,
        title: g.title,
        bg: g.bg,
        normalPower: g.normalPower,
        flipPower: g.flipPower,
        cost: g.cost,
        tag: g.tag,
        effect: g.effect,
        flipped: false
      });
    }
  });
  return shuffle(deck);
}

export function buildSideDeck() {
  const deck = [];
  SIDE_DECK_VALUES.forEach((val) => {
    for (let i = 0; i < COPIES_PER_SIDE_VALUE; i++) {
      deck.push({ id: `s_${val}_${i}_${Math.random().toString(36).slice(2, 6)}`, value: val });
    }
  });
  return shuffle(deck);
}
