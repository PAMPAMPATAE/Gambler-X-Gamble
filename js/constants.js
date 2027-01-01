export const STARTING_CHIPS = 15;
export const ANTE_COST = 1;
export const MAX_ROUNDS = 5;

export const CASINO_SECTORS = [
  "โถงรูเล็ตต์",
  "โต๊ะแบล็กแจ็ก VIP",
  "ห้องกล้องวงจรปิด",
  "บาร์ฟอกชิป",
  "ห้องนิรภัยใหญ่"
];

export const AGENT_ROLES = [
  "แฮ็กเกอร์",
  "นักล้วงชิป",
  "สายลับปลอมตัว",
  "คนคุมทางหนี"
];

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildDeck() {
  const deck = [];
  for (let v = 1; v <= 10; v++) {
    deck.push({ value: v, label: String(v), isX: false });
    deck.push({ value: v, label: String(v), isX: false });
  }
  deck.push({ value: 11, label: "X", isX: true });
  deck.push({ value: 11, label: "X", isX: true });
  return shuffle(deck);
}
