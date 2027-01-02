export const WIN_COINS = 20;
export const STARTING_CHIPS = 3;
export const COPIES_PER_GAMBLER = 4;
export const COPIES_PER_SIDE_CARD = 4;

// Reference layout & stats for Gambler cards 0–9 (4 copies each = 40 cards)
export const GAMBLER_ROSTER = [
  { rank: 0, title: "คุณยายแมว", bg: "#fde68a", power: 0,  bonus: "-1 / เงื่อนไข 0", cost: 0 },
  { rank: 1, title: "ลุงมื้อเที่ยง", bg: "#fdba74", power: 3,  bonus: "แต้ม 8",       cost: 1 },
  { rank: 2, title: "สาวป้ายรอ",  bg: "#f9a8d4", power: 2,  bonus: "แต้ม 7",       cost: 1 },
  { rank: 3, title: "ชายสูทกระเป๋า", bg: "#7dd3fc", power: 2,  bonus: "แต้ม 6",       cost: 1 },
  { rank: 4, title: "มาดามร่ม",    bg: "#cbd5e1", power: 4,  bonus: "WIN! / 10",    cost: 10 },
  { rank: 5, title: "คาวบอย",      bg: "#86efac", power: 3,  bonus: "GET 2",        cost: 2 },
  { rank: 6, title: "ชาวไร่",       bg: "#f0abfc", power: 4,  bonus: "GET 2",        cost: 2 },
  { rank: 7, title: "ตากล้อง",      bg: "#fcd34d", power: 5,  bonus: "GET 2",        cost: 2 },
  { rank: 8, title: "มาดามเงา",    bg: "#d6d3d1", power: 5,  bonus: "GET 3 / WIN!", cost: 10 },
  { rank: 9, title: "เจ้าพ่อสูทขาว", bg: "#fde047", power: 6,  bonus: "GET 3",        cost: 3 }
];

// Side cards placed beside the Gambler deck (-1, 2, 3 × 4 copies each = 12 cards)
export const SIDE_CARD_VALUES = [-1, 2, 3];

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
    for (let c = 0; c < COPIES_PER_GAMBLER; c++) {
      deck.push({
        id: `g_${g.rank}_${c}_${Math.random().toString(36).slice(2, 6)}`,
        rank: g.rank,
        title: g.title,
        bg: g.bg,
        power: g.power
      });
    }
  });
  return shuffle(deck);
}

export function buildSideDeck() {
  const deck = [];
  SIDE_CARD_VALUES.forEach((val) => {
    for (let c = 0; c < COPIES_PER_SIDE_CARD; c++) {
      deck.push({
        id: `s_${val}_${c}_${Math.random().toString(36).slice(2, 6)}`,
        value: val
      });
    }
  });
  return shuffle(deck);
}
