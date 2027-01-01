export const WIN_COINS = 20;
export const TABLE_NAMES = ["โต๊ะรูเล็ตต์", "โต๊ะโป๊กเกอร์", "โต๊ะแบล็กแจ็ก"];

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function buildGamblerHand() {
  return shuffle([
    { id: "g1", value: 1, label: "1", isX: false },
    { id: "g2", value: 2, label: "2", isX: false },
    { id: "g3", value: 3, label: "3", isX: false },
    { id: "g4", value: 4, label: "4", isX: false },
    { id: "g5", value: 5, label: "5", isX: false },
    { id: "g6", value: 6, label: "6", isX: false },
    { id: "gx", value: 7, label: "X", isX: true }
  ]);
}
